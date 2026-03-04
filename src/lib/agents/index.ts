/**
 * AI agents layer — placeholder for future integration.
 *
 * This module is designed to support:
 * - Auto-captioning
 * - Hashtag suggestions
 * - Content moderation
 *
 * API routes call this layer. Add background jobs (e.g. Inngest, Trigger.dev)
 * for longer-running agent tasks so the upload API stays fast.
 */

export async function suggestCaption(_mediaDescription?: string): Promise<string> {
  // TODO: Integrate LLM for caption suggestions
  return "";
}

export async function suggestHashtags(_caption: string, _limit?: number): Promise<string[]> {
  // TODO: Integrate LLM or keyword extraction for hashtag suggestions
  return [];
}

export async function moderateContent(_mediaBuffer: Buffer, _mimeType: string): Promise<{
  safe: boolean;
  confidence?: number;
}> {
  // TODO: Integrate content moderation service
  return { safe: true };
}
