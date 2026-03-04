/**
 * OnlyFans — get account identifier by email after authentication.
 * GET /api/connected-accounts/onlyfans/get-account?email=...
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerUserId } from "@/lib/session";

export async function GET(req: NextRequest) {
  const userId = await getServerUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.ONLYFANS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OnlyFans API key not configured" },
      { status: 500 }
    );
  }

  const searchParams = req.nextUrl.searchParams;
  const email = searchParams.get("email");
  if (!email) {
    return NextResponse.json({ error: "Email parameter required" }, { status: 400 });
  }

  // List accounts and find the one matching the email
  const accountsRes = await fetch(`https://app.onlyfansapi.com/api/accounts?onlyfans_email=${encodeURIComponent(email)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!accountsRes.ok) {
    const err = await accountsRes.text();
    return NextResponse.json(
      { error: err || `Failed to fetch accounts: ${accountsRes.status}` },
      { status: accountsRes.status }
    );
  }

  const accountsData = (await accountsRes.json()) as { data?: Array<{ id?: string; onlyfans_email?: string }> };
  const accounts = accountsData?.data ?? [];
  const account = accounts.find((a) => a.onlyfans_email?.toLowerCase() === email.toLowerCase());

  if (!account?.id) {
    return NextResponse.json(
      { error: "Account not found. Authentication may not have completed yet." },
      { status: 404 }
    );
  }

  return NextResponse.json({ accountId: account.id });
}
