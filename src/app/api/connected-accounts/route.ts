import { NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";

/**
 * GET /api/connected-accounts
 * List the current user's platform connections (no credentials returned).
 */
export async function GET() {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const connections = await prisma.platformConnection.findMany({
    where: { userId },
    select: { platformId: true, label: true, connectedAt: true },
  });

  const byPlatform = Object.fromEntries(
    connections.map((c) => [c.platformId, { label: c.label, connectedAt: c.connectedAt }])
  );

  return NextResponse.json(byPlatform);
}
