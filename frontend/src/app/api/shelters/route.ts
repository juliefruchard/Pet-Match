import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";


export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const sql = neon(process.env.DATABASE_URL);
  const limit = Math.min(
    Math.max(Number(new URL(request.url).searchParams.get("limit") ?? "100"), 1),
    500,
  );
  const shelters = await sql`
    SELECT * FROM shelters
    ORDER BY updated_at DESC
    LIMIT ${limit}
  `;

  return NextResponse.json(shelters);
}
