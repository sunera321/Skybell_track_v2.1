import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { bomItemSchema } from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ bomItemId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bomItemId } = await params;
  const existing = await prisma.bomItem.findFirst({
    where: { id: bomItemId, site: { branchId: user.branchId } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const parsed = bomItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const bomItem = await prisma.bomItem.update({
    where: { id: bomItemId },
    data: parsed.data,
  });

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "bom.update",
    entityType: "Site",
    entityId: bomItem.siteId,
    metadata: {
      siteId: bomItem.siteId,
      detail:
        existing.quantity !== bomItem.quantity
          ? `${bomItem.item}: ${existing.quantity} → ${bomItem.quantity}`
          : bomItem.item,
    },
  });

  return NextResponse.json({ bomItem });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ bomItemId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bomItemId } = await params;
  const owned = await prisma.bomItem.count({
    where: { id: bomItemId, site: { branchId: user.branchId } },
  });
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const deleted = await prisma.bomItem
    .delete({ where: { id: bomItemId } })
    .catch((err) => logger.warn({ err, bomItemId }, "bom item delete failed"));

  if (deleted) {
    await logAudit({
      userId: user.id,
      branchId: user.branchId,
      action: "bom.delete",
      entityType: "Site",
      entityId: deleted.siteId,
      metadata: { siteId: deleted.siteId, detail: `${deleted.item} — ${deleted.quantity}` },
    });
  }

  return NextResponse.json({ ok: true });
}
