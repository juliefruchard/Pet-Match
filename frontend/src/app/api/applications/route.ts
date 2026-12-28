import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { compatibility, readNeeds, readProfile } from "@/lib/compatibility";
import { getSql, requireRole } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson, text } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handle(async () => {
    const user = await requireRole(request);
    const sql = getSql();

    // La note interne du refuge n'est jamais renvoyée à l'adoptant.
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
            SELECT d.id,d.animal_id,d.shelter_id,d.status,d.compatibility_score,d.message,
                   d.meeting_at,d.created_at,d.updated_at,
                   a.name AS animal_name,a.species AS animal_species,
                   s.name AS shelter_name
            FROM application_dossiers d
            JOIN animals a ON a.id=d.animal_id
            LEFT JOIN shelters s ON s.id=d.shelter_id
            WHERE d.adopter_id=${user.id}
            ORDER BY d.created_at DESC
          `;

    return privateJson(dossiers);
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireRole(request, "adopter");
    const sql = getSql();

    const body = await readJson(request);
    const animalId = text(body.animalId, 100, "Animal");
    const message = text(body.message, 2000, "Message");
    // Un score envoyé par le navigateur serait falsifiable : seules les réponses sont lues.
    // Elles servent au calcul et ne sont pas enregistrées.
    const profile = readProfile(body.answers);

    if (!animalId) throw new HttpError(400, "Animal requis");
    const animals = await sql`
      -- « needs » est nul si la colonne n'existe pas encore.
      SELECT id,shelter_id,to_jsonb(a) -> 'needs' AS needs FROM animals a WHERE id=${animalId} LIMIT 1
    `;
    if (!animals.length) throw new HttpError(404, "Animal introuvable");
    const score = profile && compatibility(readNeeds(animals[0].needs), profile).score;

    const existing = await sql`
      SELECT id FROM application_dossiers
      WHERE adopter_id=${user.id} AND animal_id=${animalId} AND status != 'withdrawn'
      LIMIT 1
    `;
    if (existing.length) {
      return privateJson(
        { message: "Une demande existe déjà pour cet animal", dossier: existing[0] },
        409,
      );
    }

    const id = randomUUID();
    await sql`
      INSERT INTO application_dossiers
        (id,adopter_id,animal_id,shelter_id,status,compatibility_score,message)
      VALUES
        (${id},${user.id},${animalId},${animals[0].shelter_id},'received',${score},${message || null})
    `;

    const dossiers = await sql`
      SELECT d.id,d.animal_id,d.shelter_id,d.status,d.compatibility_score,d.message,
             d.created_at,d.updated_at,a.name AS animal_name,a.species AS animal_species
      FROM application_dossiers d
      JOIN animals a ON a.id=d.animal_id
      WHERE d.id=${id}
    `;
    return privateJson(dossiers[0], 201);
  });
}
