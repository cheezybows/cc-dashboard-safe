import type { PlatformId } from "@/lib/types";

export const ALL_PLATFORMS: PlatformId[] = [
  "x",
  "instagram",
  "youtube",
  "facebook",
  "reddit",
  "telegram",
  "tiktok",
  "snapchat",
];

export const PLATFORM_LABELS: Record<PlatformId, string> = {
  x: "X (Twitter)",
  twitter: "X (Twitter)",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  reddit: "Reddit",
  telegram: "Telegram",
  tiktok: "TikTok",
  snapchat: "Snapchat",
};
