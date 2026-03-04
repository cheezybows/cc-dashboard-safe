import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";

type CredentialsPlatformId = "telegram";

const VALID_PLATFORMS: CredentialsPlatformId[] = ["telegram"];

/**
 * POST /api/connected-accounts/[platform]/credentials
 * Store credentials for credential-based platforms like Telegram bots.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { platform: platformParam } = await params;
  const platformId = platformParam as CredentialsPlatformId;
  if (!VALID_PLATFORMS.includes(platformId)) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  
  let credentials: Record<string, string>;
  
  if (platformId === "telegram") {
    // Telegram: store bot token and chat ID
    const botToken = typeof body.botToken === "string" ? body.botToken.trim() : "";
    const chatId = typeof body.chatId === "string" ? body.chatId.trim() : "";
    
    if (!botToken || !chatId) {
      return NextResponse.json(
        { error: "Provide botToken and chatId in request body" },
        { status: 400 }
      );
    }
    credentials = { botToken, chatId };
  } else {
    // Other platforms: store API key or auth token
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const authToken = typeof body.authToken === "string" ? body.authToken.trim() : "";
    
    if (!apiKey && !authToken) {
      return NextResponse.json(
        { error: "Provide apiKey or authToken in request body" },
        { status: 400 }
      );
    }
    credentials = apiKey ? { apiKey } : { authToken };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (prisma as any).platformConnection?.upsert({
    where: {
      userId_platformId: { userId, platformId },
    },
    create: {
      userId,
      platformId,
      credentials,
      label: null,
    },
    update: {
      credentials,
    },
  });

  return NextResponse.json({ success: true });
}
