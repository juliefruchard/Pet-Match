import { NextRequest } from "next/server";
import { askModel, readMessages } from "@/lib/server/assistant";
import { assertSameOrigin, handle, privateJson, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

export const maxDuration = 30;

/** Assistant ouvert à tous, sans compte. Aucune conversation n'est enregistrée. */
export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const messages = readMessages((await readJson(request)).messages);
    await rateLimit("chat", clientIp(request), 20);
    // Plafond commun à tous les visiteurs, pour maîtriser la facture.
    await rateLimit("chat-total", "all", 500);
    return privateJson({ reply: await askModel(messages) });
  });
}
