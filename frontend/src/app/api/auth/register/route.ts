import { neon } from "@neondatabase/serverless";
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";


export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const body = await request.json();
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const role = body.role;

  if (!name || !email.includes("@") || password.length < 8 || !["adopter", "shelter"].includes(role)) {
    return NextResponse.json({ message: "Informations d'inscription invalides" }, { status: 400 });
  }

  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  const sql = neon(process.env.DATABASE_URL);

  try {
    await sql`
      INSERT INTO users (id, name, email, password_hash, role)
      VALUES (${randomUUID()}, ${name}, ${email}, ${`scrypt$${salt}$${hash}`}, ${role})
      ON CONFLICT (email) DO NOTHING
    `;
  } catch {
    return NextResponse.json({ message: "Inscription impossible" }, { status: 500 });
  }

  const users = await sql`SELECT id,name,email,role,created_at FROM users WHERE email=${email}`;
  if (!users.length) {
    return NextResponse.json({ message: "Cet e-mail est déjà utilisé" }, { status: 409 });
  }

  return NextResponse.json({ user: users[0] }, { status: 201 });
}
