import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { deleteExpenseUploads } from "@/lib/storage";
import { logger } from "@/lib/logger";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { expenseId } = await params;
  const expense = await prisma.travelExpense.findFirst({
    where: { id: expenseId, branchId: user.branchId },
  });
  if (!expense) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && expense.userId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.travelExpense
    .delete({ where: { id: expenseId } })
    .catch((err) => logger.warn({ err, expenseId }, "expense delete failed"));
  await deleteExpenseUploads(expenseId);

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "expense.delete",
    entityType: "TravelExpense",
    entityId: expenseId,
    metadata: {
      siteId: expense.siteId,
      detail: `${expense.purpose} — LKR ${expense.amount.toFixed(2)}`,
    },
  });

  return NextResponse.json({ ok: true });
}
