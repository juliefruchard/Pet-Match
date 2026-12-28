import { NextRequest } from "next/server";
import { getSql, requireRole } from "@/lib/server/auth";
import { handle, HttpError, privateJson } from "@/lib/server/http";
import { storyColumnsMissing } from "@/lib/server/story";

/** Animaux du refuge connecté, avec leur histoire et leurs besoins, pour l'espace refuge. */
export async function GET(request: NextRequest) {
  return handle(async () => {
    const user = await requireRole(request, "shelter");
    if (!user.shelter_id) throw new HttpError(403, "Compte refuge non rattaché à une structure");
    const animals = await getSql()`
      SELECT id, name, species, age_text, status, story, arrival_reason,
             to_char(arrived_on, 'YYYY-MM-DD') AS arrived_on,
             to_jsonb(animals) -> 'needs' AS needs
      FROM animals
      WHERE shelter_id = ${user.shelter_id}
      ORDER BY name
      LIMIT 200
    `.catch(storyColumnsMissing);
    return privateJson(animals);
  });
}
