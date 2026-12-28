import { NextRequest } from "next/server";
import { getSql, requireRole } from "@/lib/server/auth";
import { assertSameOrigin, handle, HttpError, privateJson, readJson, text } from "@/lib/server/http";

const STATUSES = ["received", "complete", "interview", "visit", "validated", "refused", "withdrawn"];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireRole(request, "shelter");

    const body = await readJson(request);
    const status = text(body.status, 20, "Statut");
    if (!STATUSES.includes(status)) throw new HttpError(400, "Statut invalide");
    // Sans note dans la requête, la note existante est conservée.
    const keepNote = body.internalNote === undefined;
    const internalNote = text(body.internalNote, 2000, "Note interne");

    const { id } = await context.params;
    // RETURNING : seul un dossier appartenant à ce refuge peut être renvoyé.
    const dossiers = await getSql()`
      UPDATE application_dossiers
      SET status=${status},
          internal_note=CASE WHEN ${keepNote}::boolean THEN internal_note ELSE ${internalNote || null} END,
          updated_at=NOW()
      WHERE id=${id} AND shelter_id=${user.shelter_id}
      RETURNING *
    `;
    if (!dossiers.length) throw new HttpError(404, "Dossier introuvable");
    return privateJson(dossiers[0]);
  });
}
