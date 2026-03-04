/**
 * Platform adapters registry.
 * Add new platforms by implementing PlatformAdapter and registering here.
 */

import type { PlatformAdapter } from "./types";
import { xAdapter } from "./x";
import { redditAdapter } from "./reddit";
import { facebookAdapter } from "./facebook";
import { instagramAdapter } from "./instagram";
import { youtubeAdapter } from "./youtube";
import { telegramAdapter } from "./telegram";

const adapters: Record<string, PlatformAdapter> = {
  x: xAdapter,
  twitter: xAdapter,
  instagram: instagramAdapter,
  facebook: facebookAdapter,
  reddit: redditAdapter,
  youtube: youtubeAdapter,
  telegram: telegramAdapter,
};

export function getAdapter(platformId: string): PlatformAdapter | null {
  return adapters[platformId] ?? null;
}

export function getAvailableAdapters(): PlatformAdapter[] {
  return Object.values(adapters);
}
