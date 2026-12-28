import { neon } from "@neondatabase/serverless";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { HttpError } from "./http";

export const SESSION_COOKIE = "petmatch_session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "adopter" | "shelter";
  shelter_id: string | null;
};

export function getSql() {
  if (!process.env.DATABASE_URL) throw new HttpError(503, "Service indisponible");
  return neon(process.env.DATABASE_URL);
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${(await derive(password, salt)).toString("hex")}`;
}

/**
 * Effectue toujours un calcul scrypt, même sans compte correspondant, pour que
 * le temps de réponse ne révèle pas si une adresse e-mail est inscrite.
 */
export async function verifyPassword(password: string, passwordHash?: string) {
  const [algorithm, salt, hash] = (passwordHash ?? "").split("$");
  const usable = algorithm === "scrypt" && Boolean(salt) && Boolean(hash);
  const candidate = await derive(password, usable ? salt : "petmatch-no-account");
  const stored = Buffer.from(usable ? hash : "", "hex");
  return usable && candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export async function getSession(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const users = await getSql()`
    SELECT u.id,u.name,u.email,u.role,u.shelter_id
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=${sha256(token)} AND s.expires_at > NOW()
    LIMIT 1
  `;
  return (users[0] as SessionUser | undefined) ?? null;
}

export async function requireRole(request: NextRequest, role?: SessionUser["role"]) {
  const user = await getSession(request);
  if (!user) throw new HttpError(401, "Authentification requise");
  if (role && user.role !== role) {
    throw new HttpError(403, role === "shelter" ? "Accès refuge requis" : "Accès adoptant requis");
  }
  return user;
}

export async function startSession(userId: string, response: NextResponse) {
  const sql = getSql();
  const token = randomBytes(32).toString("base64url");
  await sql`DELETE FROM sessions WHERE user_id=${userId} AND expires_at <= NOW()`;
  await sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${sha256(token)}, ${userId}, NOW() + INTERVAL '30 days')
  `;
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_SECONDS,
    path: "/",
  });
  return response;
}

export async function endSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await getSql()`DELETE FROM sessions WHERE token_hash=${sha256(token)}`;
}
