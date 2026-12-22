import { NextResponse } from "next/server";
import { getSql } from "@/lib/server/auth";
import { handle, readLimit } from "@/lib/server/http";

export async function GET(request: Request) {
  return handle(async () => {
    const shelters = await getSql()`
      SELECT * FROM shelters
      ORDER BY updated_at DESC
      LIMIT ${readLimit(request, 100, 500)}
    `;
    return NextResponse.json(shelters);
  });
}
