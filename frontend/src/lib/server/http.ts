import { unstable_rethrow } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";

const MAX_BODY_BYTES = 16 * 1024;

/** Erreur dont le message peut être montré à l'utilisateur. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Réponse JSON contenant des données personnelles : jamais mise en cache. */
export function privateJson(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", ...headers },
  });
}

/** Convertit les erreurs en réponses sans divulguer de détail technique. */
export async function handle(action: () => Promise<NextResponse>) {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error); // signaux internes de Next.js
    if (error instanceof HttpError) {
      return privateJson({ message: error.message }, error.status, error.headers);
    }
    console.error(error);
    return privateJson({ message: "Une erreur est survenue. Réessayez plus tard." }, 500);
  }
}

/** Protection CSRF : refuse les écritures déclenchées depuis un autre site. */
export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) {
    const site = request.headers.get("sec-fetch-site");
    if (!site || site === "same-origin" || site === "none") return;
    throw new HttpError(403, "Origine de la requête refusée");
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!URL.canParse(origin) || new URL(origin).host !== host) {
    throw new HttpError(403, "Origine de la requête refusée");
  }
}

export async function readJson(request: NextRequest): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw new HttpError(413, "Requête trop volumineuse");
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
    throw new HttpError(413, "Requête trop volumineuse");
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Requête invalide");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Requête invalide");
  }
  return body as Record<string, unknown>;
}

/** Texte nettoyé ; toute valeur d'un autre type est traitée comme vide. */
export function text(value: unknown, maxLength: number, label: string) {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > maxLength) {
    throw new HttpError(400, `${label} : ${maxLength} caractères maximum`);
  }
  return result;
}

export function readLimit(request: Request, fallback: number, max: number) {
  const value = Number.parseInt(new URL(request.url).searchParams.get("limit") ?? "", 10);
  return Number.isFinite(value) ? Math.min(Math.max(value, 1), max) : fallback;
}
