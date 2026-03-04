/**
 * Shared types for the Content Creator Dashboard.
 * See CONTENT_DASHBOARD_SPEC.md for full data shapes.
 */

export type ContentRating = "sfw" | "nsfw";

export type PlatformId =
  | "x" | "twitter"
  | "instagram" | "youtube" | "facebook" | "reddit"
  | "telegram" | "tiktok" | "snapchat";

/** Mainstream platforms that prohibit adult content — only available when content is SFW. (X and Reddit allow adult content, so they are not gated.) */
export const MAINSTREAM_PLATFORMS: PlatformId[] = [
  "instagram",
  "youtube",
  "facebook",
  "tiktok",
  "snapchat",
];

export interface Collaborator {
  id: string;
  userId: string;
  displayName: string;
  usernames: Record<PlatformId, string>;
}

export interface MediaItem {
  file: File;
  freePreview: boolean;
}

export interface PublishPayload {
  media: MediaItem[];
  caption: string;
  hashtags: string[];
  contentRating: ContentRating;
  /** Post-level fallback when no per-media flags; use freePreviewPerMedia when present. */
  freePreview?: boolean;
  priceCents?: number;
  pricePerPlatform?: Record<PlatformId, number>;
  platforms: PlatformId[];
  taggedCollaboratorIds: string[];
}

export interface PublishResult {
  platformId: PlatformId;
  success: boolean;
  error?: string;
}
