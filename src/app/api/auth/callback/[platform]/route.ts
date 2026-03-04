import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { exchangeCodeForTokens } from "@/lib/platforms/oauth";
import { POST as nextAuthPost } from "@/app/api/auth/[...nextauth]/route";

type PlatformId = "x" | "instagram" | "youtube" | "facebook" | "reddit";

/**
 * POST /api/auth/callback/credentials
 * NextAuth credentials flow — forward to NextAuth handler.
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ platform: string }> }
) {
  const { platform } = await ctx.params;
  if (platform === "credentials") {
    return nextAuthPost(req, {
      params: Promise.resolve({ nextauth: ["callback", "credentials"] }),
    });
  }
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}

/**
 * GET /api/auth/callback/[platform]
 * OAuth callback. Exchange code for tokens and store connection.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform: platformParam } = await params;
  const platformId = platformParam as PlatformId;
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error");

  const dashboardUrl = new URL("/dashboard/connected", process.env.NEXTAUTH_URL ?? "http://localhost:3000");

  if (errorParam) {
    console.error(`[oauth] callback error for ${platformId}:`, errorParam, searchParams.get("error_description"));
    dashboardUrl.searchParams.set("error", errorParam);
    return NextResponse.redirect(dashboardUrl);
  }

  if (!code || !state) {
    dashboardUrl.searchParams.set("error", "missing_code_or_state");
    return NextResponse.redirect(dashboardUrl);
  }

  const oauthState = await prisma.oAuthState.findUnique({
    where: { state },
  });

  if (!oauthState || oauthState.platformId !== platformId) {
    dashboardUrl.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(dashboardUrl);
  }

  if (oauthState.expiresAt < new Date()) {
    await prisma.oAuthState.delete({ where: { id: oauthState.id } }).catch(() => {});
    dashboardUrl.searchParams.set("error", "state_expired");
    return NextResponse.redirect(dashboardUrl);
  }

  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const redirectUri = `${baseUrl}/api/auth/callback/${platformId}`;

  const tokens = await exchangeCodeForTokens(
    platformId as PlatformId,
    code,
    redirectUri,
    oauthState.codeVerifier
  );

  await prisma.oAuthState.delete({ where: { id: oauthState.id } }).catch(() => {});

  if (!tokens) {
    dashboardUrl.searchParams.set("error", "token_exchange_failed");
    return NextResponse.redirect(dashboardUrl);
  }

  const expiresAt = tokens.expires_in
    ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
    : null;

  await prisma.platformConnection.upsert({
    where: {
      userId_platformId: { userId: oauthState.userId, platformId },
    },
    create: {
      userId: oauthState.userId,
      platformId,
      credentials: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        expires_at: expiresAt,
      },
      label: null,
    },
    update: {
      credentials: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        expires_at: expiresAt,
      },
    },
  });

  dashboardUrl.searchParams.set("connected", platformId);
  return NextResponse.redirect(dashboardUrl);
}
