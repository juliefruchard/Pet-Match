import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { getSql, hashPassword, PASSWORD_MAX, PASSWORD_MIN, startSession } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson, text } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const body = await readJson(request);
    const name = text(body.name, 80, "Prénom");
    const email = text(body.email, 254, "Adresse e-mail").toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";

    if (!name) throw new HttpError(400, "Indiquez votre prénom");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpError(400, "Indiquez une adresse e-mail valide");
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      throw new HttpError(
        400,
        `Le mot de passe doit contenir entre ${PASSWORD_MIN} et ${PASSWORD_MAX} caractères`,
      );
    }
    await rateLimit("register-ip", clientIp(request), 10);

    const users = await getSql()`
      INSERT INTO users (id, name, email, password_hash, role)
      VALUES (${randomUUID()}, ${name}, ${email}, ${await hashPassword(password)}, 'adopter')
      ON CONFLICT (email) DO NOTHING
      RETURNING id,name,email,role,created_at
    `;
    if (!users.length) throw new HttpError(409, "Cet e-mail est déjà utilisé");

    return startSession(users[0].id, privateJson({ user: users[0] }, 201));
  });
}
