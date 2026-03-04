/**
 * Platform adapter interface.
 * Each platform implements this interface — API-based or agent-based.
 */

import type { PlatformId } from "@/lib/types";

export interface MediaItemInput {
  buffer: Buffer;
  mimeType: string;
  freePreview: boolean;
}

export interface AdapterPublishInput {
  /** Media items with per-item free preview flag (for mixed posts). */
  mediaItems: MediaItemInput[];
  caption: string;
  hashtags: string[];
  /** Post-level fallback; ignored when mediaItems have per-item flags. */
  freePreview?: boolean;
  priceCents?: number;
  taggedUsernames: Partial<Record<PlatformId, string>>;
}

export interface AdapterPublishResult {
  success: boolean;
  error?: string;
  externalId?: string;
}

export interface PlatformAdapter {
  readonly platformId: PlatformId;
  readonly supportsPaidContent: boolean;
  readonly supportsFreePreview: boolean;

  /** Publishes content to the platform. Uses stored auth for the user. */
  publish(
    userId: string,
    input: AdapterPublishInput
  ): Promise<AdapterPublishResult>;
}
