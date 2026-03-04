import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";

type PlatformId = "x" | "instagram" | "youtube" | "facebook" | "reddit" | "telegram" | "tiktok" | "snapchat";

const VALID_PLATFORMS: PlatformId[] = [
  "x", "instagram", "youtube", "facebook", "reddit", "telegram", "tiktok", "snapchat",
];

/**
 * DELETE /api/connected-accounts/[platform]
 * Disconnect the platform for the current user.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ platform: string }> }
) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { platform: platformParam } = await params;
  const platformId = platformParam as PlatformId;
  if (!VALID_PLATFORMS.includes(platformId)) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  await prisma.platformConnection.deleteMany({
    where: { userId, platformId },
  });

  return NextResponse.json({ success: true });
}
