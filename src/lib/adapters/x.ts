/**
 * X (Twitter) adapter — OAuth 2.0, POST /2/tweets, v1.1 media upload.
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

function formatCaptionWithHashtags(caption: string, hashtags: string[]): string {
  const tagStr = hashtags.length > 0 ? " " + hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "";
  const text = (caption + tagStr).trim();
  return text.slice(0, 280);
}

async function uploadMedia(
  accessToken: string,
  buffer: Buffer,
  mimeType: string
): Promise<string | null> {
  // X v1.1 media upload: multipart/form-data with "media" field
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType || "application/octet-stream" });
  formData.append("media", blob, "media");

  const res = await fetch("https://upload.twitter.com/1.1/media/upload.json", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("[x adapter] media upload failed:", res.status, err);
    return null;
  }

  const data = (await res.json()) as { media_id_string?: string };
  return data.media_id_string ?? null;
}

async function createTweet(
  accessToken: string,
  text: string,
  mediaIds: string[],
  taggedUsernames?: string
): Promise<{ success: boolean; error?: string; id?: string }> {
  let tweetText = text;
  if (taggedUsernames) {
    const mentions = taggedUsernames.split(/\s+/).filter(Boolean).map((u) => `@${u.replace(/^@/, "")}`).join(" ");
    if (mentions) tweetText = (text + " " + mentions).trim();
  }
  tweetText = tweetText.slice(0, 280);

  const body: Record<string, unknown> = { text: tweetText };

  if (mediaIds.length > 0) {
    body.media = { media_ids: mediaIds };
  }

  const res = await fetch("https://api.twitter.com/2/tweets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("[x adapter] create tweet failed:", res.status, err);
    return { success: false, error: err || `HTTP ${res.status}` };
  }

  const data = (await res.json()) as { data?: { id?: string } };
  return { success: true, id: data.data?.id };
}

export const xAdapter: PlatformAdapter = {
  platformId: "x",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    const conn = await prisma.platformConnection.findUnique({
      where: { userId_platformId: { userId, platformId: "x" } },
    });

    if (!conn) {
      return { success: false, error: "X account not connected" };
    }

    const creds = conn.credentials as { access_token?: string } | null;
    const accessToken = creds?.access_token;

    if (!accessToken) {
      return { success: false, error: "X token missing" };
    }

    const text = formatCaptionWithHashtags(input.caption, input.hashtags);
    const taggedUsernames = input.taggedUsernames?.x;

    const mediaIds: string[] = [];
    for (const item of input.mediaItems) {
      const id = await uploadMedia(accessToken, item.buffer, item.mimeType);
      if (id) mediaIds.push(id);
    }

    const result = await createTweet(accessToken, text, mediaIds, taggedUsernames);

    return {
      success: result.success,
      error: result.error,
      externalId: result.id,
    };
  },
};
