import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { getSql } from "./auth";
import { HttpError } from "./http";

const WINDOW_SECONDS = 15 * 60;

export function clientIp(request: NextRequest) {
  // Sur Vercel, cet en-tête est réécrit par la plateforme et ne peut pas être falsifié.
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

/**
 * Compteur partagé en base : les fonctions serverless n'ont pas de mémoire commune.
 * Les clés sont hachées pour ne stocker ni adresse IP ni e-mail en clair.
 */
async function increment(key: string): Promise<{ hits: number; retry_after: number }> {
  const rows = await getSql()`
    INSERT INTO rate_limits (key, hits, expires_at)
    VALUES (${key}, 1, NOW() + make_interval(secs => ${WINDOW_SECONDS}))
    ON CONFLICT (key) DO UPDATE SET
      hits = CASE WHEN rate_limits.expires_at <= NOW() THEN 1 ELSE rate_limits.hits + 1 END,
      expires_at = CASE WHEN rate_limits.expires_at <= NOW()
        THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
    RETURNING hits, CEIL(EXTRACT(EPOCH FROM expires_at - NOW()))::int AS retry_after
  `;
  return rows[0] as { hits: number; retry_after: number };
}

async function createTable() {
  await getSql()`
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      hits INTEGER NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
}

export async function rateLimit(scope: string, identifier: string, max: number) {
  const key = `${scope}:${createHash("sha256").update(identifier).digest("hex")}`;
  let result;
  try {
    result = await increment(key);
  } catch (error) {
    if ((error as { code?: string }).code !== "42P01") throw error; // table absente
    await createTable();
    result = await increment(key);
  }
  if (result.hits === 1) await getSql()`DELETE FROM rate_limits WHERE expires_at <= NOW()`;
  if (result.hits > max) {
    throw new HttpError(429, "Trop de tentatives. Réessayez dans quelques minutes.", {
      "Retry-After": String(result.retry_after),
    });
  }
}
