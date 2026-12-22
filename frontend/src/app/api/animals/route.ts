import { NextResponse } from "next/server";
import { getSql } from "@/lib/server/auth";
import { handle, readLimit } from "@/lib/server/http";

export async function GET(request: Request) {
  return handle(async () => {
    const animals = await getSql()`
      -- La date d'arrivée en texte (AAAA-MM-JJ), sans décalage de fuseau ; nulle si la colonne n'existe pas encore.
      SELECT a.*, to_jsonb(a) ->> 'arrived_on' AS arrived_date, s.name AS shelter_name, s.city AS shelter_city
      FROM animals a
      LEFT JOIN shelters s ON s.id = a.shelter_id
      WHERE a.status = 'available'
      ORDER BY a.updated_at DESC
      LIMIT ${readLimit(request, 50, 100)}
    `;
    return NextResponse.json(animals);
  });
}
