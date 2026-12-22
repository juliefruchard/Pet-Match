import { neon } from "@neondatabase/serverless";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";


export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const body = await request.json();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const expectedRole = body.role ? String(body.role) : null;
  const sql = neon(process.env.DATABASE_URL);
  const users = await sql`SELECT * FROM users WHERE email=${email} LIMIT 1`;
  const user = users[0];

  if (!user) {
    return NextResponse.json({ message: "Identifiants incorrects" }, { status: 401 });
  }
  if (expectedRole && user.role !== expectedRole) {
    return NextResponse.json({ message: "Cet accès ne correspond pas à votre profil" }, { status: 403 });
  }

  const [algorithm, salt, storedHash] = String(user.password_hash).split("$");
  if (algorithm !== "scrypt" || !salt || !storedHash) {
    return NextResponse.json({ message: "Identifiants incorrects" }, { status: 401 });
  }

  const candidate = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, "hex");
  if (candidate.length !== stored.length || !timingSafeEqual(candidate, stored)) {
    return NextResponse.json({ message: "Identifiants incorrects" }, { status: 401 });
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${tokenHash}, ${user.id}, NOW() + INTERVAL '30 days')
  `;

  const response = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      shelter_id: user.shelter_id,
    },
  });
  response.cookies.set("petmatch_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60,
    path: "/",
  });
  return response;
}
