/**
 * Reddit adapter — OAuth 2.0, POST /api/submit.
 * Supports text/self posts; for images uses kind "image" with URL (requires hosted media).
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

const USER_AGENT = "cc-dashboard:1.0 (by /u/ccDashboard)";

function formatCaptionWithHashtags(caption: string, hashtags: string[]): string {
  const tagStr = hashtags.length > 0 ? " " + hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "";
  return (caption + tagStr).trim();
}

export const redditAdapter: PlatformAdapter = {
  platformId: "reddit",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    const conn = await prisma.platformConnection.findUnique({
      where: { userId_platformId: { userId, platformId: "reddit" } },
    });

    if (!conn) {
      return { success: false, error: "Reddit account not connected" };
    }

    const creds = conn.credentials as { access_token?: string; subreddit?: string } | null;
    const accessToken = creds?.access_token;
    const subreddit = creds?.subreddit || "test";

    if (!accessToken) {
      return { success: false, error: "Reddit token missing" };
    }

    const text = formatCaptionWithHashtags(input.caption, input.hashtags);

    // Reddit API: kind "self" for text, "image" for single image (needs url)
    // For text-only or first media as link, we use "self" with text
    const hasImage = input.mediaItems.some((m) => m.mimeType.startsWith("image/"));
    let kind: "self" | "image" = hasImage && input.mediaItems.length === 1 ? "image" : "self";

    const formBody = new URLSearchParams({
      api_type: "json",
      kind,
      sr: subreddit,
      title: text.slice(0, 300) || "Post",
      ...(kind === "self" ? { text } : {}),
    });

    if (kind === "image") {
      // Upload image to get URL, then submit as link post
      try {
        const media = input.mediaItems[0];
        const uploadForm = new FormData();
        uploadForm.append("file", new Blob([new Uint8Array(media.buffer)], { type: media.mimeType }), "image");

        const uploadRes = await fetch("https://0x0.st", { method: "POST", body: uploadForm });
        if (!uploadRes.ok) throw new Error("Upload failed");
        const imageUrl = (await uploadRes.text()).trim();
        if (!imageUrl.startsWith("http")) throw new Error("Invalid URL");

        formBody.set("kind", "link");
        formBody.set("url", imageUrl);
        formBody.set("title", text.slice(0, 300) || "Post");
      } catch (e) {
        console.error("[reddit adapter] image upload failed:", e);
        formBody.set("kind", "self");
        formBody.set("text", text);
      }
    }

    const res = await fetch("https://oauth.reddit.com/api/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": USER_AGENT,
      },
      body: formBody.toString(),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[reddit adapter] submit failed:", res.status, err);
      return { success: false, error: err || `HTTP ${res.status}` };
    }

    const data = (await res.json()) as { json?: { errors?: string[][]; data?: { url?: string } } };
    const errors = data?.json?.errors;
    if (errors?.length) {
      return { success: false, error: errors.flat().join(", ") };
    }

    return { success: true, externalId: data?.json?.data?.url };
  },
};
