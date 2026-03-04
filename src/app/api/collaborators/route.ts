/**
 * Collaborators API - GET (list), POST (create)
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerUserId } from "@/lib/session";

export async function GET() {
  try {
    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const rows = await prisma.collaborator.findMany({
      where: { userId },
      orderBy: { displayName: "asc" },
    });

    const collaborators = rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      displayName: r.displayName,
      usernames: r.usernames as Record<string, string>,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));

    return NextResponse.json(collaborators);
  } catch (err) {
    console.error("GET /api/collaborators error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch collaborators" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const { displayName, usernames } = body;

    if (!displayName || typeof displayName !== "string") {
      return NextResponse.json(
        { error: "displayName is required" },
        { status: 400 }
      );
    }

    const usernamesObj =
      usernames && typeof usernames === "object"
        ? (usernames as Record<string, string>)
        : {};

    const collaborator = await prisma.collaborator.create({
      data: {
        userId,
        displayName: displayName.trim(),
        usernames: usernamesObj,
      },
    });

    return NextResponse.json({
      id: collaborator.id,
      userId: collaborator.userId,
      displayName: collaborator.displayName,
      usernames: collaborator.usernames as Record<string, string>,
      createdAt: collaborator.createdAt.toISOString(),
      updatedAt: collaborator.updatedAt.toISOString(),
    });
  } catch (err) {
    console.error("POST /api/collaborators error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create collaborator" },
      { status: 500 }
    );
  }
}
