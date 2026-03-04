/**
 * Collaborators API - PATCH (update), DELETE
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerUserId } from "@/lib/session";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;

    const body = await request.json();
    const { displayName, usernames } = body;

    const existing = await prisma.collaborator.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Collaborator not found" }, { status: 404 });
    }

    const data: { displayName?: string; usernames?: object } = {};
    if (displayName !== undefined && typeof displayName === "string") {
      data.displayName = displayName.trim();
    }
    if (usernames !== undefined && typeof usernames === "object") {
      data.usernames = usernames as object;
    }

    const collaborator = await prisma.collaborator.update({
      where: { id },
      data,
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
    console.error("PATCH /api/collaborators/[id] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update collaborator" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getServerUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;

    const existing = await prisma.collaborator.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Collaborator not found" }, { status: 404 });
    }

    await prisma.collaborator.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/collaborators/[id] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete collaborator" },
      { status: 500 }
    );
  }
}
