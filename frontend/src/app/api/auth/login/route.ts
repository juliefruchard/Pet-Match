import { NextRequest } from "next/server";
import { getSql, PASSWORD_MAX, startSession, verifyPassword } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson, text } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const body = await readJson(request);
    const email = text(body.email, 254, "Adresse e-mail").toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";

    const ip = clientIp(request);
    await rateLimit("login-ip", ip, 40);
    await rateLimit("login-account", `${ip}|${email}`, 10);

    if (!email || !password || password.length > PASSWORD_MAX) {
      throw new HttpError(401, "Identifiants incorrects");
    }

    const users = await getSql()`
      SELECT id,name,email,role,shelter_id,password_hash FROM users WHERE email=${email} LIMIT 1
    `;
    const user = users[0];
    if (!(await verifyPassword(password, user?.password_hash)) || !user) {
      throw new HttpError(401, "Identifiants incorrects");
    }
    // Vérifié après le mot de passe pour ne pas révéler le type d'un compte.
    if (body.role && user.role !== body.role) {
      throw new HttpError(403, "Cet accès ne correspond pas à votre profil");
    }

    return startSession(
      user.id,
      privateJson({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          shelter_id: user.shelter_id,
        },
      }),
    );
  });
}
