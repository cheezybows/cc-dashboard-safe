/**
 * Telegram adapter — Telegram Bot API.
 * Uses bot token stored in PlatformConnection credentials.
 */

import { prisma } from "@/lib/db";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

function formatCaptionWithHashtags(caption: string, hashtags: string[]): string {
  const tagStr = hashtags.length > 0 ? " " + hashtags.map((t) => `#${t.replace(/^#/, "")}`).join(" ") : "";
  return (caption + tagStr).trim();
}

async function sendMessage(
  botToken: string,
  chatId: string,
  text: string,
  media?: { buffer: Buffer; mimeType: string; isVideo: boolean }
): Promise<{ success: boolean; error?: string; messageId?: number }> {
  const apiUrl = `https://api.telegram.org/bot${botToken}`;

  if (media) {
    // Send media with caption
    const formData = new FormData();
    const blob = new Blob([new Uint8Array(media.buffer)], { type: media.mimeType });
    const method = media.isVideo ? "sendVideo" : "sendPhoto";
    const fieldName = media.isVideo ? "video" : "photo";
    
    formData.append(fieldName, blob, `media.${media.isVideo ? "mp4" : "jpg"}`);
    formData.append("chat_id", chatId);
    formData.append("caption", text);
    formData.append("parse_mode", "HTML");

    const res = await fetch(`${apiUrl}/${method}`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[telegram adapter] send media failed:", res.status, err);
      return { success: false, error: err || `HTTP ${res.status}` };
    }

    const data = (await res.json()) as { ok: boolean; result?: { message_id?: number }; description?: string };
    if (!data.ok) {
      return { success: false, error: data.description || "Failed to send media" };
    }

    return { success: true, messageId: data.result?.message_id };
  } else {
    // Send text-only message
    const res = await fetch(`${apiUrl}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[telegram adapter] send message failed:", res.status, err);
      return { success: false, error: err || `HTTP ${res.status}` };
    }

    const data = (await res.json()) as { ok: boolean; result?: { message_id?: number }; description?: string };
    if (!data.ok) {
      return { success: false, error: data.description || "Failed to send message" };
    }

    return { success: true, messageId: data.result?.message_id };
  }
}

export const telegramAdapter: PlatformAdapter = {
  platformId: "telegram",
  supportsPaidContent: false,
  supportsFreePreview: false,

  async publish(userId: string, input: AdapterPublishInput): Promise<AdapterPublishResult> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const conn = await (prisma as any).platformConnection?.findUnique({
      where: { userId_platformId: { userId, platformId: "telegram" } },
    });

    if (!conn) {
      return { success: false, error: "Telegram bot not connected" };
    }

    const creds = conn.credentials as { botToken?: string; chatId?: string } | null;
    const botToken = creds?.botToken;
    const chatId = creds?.chatId;

    if (!botToken) {
      return { success: false, error: "Telegram bot token missing. Add your bot token in Connected Accounts." };
    }

    if (!chatId) {
      return { success: false, error: "Telegram chat ID missing. Add your channel/chat ID in Connected Accounts." };
    }

    const text = formatCaptionWithHashtags(input.caption, input.hashtags);

    // Telegram Bot API has limitations:
    // - Can send one media per message
    // - For multiple media, send separate messages or use media group (more complex)
    // For simplicity, send first media with caption, then text-only for remaining media
    
    if (input.mediaItems.length > 0) {
      const firstMedia = input.mediaItems[0];
      const isVideo = firstMedia.mimeType.startsWith("video/");
      
      const result = await sendMessage(botToken, chatId, text, {
        buffer: firstMedia.buffer,
        mimeType: firstMedia.mimeType,
        isVideo,
      });

      if (!result.success) {
        return { success: false, error: result.error };
      }

      // If there are more media items, send them as separate messages
      // Note: Telegram doesn't support multiple media in one post easily
      for (let i = 1; i < input.mediaItems.length; i++) {
        const media = input.mediaItems[i];
        const isVideo = media.mimeType.startsWith("video/");
        await sendMessage(botToken, chatId, "", {
          buffer: media.buffer,
          mimeType: media.mimeType,
          isVideo,
        });
      }

      return {
        success: true,
        externalId: result.messageId?.toString(),
      };
    } else {
      // Text-only message
      const result = await sendMessage(botToken, chatId, text);
      return {
        success: result.success,
        error: result.error,
        externalId: result.messageId?.toString(),
      };
    }
  },
};
