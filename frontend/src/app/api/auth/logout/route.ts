import { NextRequest } from "next/server";
import { endSession, SESSION_COOKIE } from "@/lib/server/auth";
import { assertSameOrigin, handle, privateJson } from "@/lib/server/http";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    await endSession(request);
    const response = privateJson({ success: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  });
}
