import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";
import { generatePKCE, buildAuthorizeUrl } from "@/lib/platforms/oauth";
import { OAUTH_PLATFORMS } from "@/lib/platforms/config";
import crypto from "crypto";

type PlatformId = "x" | "instagram" | "youtube" | "facebook" | "reddit" | "onlyfans" | "fansly";

/**
 * GET /api/connected-accounts/[platform]/connect
 * Start OAuth flow for the platform. Redirects to the platform's authorize URL.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.redirect(new URL("/", process.env.NEXTAUTH_URL ?? "http://localhost:3000"));
  }

  const { platform: platformParam } = await params;
  const platformId = platformParam as PlatformId;
  if (!OAUTH_PLATFORMS.includes(platformId)) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  const { codeVerifier, codeChallenge } = generatePKCE();
  const state = crypto.randomBytes(24).toString("base64url");

  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const redirectUri = `${baseUrl}/api/auth/callback/${platformId}`;

  await prisma.oAuthState.create({
    data: {
      state,
      codeVerifier,
      userId,
      platformId,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 min
    },
  });

  const authorizeUrl = buildAuthorizeUrl(platformId, redirectUri, state, codeChallenge);
  if (!authorizeUrl) {
    return NextResponse.json(
      { error: "OAuth not configured for this platform. Set env vars." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(authorizeUrl);
}
