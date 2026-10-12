import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { readExpenseReceipt, mimeTypeFor } from "@/lib/storage";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ expenseId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { expenseId } = await params;
  const expense = await prisma.travelExpense.findFirst({
    where: { id: expenseId, branchId: user.branchId },
  });
  if (!expense?.receiptFilename) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && expense.userId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const data = await readExpenseReceipt(expenseId, expense.receiptFilename);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": mimeTypeFor(expense.receiptFilename),
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    logger.warn({ err, expenseId }, "receipt file read failed");
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
