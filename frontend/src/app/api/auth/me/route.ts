import { NextRequest } from "next/server";
import { getSession } from "@/lib/server/auth";
import { handle, privateJson } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handle(async () => privateJson({ user: await getSession(request) }));
}
