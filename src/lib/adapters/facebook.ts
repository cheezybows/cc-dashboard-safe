/**
 * Facebook adapter — Meta Graph API, POST /{page-id}/photos.
 * Fetches user's pages via /me/accounts and posts to first page.
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

async function getPageToken(accessToken: string): Promise<{ pageId: string; pageToken: string } | null> {
  const res = await fetch(
    `https://graph.facebook.com/v21.0/me/accounts?fields=id,access_token&access_token=${accessToken}`
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { data?: { id: string; access_token: string }[] };
  const pages = data?.data ?? [];
  const page = pages[0];
  return page ? { pageId: page.id, pageToken: page.access_token } : null;
}

export const facebookAdapter: PlatformAdapter = {
  platformId: "facebook",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    const conn = await prisma.platformConnection.findUnique({
      where: { userId_platformId: { userId, platformId: "facebook" } },
    });

    if (!conn) {
      return { success: false, error: "Facebook account not connected" };
    }

    const creds = conn.credentials as { access_token?: string; page_id?: string; page_token?: string } | null;
    const accessToken = creds?.access_token;

    if (!accessToken) {
      return { success: false, error: "Facebook token missing" };
    }

    let pageId = creds?.page_id;
    let pageToken = creds?.page_token;

    if (!pageId || !pageToken) {
      const page = await getPageToken(accessToken);
      if (!page) {
        return { success: false, error: "No Facebook Page found. Connect a Page you manage." };
      }
      pageId = page.pageId;
      pageToken = page.pageToken;
    }

    const caption = (input.caption + (input.hashtags.length ? " " + input.hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "")).trim();

    // Post first image as photo; multiple images = multiple posts or use feed
    const imageItem = input.mediaItems.find((m) => m.mimeType.startsWith("image/"));
    if (imageItem) {
      const formData = new FormData();
      formData.append("source", new Blob([new Uint8Array(imageItem.buffer)], { type: imageItem.mimeType }), "image");
      if (caption) formData.append("message", caption);

      const res = await fetch(`https://graph.facebook.com/v21.0/${pageId}/photos`, {
        method: "POST",
        headers: { Authorization: `Bearer ${pageToken}` },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.text();
        console.error("[facebook adapter] photo post failed:", res.status, err);
        return { success: false, error: err || `HTTP ${res.status}` };
      }

      const data = (await res.json()) as { id?: string } | { error?: { message?: string } };
      if ("error" in data) {
        return { success: false, error: data.error?.message || "Unknown error" };
      }
      return { success: true, externalId: data.id };
    }

    // Text-only: post to feed
    const feedRes = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${pageToken}` },
      body: JSON.stringify({ message: caption || " " }),
    });

    if (!feedRes.ok) {
      const err = await feedRes.text();
      return { success: false, error: err || `HTTP ${feedRes.status}` };
    }

    const feedData = (await feedRes.json()) as { id?: string } | { error?: { message?: string } };
    if ("error" in feedData) {
      return { success: false, error: feedData.error?.message || "Unknown error" };
    }
    return { success: true, externalId: feedData.id };
  },
};
