import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";


export async function POST(request: NextRequest) {
  const token = request.cookies.get("petmatch_session")?.value;
  if (process.env.DATABASE_URL && token) {
    const sql = neon(process.env.DATABASE_URL);
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await sql`DELETE FROM sessions WHERE token_hash=${tokenHash}`;
  }
  const response = NextResponse.json({ success: true });
  response.cookies.delete("petmatch_session");
  return response;
}
