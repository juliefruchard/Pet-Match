import { NextRequest } from "next/server";
import { getSession, getSql, PASSWORD_MAX, requireRole, SESSION_COOKIE, verifyPassword } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";

export async function GET(request: NextRequest) {
  return handle(async () => privateJson({ user: await getSession(request) }));
}

/** Suppression du compte adoptant ; sessions et demandes sont effacées en cascade. */
export async function DELETE(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireRole(request, "adopter");
    const body = await readJson(request);
    const password = typeof body.password === "string" ? body.password : "";
    await rateLimit("delete-account", user.id, 10);

    const sql = getSql();
    const rows = await sql`SELECT password_hash FROM users WHERE id=${user.id} LIMIT 1`;
    if (password.length > PASSWORD_MAX || !(await verifyPassword(password, rows[0]?.password_hash))) {
      throw new HttpError(403, "Mot de passe incorrect");
    }
    await sql`DELETE FROM users WHERE id=${user.id}`;

    const response = privateJson({ success: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  });
}
