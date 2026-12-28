import { NextRequest } from "next/server";
import { readNeeds } from "@/lib/compatibility";
import { getSql, requireRole } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { storyColumnsMissing } from "@/lib/server/story";

/** Le refuge enregistre les besoins d'un de ses animaux. Un champ absent devient « non précisé ». */
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireRole(request, "shelter");
    if (!user.shelter_id) throw new HttpError(403, "Compte refuge non rattaché à une structure");
    await rateLimit("animal-needs", user.id, 60);

    const body = await readJson(request);
    const needs = readNeeds(body);
    // Une valeur refusée est signalée plutôt qu'effacée en silence.
    if (Object.entries(body).some(([key, value]) => value !== null && !(key in needs))) {
      throw new HttpError(400, "Un des besoins indiqués est invalide");
    }

    const { id } = await context.params;
    // Seul un animal de ce refuge peut être modifié.
    const rows = await getSql()`
      UPDATE animals
      SET needs = ${JSON.stringify(needs)}::jsonb, updated_at = NOW()
      WHERE id = ${id} AND shelter_id = ${user.shelter_id}
      RETURNING id, needs
    `.catch(storyColumnsMissing);
    if (!rows.length) throw new HttpError(404, "Animal introuvable");
    return privateJson(rows[0]);
  });
}
