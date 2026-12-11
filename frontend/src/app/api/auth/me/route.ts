import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ user: null });
  }
  const token = request.cookies.get("petmatch_session")?.value;
  if (!token) return NextResponse.json({ user: null });

  const sql = neon(process.env.DATABASE_URL);
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const users = await sql`
    SELECT u.id,u.name,u.email,u.role,u.shelter_id,u.created_at
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=${tokenHash} AND s.expires_at > NOW()
    LIMIT 1
  `;
  return NextResponse.json({ user: users[0] ?? null });
}
