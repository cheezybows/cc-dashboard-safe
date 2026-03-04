import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getServerUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string })?.id ?? null;
}

export async function getServerUserRole(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return (session?.user as { role?: string })?.role ?? null;
}
