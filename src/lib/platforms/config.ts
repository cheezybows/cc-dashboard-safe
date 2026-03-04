/**
 * Platform OAuth / credentials configuration.
 * Set env vars per platform to enable connections.
 */

export type PlatformId =
  | "x" | "instagram" | "youtube" | "facebook" | "reddit"
  | "telegram" | "tiktok" | "snapchat";

export const OAUTH_PLATFORMS: PlatformId[] = [
  "x", "instagram", "youtube", "facebook", "reddit", "tiktok", "snapchat",
];

export const CREDENTIALS_PLATFORMS: PlatformId[] = [
  "telegram",
];

export const COMING_SOON_PLATFORMS: PlatformId[] = [];

export interface OAuthConfig {
  platformId: PlatformId;
  name: string;
  authorizeUrl: string;
  tokenUrl: string;
  clientIdEnv: string;
  clientSecretEnv: string;
  scopes: string[];
}

export function getOAuthConfig(platformId: PlatformId): OAuthConfig | null {
  const configs: Partial<Record<PlatformId, OAuthConfig>> = {
    x: {
      platformId: "x",
      name: "X (Twitter)",
      authorizeUrl: "https://twitter.com/i/oauth2/authorize",
      tokenUrl: "https://api.twitter.com/2/oauth2/token",
      clientIdEnv: "X_CLIENT_ID",
      clientSecretEnv: "X_CLIENT_SECRET",
      scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
    },
    instagram: {
      platformId: "instagram",
      name: "Instagram",
      authorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
      tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
      clientIdEnv: "META_APP_ID",
      clientSecretEnv: "META_APP_SECRET",
      scopes: ["instagram_basic", "instagram_content_publish", "pages_show_list"],
    },
    youtube: {
      platformId: "youtube",
      name: "YouTube",
      authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      clientIdEnv: "GOOGLE_CLIENT_ID",
      clientSecretEnv: "GOOGLE_CLIENT_SECRET",
      scopes: [
        "https://www.googleapis.com/auth/youtube.upload",
        "https://www.googleapis.com/auth/userinfo.profile",
        "https://www.googleapis.com/auth/userinfo.email",
      ],
    },
    facebook: {
      platformId: "facebook",
      name: "Facebook",
      authorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
      tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
      clientIdEnv: "META_APP_ID",
      clientSecretEnv: "META_APP_SECRET",
      scopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement", "publish_video"],
    },
    reddit: {
      platformId: "reddit",
      name: "Reddit",
      authorizeUrl: "https://www.reddit.com/api/v1/authorize",
      tokenUrl: "https://www.reddit.com/api/v1/access_token",
      clientIdEnv: "REDDIT_CLIENT_ID",
      clientSecretEnv: "REDDIT_CLIENT_SECRET",
      scopes: ["identity", "submit", "read"],
    },
    tiktok: {
      platformId: "tiktok",
      name: "TikTok",
      authorizeUrl: "https://www.tiktok.com/v2/auth/authorize",
      tokenUrl: "https://open.tiktokapis.com/v2/oauth/token",
      clientIdEnv: "TIKTOK_CLIENT_ID",
      clientSecretEnv: "TIKTOK_CLIENT_SECRET",
      scopes: ["video.upload", "video.publish"],
    },
    snapchat: {
      platformId: "snapchat",
      name: "Snapchat",
      authorizeUrl: "https://accounts.snapchat.com/login/oauth2/authorize",
      tokenUrl: "https://accounts.snapchat.com/login/oauth2/access_token",
      clientIdEnv: "SNAPCHAT_CLIENT_ID",
      clientSecretEnv: "SNAPCHAT_CLIENT_SECRET",
      scopes: ["snapchat-marketing-api"],
    },
  };
  return configs[platformId] ?? null;
}

export function isOAuthConfigured(platformId: PlatformId): boolean {
  const config = getOAuthConfig(platformId);
  if (!config) return false;
  const clientId = process.env[config.clientIdEnv];
  const clientSecret = process.env[config.clientSecretEnv];
  return Boolean(clientId && clientSecret);
}
