/**
 * Process scheduled posts: find posts where scheduledFor <= now, publish, then delete.
 * Call via Vercel Cron (CRON_SECRET) or manually for testing.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapters";
import { prisma } from "@/lib/db";
import { MAINSTREAM_PLATFORMS } from "@/lib/types";
import type { PlatformId } from "@/lib/types";
import fs from "fs/promises";
import path from "path";

const UPLOAD_BASE = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads", "scheduled");

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    if (!db.scheduledPost) {
      return NextResponse.json({ error: "ScheduledPost model not available" }, { status: 500 });
    }

    const due = await db.scheduledPost.findMany({
      where: { scheduledFor: { lte: new Date() } },
      orderBy: { scheduledFor: "asc" },
    });

    const processed: { id: string; results: string[] }[] = [];

    for (const post of due) {
      const userId = post.userId;
      const caption = post.caption as string;
      const hashtags = (post.hashtags as string[]) ?? [];
      const platforms = (post.platforms as PlatformId[]) ?? [];
      const freePreviewDefault = post.freePreviewDefault === true;
      const freePreviewPerMedia = (post.freePreviewPerMedia as boolean[]) ?? [];
      const priceCents = post.priceCents ?? undefined;
      const taggedCollaboratorIds = (post.taggedCollaboratorIds as string[]) ?? [];
      const mediaPaths = (post.mediaPaths as string[]) ?? [];

      const mediaItems = await Promise.all(
        mediaPaths.map(async (filePath, i) => {
          const buffer = await fs.readFile(filePath);
          const mimeType = filePath.endsWith(".mp4") ? "video/mp4" : "image/jpeg";
          return {
            buffer,
            mimeType,
            freePreview: freePreviewPerMedia[i] ?? freePreviewDefault,
          };
        })
      );

      const taggedUsernames: Record<string, string> = {};
      if (taggedCollaboratorIds.length > 0) {
        const collaborators = await prisma.collaborator.findMany({
          where: { id: { in: taggedCollaboratorIds }, userId },
        });
        for (const c of collaborators) {
          const usernames = (c.usernames as Record<string, string>) ?? {};
          for (const [platformId, username] of Object.entries(usernames)) {
            if (username) {
              taggedUsernames[platformId] = taggedUsernames[platformId]
                ? `${taggedUsernames[platformId]} ${username}`
                : username;
            }
          }
        }
      }

      const safePlatforms =
        post.contentRating === "sfw"
          ? platforms
          : platforms.filter((p: PlatformId) => !MAINSTREAM_PLATFORMS.includes(p));

      const resultLines: string[] = [];

      for (const platformId of safePlatforms) {
        const adapter = getAdapter(platformId);
        if (!adapter) {
          resultLines.push(`${platformId}: adapter not found`);
          continue;
        }
        const result = await adapter.publish(userId, {
          mediaItems,
          caption,
          hashtags,
          freePreview: adapter.supportsFreePreview ? freePreviewDefault : undefined,
          priceCents: adapter.supportsPaidContent ? priceCents : undefined,
          taggedUsernames,
        });
        resultLines.push(`${platformId}: ${result.success ? "ok" : result.error ?? "failed"}`);
      }

      await prisma.post.create({
        data: {
          userId,
          caption,
          hashtags,
          platforms: safePlatforms,
        },
      });

      const dir = path.join(UPLOAD_BASE, post.id);
      try {
        const files = await fs.readdir(dir);
        for (const f of files) {
          await fs.unlink(path.join(dir, f));
        }
        await fs.rmdir(dir);
      } catch {
        // ignore if dir already removed
      }

      await db.scheduledPost.delete({ where: { id: post.id } });
      processed.push({ id: post.id, results: resultLines });
    }

    return NextResponse.json({ processed: processed.length, items: processed });
  } catch (err) {
    console.error("Scheduled publish error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Scheduled publish failed" },
      { status: 500 }
    );
  }
}
