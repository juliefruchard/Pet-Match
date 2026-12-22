import { NextRequest } from "next/server";
import { getSql, requireRole } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { pastDate, REASON_MAX, STORY_MAX, storyColumnsMissing, text } from "@/lib/server/story";

/** Le refuge raconte l'histoire d'un de ses animaux. Un champ vide l'efface. */
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireRole(request, "shelter");
    if (!user.shelter_id) throw new HttpError(403, "Compte refuge non rattaché à une structure");
    await rateLimit("animal-story", user.id, 60);

    const body = await readJson(request);
    const story = text(body.story, STORY_MAX, "Histoire");
    const reason = text(body.arrivalReason, REASON_MAX, "Raison de l’arrivée");
    const arrivedOn = pastDate(body.arrivedOn, "Date d’arrivée");

    const { id } = await context.params;
    // Seul un animal de ce refuge peut être modifié.
    const rows = await getSql()`
      UPDATE animals
      SET story = ${story || null},
          arrival_reason = ${reason || null},
          arrived_on = ${arrivedOn || null}::date,
          updated_at = NOW()
      WHERE id = ${id} AND shelter_id = ${user.shelter_id}
      RETURNING id, story, arrival_reason, to_char(arrived_on, 'YYYY-MM-DD') AS arrived_on
    `.catch(storyColumnsMissing);
    if (!rows.length) throw new HttpError(404, "Animal introuvable");
    return privateJson(rows[0]);
  });
}
