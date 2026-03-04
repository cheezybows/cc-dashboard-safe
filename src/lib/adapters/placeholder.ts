/**
 * Placeholder adapter for platforms not yet implemented.
 * Use as the pattern when adding real adapters (e.g. X, Instagram).
 */

import type { PlatformId } from "@/lib/types";
import type { PlatformAdapter, AdapterPublishInput, AdapterPublishResult } from "./types";

export function placeholderAdapter(platformId: PlatformId): PlatformAdapter {
  return {
    platformId,
    supportsPaidContent: false,
    supportsFreePreview: false,

    async publish(
      _userId: string,
      _input: AdapterPublishInput
    ): Promise<AdapterPublishResult> {
      return {
        success: false,
        error: `${platformId} adapter not yet implemented`,
      };
    },
  };
}
