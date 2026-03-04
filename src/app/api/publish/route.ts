/**
 * Publish API — accepts media, caption, hashtags, pricing, collaborators.
 * Optional: scheduledFor (ISO string) to schedule for a later time.
 * Server-side enforcement: strips mainstream platforms if content is NSFW.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapters";
import { getServerUserId } from "@/lib/session";
import { prisma } from "@/lib/db";
import { MAINSTREAM_PLATFORMS } from "@/lib/types";
import type { ContentRating, PlatformId } from "@/lib/types";
import type { PublishResult } from "@/lib/types";
import path from "path";
import fs from "fs/promises";

const UPLOAD_BASE = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads", "scheduled");

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const caption = (formData.get("caption") as string) || "";
    const hashtagsRaw = formData.get("hashtags");
    const hashtags = Array.isArray(hashtagsRaw)
      ? hashtagsRaw as string[]
      : typeof hashtagsRaw === "string"
        ? JSON.parse(hashtagsRaw || "[]")
        : [];
    const contentRating = (formData.get("contentRating") as ContentRating) || "nsfw";
    const freePreviewDefault = formData.get("freePreview") === "true";
    const priceDollarsRaw = formData.get("priceDollars");
    const priceCents = priceDollarsRaw != null && priceDollarsRaw !== ""
      ? Math.round(parseFloat(String(priceDollarsRaw)) * 100)
      : undefined;
    const platformsRaw = formData.get("platforms");
    const platforms = Array.isArray(platformsRaw)
      ? (platformsRaw as PlatformId[])
      : typeof platformsRaw === "string"
        ? (JSON.parse(platformsRaw || "[]") as PlatformId[])
        : [];
    const taggedCollaboratorIdsRaw = formData.get("taggedCollaboratorIds");
    const taggedCollaboratorIds = typeof taggedCollaboratorIdsRaw === "string"
      ? (JSON.parse(taggedCollaboratorIdsRaw || "[]") as string[])
      : [];

    const scheduledForRaw = formData.get("scheduledFor") as string | null;
    const scheduledFor = scheduledForRaw ? new Date(scheduledForRaw) : null;
    const now = new Date();
    const isScheduled = scheduledFor != null && !isNaN(scheduledFor.getTime()) && scheduledFor > now;

    // SFW gate: strip mainstream platforms when content is NSFW
    const safePlatforms = contentRating === "sfw"
      ? platforms
      : platforms.filter((p) => !MAINSTREAM_PLATFORMS.includes(p));

    const mediaFiles = formData.getAll("media") as File[];
    const freePreviewPerMediaRaw = formData.get("freePreviewPerMedia");
    const freePreviewPerMedia = typeof freePreviewPerMediaRaw === "string"
      ? (JSON.parse(freePreviewPerMediaRaw || "[]") as boolean[])
      : [];

    if (!mediaFiles.length) {
      return NextResponse.json(
        { error: "No media files provided" },
        { status: 400 }
      );
    }

    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const mediaItems = await Promise.all(
      mediaFiles.map(async (file, i) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type || "application/octet-stream",
        freePreview: freePreviewPerMedia[i] ?? freePreviewDefault,
      }))
    );

    // —— Scheduled: save to disk and create ScheduledPost ——
    if (isScheduled) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = prisma as any;
      if (!db.scheduledPost) {
        return NextResponse.json(
          { error: "Scheduled posts not available. Run: npx prisma generate" },
          { status: 500 }
        );
      }

      const scheduled = await db.scheduledPost.create({
        data: {
          userId,
          caption,
          hashtags,
          platforms: safePlatforms,
          contentRating,
          freePreviewDefault,
          freePreviewPerMedia,
          priceCents: priceCents ?? null,
          taggedCollaboratorIds,
          scheduledFor,
          mediaPaths: [], // set after writing files
        },
      });

      const dir = path.join(UPLOAD_BASE, scheduled.id);
      await ensureDir(dir);
      const mediaPaths: string[] = [];
      for (let i = 0; i < mediaItems.length; i++) {
        const ext = mediaItems[i].mimeType.startsWith("video/") ? "mp4" : "jpg";
        const filePath = path.join(dir, `media-${i}.${ext}`);
        await fs.writeFile(filePath, mediaItems[i].buffer);
        mediaPaths.push(filePath);
      }

      await db.scheduledPost.update({
        where: { id: scheduled.id },
        data: { mediaPaths },
      });

      return NextResponse.json({
        scheduled: true,
        scheduledFor: scheduledFor.toISOString(),
        id: scheduled.id,
      });
    }

    // —— Immediate publish ——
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

    await prisma.post.create({
      data: {
        userId,
        caption,
        hashtags,
        platforms: safePlatforms,
      },
    });

    const results: PublishResult[] = [];
    for (const platformId of safePlatforms) {
      const adapter = getAdapter(platformId);
      if (!adapter) {
        results.push({ platformId, success: false, error: "Adapter not found" });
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

      results.push({
        platformId,
        success: result.success,
        error: result.error,
      });
    }

    return NextResponse.json({ results });
  } catch (err) {
    console.error("Publish error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Publish failed" },
      { status: 500 }
    );
  }
}
