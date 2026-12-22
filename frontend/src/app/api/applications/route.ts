import { neon } from "@neondatabase/serverless";
import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

async function getSession(request: NextRequest) {
  if (!process.env.DATABASE_URL) return null;
  const sql = neon(process.env.DATABASE_URL);
  const token = request.cookies.get("petmatch_session")?.value;
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const users = await sql`
    SELECT u.id,u.name,u.email,u.role,u.shelter_id
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=${tokenHash} AND s.expires_at > NOW()
    LIMIT 1
  `;
  return users[0] ?? null;
}

export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }
  const sql = neon(process.env.DATABASE_URL);
  const user = await getSession(request);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const dossiers =
    user.role === "shelter"
      ? await sql`
          SELECT d.*,a.name AS animal_name,a.species AS animal_species,
                 u.name AS adopter_name,u.email AS adopter_email
          FROM application_dossiers d
          JOIN animals a ON a.id=d.animal_id
          JOIN users u ON u.id=d.adopter_id
          WHERE d.shelter_id=${user.shelter_id}
          ORDER BY d.created_at DESC
        `
      : await sql`
          SELECT d.*,a.name AS animal_name,a.species AS animal_species,
                 s.name AS shelter_name
          FROM application_dossiers d
          JOIN animals a ON a.id=d.animal_id
          LEFT JOIN shelters s ON s.id=d.shelter_id
          WHERE d.adopter_id=${user.id}
          ORDER BY d.created_at DESC
        `;

  return NextResponse.json(dossiers);
}

export async function POST(request: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }
  const sql = neon(process.env.DATABASE_URL);
  const user = await getSession(request);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });
  if (user.role !== "adopter") return NextResponse.json({ message: "Accès adoptant requis" }, { status: 403 });

  const body = await request.json();
  const animalId = String(body.animalId ?? "");
  const message = String(body.message ?? "").trim();
  const score = Number(body.compatibilityScore);

  if (!animalId) return NextResponse.json({ message: "Animal requis" }, { status: 400 });
  const animals = await sql`
    SELECT id,shelter_id FROM animals WHERE id=${animalId} LIMIT 1
  `;
  if (!animals.length) return NextResponse.json({ message: "Animal introuvable" }, { status: 404 });

  const existing = await sql`
    SELECT id FROM application_dossiers
    WHERE adopter_id=${user.id} AND animal_id=${animalId} AND status != 'withdrawn'
    LIMIT 1
  `;
  if (existing.length) {
    return NextResponse.json({ message: "Une demande existe déjà pour cet animal", dossier: existing[0] }, { status: 409 });
  }

  const id = randomUUID();
  await sql`
    INSERT INTO application_dossiers
      (id,adopter_id,animal_id,shelter_id,status,compatibility_score,message)
    VALUES
      (${id},${user.id},${animalId},${animals[0].shelter_id},"received",
       ${Number.isFinite(score) ? score : null},${message || null})
  `;

  const dossiers = await sql`
    SELECT d.*,a.name AS animal_name,a.species AS animal_species
    FROM application_dossiers d
    JOIN animals a ON a.id=d.animal_id
    WHERE d.id=${id}
  `;
  return NextResponse.json(dossiers[0], { status: 201 });
}
