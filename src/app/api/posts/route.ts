/**
 * Posts API - GET (list user's previous posts)
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerUserId } from "@/lib/session";

export async function GET() {
  try {
    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posts = await prisma.post.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    const formatted = posts.map((p) => ({
      id: p.id,
      caption: p.caption,
      hashtags: p.hashtags as string[],
      platforms: p.platforms as string[],
      createdAt: p.createdAt.toISOString(),
    }));

    return NextResponse.json(formatted);
  } catch (err) {
    console.error("GET /api/posts error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch posts" },
      { status: 500 }
    );
  }
}
