/**
 * Instagram adapter — Meta Graph API.
 * Creates media container from image URL, then publishes.
 * Note: Instagram requires media at a publicly accessible URL (no direct upload).
 * Use /api/upload-temp or similar to get a public URL before publishing.
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

async function getIgUserId(accessToken: string): Promise<string | null> {
  const res = await fetch(
    `https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account&access_token=${accessToken}`
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { instagram_business_account?: { id: string } }[] };
  for (const page of data?.data ?? []) {
    if (page.instagram_business_account?.id) {
      return page.instagram_business_account.id;
    }
  }
  return null;
}

/** Upload media buffer to 0x0.st to get a public URL for Instagram. */
async function getPublicMediaUrl(buffer: Buffer, mimeType: string): Promise<string> {
  const formData = new FormData();
  formData.append("file", new Blob([new Uint8Array(buffer)], { type: mimeType }), "media");

  const res = await fetch("https://0x0.st", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Temp media upload failed");
  }

  const url = (await res.text()).trim();
  if (!url.startsWith("http")) {
    throw new Error("Invalid URL from temp upload");
  }
  return url;
}

export const instagramAdapter: PlatformAdapter = {
  platformId: "instagram",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    const conn = await prisma.platformConnection.findUnique({
      where: { userId_platformId: { userId, platformId: "instagram" } },
    });

    if (!conn) {
      return { success: false, error: "Instagram account not connected" };
    }

    const creds = conn.credentials as { access_token?: string; ig_user_id?: string } | null;
    const accessToken = creds?.access_token;

    if (!accessToken) {
      return { success: false, error: "Instagram token missing" };
    }

    let igUserId = creds?.ig_user_id;
    if (!igUserId) {
      igUserId = await getIgUserId(accessToken) ?? undefined;
      if (!igUserId) {
        return { success: false, error: "No Instagram Business account linked. Connect a Facebook Page with Instagram." };
      }
    }

    const caption = (input.caption + (input.hashtags.length ? " " + input.hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "")).trim().slice(0, 2200);

    const imageItem = input.mediaItems.find((m) => m.mimeType.startsWith("image/"));
    const videoItem = input.mediaItems.find((m) => m.mimeType.startsWith("video/"));

    try {
      if (imageItem) {
        const imageUrl = await getPublicMediaUrl(imageItem.buffer, imageItem.mimeType);

        const createRes = await fetch(
          `https://graph.facebook.com/v21.0/${igUserId}/media?image_url=${encodeURIComponent(imageUrl)}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`,
          { method: "POST" }
        );

        if (!createRes.ok) {
          const err = await createRes.text();
          console.error("[instagram adapter] create media failed:", createRes.status, err);
          return { success: false, error: err || `HTTP ${createRes.status}` };
        }

        const createData = (await createRes.json()) as { id?: string } | { error?: { message?: string } };
        if ("error" in createData) {
          return { success: false, error: createData.error?.message || "Unknown error" };
        }

        const containerId = createData.id;
        if (!containerId) return { success: false, error: "No container ID" };

        const publishRes = await fetch(
          `https://graph.facebook.com/v21.0/${igUserId}/media_publish?creation_id=${containerId}&access_token=${accessToken}`,
          { method: "POST" }
        );

        if (!publishRes.ok) {
          const err = await publishRes.text();
          return { success: false, error: err || `HTTP ${publishRes.status}` };
        }

        const publishData = (await publishRes.json()) as { id?: string };
        return { success: true, externalId: publishData.id };
      }

      if (videoItem) {
        const videoUrl = await getPublicMediaUrl(videoItem.buffer, videoItem.mimeType);

        const createRes = await fetch(
          `https://graph.facebook.com/v21.0/${igUserId}/media?media_type=REELS&video_url=${encodeURIComponent(videoUrl)}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`,
          { method: "POST" }
        );

        if (!createRes.ok) {
          const err = await createRes.text();
          return { success: false, error: err || `HTTP ${createRes.status}` };
        }

        const createData = (await createRes.json()) as { id?: string } | { error?: { message?: string } };
        if ("error" in createData) {
          return { success: false, error: createData.error?.message || "Unknown error" };
        }

        const containerId = createData.id;
        if (!containerId) return { success: false, error: "No container ID" };

        const publishRes = await fetch(
          `https://graph.facebook.com/v21.0/${igUserId}/media_publish?creation_id=${containerId}&access_token=${accessToken}`,
          { method: "POST" }
        );

        if (!publishRes.ok) {
          const err = await publishRes.text();
          return { success: false, error: err || `HTTP ${publishRes.status}` };
        }

        const publishData = (await publishRes.json()) as { id?: string };
        return { success: true, externalId: publishData.id };
      }

      return { success: false, error: "Instagram requires at least one image or video" };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      return { success: false, error: msg };
    }
  },
};
