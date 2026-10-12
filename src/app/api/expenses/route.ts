import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { travelExpenseSchema } from "@/lib/validation";
import { saveExpenseReceipt } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const expenses = await prisma.travelExpense.findMany({
    where:
      user.role === "ADMIN"
        ? { branchId: user.branchId }
        : { branchId: user.branchId, userId: user.id },
    orderBy: { date: "desc" },
    include: { site: { select: { customerName: true } }, user: { select: { name: true } } },
  });

  return NextResponse.json({ expenses });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const parsed = travelExpenseSchema.safeParse({
    siteId: formData.get("siteId"),
    date: formData.get("date"),
    purpose: formData.get("purpose"),
    type: formData.get("type") || undefined,
    tripId: formData.get("tripId"),
    transportMode: formData.get("transportMode"),
    fromLocation: formData.get("fromLocation"),
    toLocation: formData.get("toLocation"),
    amount: formData.get("amount"),
    distanceKm: formData.get("distanceKm") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { siteId, date, purpose, amount, distanceKm, type, tripId, transportMode, fromLocation, toLocation } =
    parsed.data;

  if (siteId) {
    const site = await prisma.site.count({ where: { id: siteId, branchId: user.branchId } });
    if (!site) return NextResponse.json({ error: "Site not found" }, { status: 400 });
  }

  let expense = await prisma.travelExpense.create({
    data: {
      siteId: siteId || null,
      date: new Date(date),
      purpose,
      amount,
      distanceKm: distanceKm ?? null,
      type: type ?? null,
      tripId,
      transportMode,
      fromLocation,
      toLocation,
      userId: user.id,
      branchId: user.branchId,
    },
  });

  const receipt = formData.get("receipt");
  if (receipt instanceof File && receipt.size > 0) {
    const { filename, originalName } = await saveExpenseReceipt(expense.id, receipt);
    expense = await prisma.travelExpense.update({
      where: { id: expense.id },
      data: { receiptFilename: filename, receiptOriginalName: originalName },
    });
  }

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "expense.create",
    entityType: "TravelExpense",
    entityId: expense.id,
    metadata: {
      siteId: expense.siteId,
      detail: `${expense.purpose} — LKR ${expense.amount.toFixed(2)}`,
    },
  });

  return NextResponse.json({ expense }, { status: 201 });
}
