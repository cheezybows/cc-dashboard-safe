/**
 * YouTube adapter — YouTube Data API v3, resumable video upload.
 * Supports video uploads only (images are skipped).
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

function formatCaptionWithHashtags(caption: string, hashtags: string[]): string {
  const tagStr = hashtags.length > 0 ? " " + hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "";
  return (caption + tagStr).trim();
}

export const youtubeAdapter: PlatformAdapter = {
  platformId: "youtube",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    const conn = await prisma.platformConnection.findUnique({
      where: { userId_platformId: { userId, platformId: "youtube" } },
    });

    if (!conn) {
      return { success: false, error: "YouTube account not connected" };
    }

    const creds = conn.credentials as { access_token?: string } | null;
    const accessToken = creds?.access_token;

    if (!accessToken) {
      return { success: false, error: "YouTube token missing" };
    }

    const videoItem = input.mediaItems.find((m) => m.mimeType.startsWith("video/"));
    if (!videoItem) {
      return { success: false, error: "YouTube requires at least one video file" };
    }

    const title = formatCaptionWithHashtags(input.caption, input.hashtags).slice(0, 100) || "Untitled";
    const description = formatCaptionWithHashtags(input.caption, input.hashtags).slice(0, 5000);

    const metadata = {
      snippet: { title, description, tags: input.hashtags.slice(0, 500).map((t) => t.slice(0, 30)) },
      status: { privacyStatus: "public" },
    };

    // Step 1: Initiate resumable upload
    const initRes = await fetch(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          Authorization: `Bearer ${accessToken}`,
          "X-Upload-Content-Type": videoItem.mimeType,
          "X-Upload-Content-Length": String(videoItem.buffer.length),
        },
        body: JSON.stringify(metadata),
      }
    );

    if (!initRes.ok) {
      const err = await initRes.text();
      console.error("[youtube adapter] init upload failed:", initRes.status, err);
      return { success: false, error: err || `HTTP ${initRes.status}` };
    }

    const uploadUrl = initRes.headers.get("Location");
    if (!uploadUrl) {
      return { success: false, error: "No upload URL from YouTube" };
    }

    // Step 2: Upload the video bytes
    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": videoItem.mimeType,
        "Content-Length": String(videoItem.buffer.length),
      },
      body: videoItem.buffer,
    });

    if (!uploadRes.ok) {
      const err = await uploadRes.text();
      console.error("[youtube adapter] upload failed:", uploadRes.status, err);
      return { success: false, error: err || `HTTP ${uploadRes.status}` };
    }

    const data = (await uploadRes.json()) as { id?: string } | { error?: { message?: string } };
    if ("error" in data) {
      return { success: false, error: data.error?.message || "Unknown error" };
    }

    return { success: true, externalId: data.id };
  },
};
