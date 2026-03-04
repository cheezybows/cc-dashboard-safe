# Content Creator Dashboard (Safe)

Prepare content once and post to multiple mainstream platforms (X, Instagram, YouTube, Facebook, Reddit, TikTok, Snapchat, etc.) from a single dashboard.

This version removes support for adult-content sites and focuses only on mainstream social media and messaging platforms.

## Tech stack

- **Frontend:** Next.js (App Router), MUI (Material UI), React 19
- **Backend:** Next.js API routes (Node.js)
- **Auth:** NextAuth.js (credentials, JWT)
- **Database:** Prisma + SQLite (dev) / PostgreSQL (prod-ready)
- **AI-ready:** `lib/agents` for future caption/hashtag suggestions

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up the database and env:
   ```bash
   cp .env.example .env
   npm run db:push
   ```

3. Seed the initial admin user:
   ```bash
   npm run db:seed
   ```
   Default admin: `joshbyrum@rocketmail.com` / `p@s5w0rd!`

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000` and sign in.

## Platform connections

Connect accounts at `/dashboard/connected`. OAuth platforms (X, Instagram, YouTube, Facebook, Reddit, TikTok, Snapchat) use sign-in; credential-based platforms (like Telegram bots) use API keys or auth tokens.

### OAuth setup

Add these env vars in `.env` (see `.env.example`). Create an app in each platform’s developer portal first:

| Platform | Env vars | Dev portal |
|----------|----------|------------|
| X (Twitter) | `X_CLIENT_ID`, `X_CLIENT_SECRET` | [developer.x.com](https://developer.x.com) |
| Meta (Instagram, Facebook) | `META_APP_ID`, `META_APP_SECRET` | [developers.facebook.com](https://developers.facebook.com) |
| Google (YouTube) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | [console.cloud.google.com](https://console.cloud.google.com) |
| Reddit | `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET` | [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps) |

Set `NEXTAUTH_URL` (e.g. `http://localhost:3000`) and add the callback URL in each app’s settings, e.g. `http://localhost:3000/api/auth/callback/x` for X.

### Credentials platforms (e.g. Telegram)

These platforms typically use API keys or bot tokens instead of OAuth. Enter your API key or bot token in the Connect modal.

## Auth & roles

- **Admin:** Can add users at `/dashboard/users`. Sets initial password.
- **User:** Can manage their own collaborators, connected accounts, and posts. Can change their own password at `/dashboard/settings`.

## Database

- **Local dev:** SQLite (`file:./dev.db`). Set `DATABASE_URL="file:./dev.db"` in `.env`.
- **Production (AWS, etc.):** PostgreSQL. Update `prisma/schema.prisma` datasource provider to `postgresql` and set `DATABASE_URL` to your Postgres connection string.
- **Commands:** `npm run db:push` (sync schema), `npm run db:migrate` (migrations), `npm run db:generate` (regenerate Prisma client), `npm run db:seed` (create initial admin).
