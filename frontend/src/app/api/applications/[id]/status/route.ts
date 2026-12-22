import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }
  const sql = neon(process.env.DATABASE_URL);
  const token = request.cookies.get("petmatch_session")?.value;
  if (!token) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const users = await sql`
    SELECT u.id,u.role,u.shelter_id
    FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=${tokenHash} AND s.expires_at > NOW()
    LIMIT 1
  `;
  const user = users[0];
  if (!user || user.role !== "shelter") {
    return NextResponse.json({ message: "Accès refuge requis" }, { status: 403 });
  }

  const body = await request.json();
  const allowed = ["received","complete","interview","visit","validated","refused","withdrawn"];
  const status = String(body.status ?? "");
  if (!allowed.includes(status)) {
    return NextResponse.json({ message: "Statut invalide" }, { status: 400 });
  }
  const internalNote = String(body.internalNote ?? "").trim();
  const { id } = await context.params;
  await sql`
    UPDATE application_dossiers
    SET status=${status},
        internal_note=${internalNote || null},
        updated_at=NOW()
    WHERE id=${id} AND shelter_id=${user.shelter_id}
  `;
  const dossiers = await sql`SELECT * FROM application_dossiers WHERE id=${id} LIMIT 1`;
  if (!dossiers.length) return NextResponse.json({ message: "Dossier introuvable" }, { status: 404 });
  return NextResponse.json(dossiers[0]);
}
