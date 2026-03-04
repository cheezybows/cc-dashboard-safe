/**
 * OnlyFans authentication — cleanup temporary state after successful connection.
 * POST /api/connected-accounts/onlyfans/cleanup
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams;
  const state = searchParams.get("state");
  if (!state) {
    return NextResponse.json({ error: "State parameter required" }, { status: 400 });
  }

  await prisma.oAuthState.deleteMany({
    where: { state, userId, platformId: "onlyfans" },
  }).catch(() => {});

  return NextResponse.json({ success: true });
}
