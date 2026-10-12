import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { taskSchema } from "@/lib/validation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: siteId } = await params;
  const site = await prisma.site.findFirst({ where: { id: siteId, branchId: user.branchId } });
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const task = await prisma.task.create({
    data: { siteId, ...parsed.data },
  });

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "task.create",
    entityType: "Site",
    entityId: siteId,
    metadata: { siteId, detail: task.description },
  });

  return NextResponse.json({ task }, { status: 201 });
}
