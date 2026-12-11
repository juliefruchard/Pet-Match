import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";


export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const sql = neon(process.env.DATABASE_URL);
  const limit = Math.min(
    Math.max(Number(new URL(request.url).searchParams.get("limit") ?? "50"), 1),
    100,
  );
  const animals = await sql`
    SELECT a.*, s.name AS shelter_name, s.city AS shelter_city
    FROM animals a
    LEFT JOIN shelters s ON s.id = a.shelter_id
    WHERE a.status = 'available'
    ORDER BY a.updated_at DESC
    LIMIT ${limit}
  `;

  return NextResponse.json(animals);
}
