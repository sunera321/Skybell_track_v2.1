import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logger } from "@/lib/logger";
import { logAudit } from "@/lib/audit";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const user = await getUser();
  if (!user || user.role !== "ADMIN")
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const { userId } = await params;
  if (userId === user.id) {
    return NextResponse.json({ error: "You cannot remove your own account" }, { status: 400 });
  }

  const existing = await prisma.user.findFirst({ where: { id: userId, branchId: user.branchId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.user
    .delete({ where: { id: userId } })
    .catch((err) => logger.warn({ err, userId }, "user delete failed"));

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "user.delete",
    entityType: "User",
    entityId: userId,
    metadata: { email: existing.email },
  });

  return NextResponse.json({ ok: true });
}
