/**
 * OnlyFans authentication — poll status and check for 2FA requirement.
 * GET /api/connected-accounts/onlyfans/poll?state=...
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.ONLYFANS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OnlyFans API key not configured" },
      { status: 500 }
    );
  }

  const searchParams = req.nextUrl.searchParams;
  const state = searchParams.get("state");
  if (!state) {
    return NextResponse.json({ error: "State parameter required" }, { status: 400 });
  }

  const oauthState = await prisma.oAuthState.findUnique({
    where: { state },
  });

  if (!oauthState || oauthState.userId !== userId || oauthState.platformId !== "onlyfans") {
    return NextResponse.json({ error: "Invalid state" }, { status: 400 });
  }

  if (oauthState.expiresAt < new Date()) {
    await prisma.oAuthState.delete({ where: { id: oauthState.id } }).catch(() => {});
    return NextResponse.json({ error: "State expired" }, { status: 400 });
  }

  const attemptId = oauthState.codeVerifier; // attempt_id stored here

  // Poll authentication status
  const pollRes = await fetch(`https://app.onlyfansapi.com/api/authenticate/${attemptId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!pollRes.ok) {
    const err = await pollRes.text();
    return NextResponse.json(
      { error: err || `Poll failed: ${pollRes.status}` },
      { status: pollRes.status }
    );
  }

  const pollData = (await pollRes.json()) as {
    status?: string;
    twoFactorPending?: boolean;
    account?: string;
    accountId?: string;
    id?: string;
    message?: string;
  };

  return NextResponse.json(pollData);
}
