import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { siteSchema } from "@/lib/validation";
import { deleteSiteUploads } from "@/lib/storage";
import { logger } from "@/lib/logger";
import { logAudit } from "@/lib/audit";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const site = await prisma.site.findFirst({
    where: { id, branchId: user.branchId },
    include: {
      bomItems: { orderBy: { createdAt: "asc" } },
      photos: { orderBy: { uploadedAt: "desc" }, include: { uploadedBy: { select: { name: true } } } },
      documents: { orderBy: { uploadedAt: "desc" }, include: { uploadedBy: { select: { name: true } } } },
      voiceNotes: { orderBy: { recordedAt: "desc" }, include: { recordedBy: { select: { name: true } } } },
      travelExpenses: { orderBy: { date: "desc" } },
      tasks: { orderBy: [{ done: "asc" }, { createdAt: "asc" }] },
    },
  });

  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ site });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const result = siteSchema.partial().safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }
  // .partial() still applies .default() values, which would reset jobStatus and
  // quotationStatus on every partial save (e.g. the Order Info tab). Keep only
  // the fields the client actually sent.
  const parsed = {
    data: Object.fromEntries(
      Object.entries(result.data).filter(([key]) => key in body)
    ) as typeof result.data,
  };

  const existing = await prisma.site.findFirst({ where: { id, branchId: user.branchId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Address changed — the cached geocode is no longer trustworthy.
  const clearGeocode =
    parsed.data.address !== undefined && parsed.data.address !== existing.address;

  const site = await prisma.site.update({
    where: { id },
    data: {
      ...parsed.data,
      ...(clearGeocode ? { lat: null, lng: null, geocodedAt: null } : {}),
    },
  });

  const STATUS_FIELDS = new Set(["jobStatus", "quotationStatus"]);
  const changedFields = Object.entries(parsed.data)
    .filter(([key, value]) => {
      if (STATUS_FIELDS.has(key)) return false;
      const before = existing[key as keyof typeof existing];
      return (before ?? "") !== (value ?? "");
    })
    .map(([key]) => key);
  if (changedFields.length > 0) {
    await logAudit({
      userId: user.id,
      branchId: user.branchId,
      action: "site.update",
      entityType: "Site",
      entityId: id,
      metadata: { siteId: id, fields: changedFields },
    });
  }

  if (parsed.data.jobStatus !== undefined && parsed.data.jobStatus !== existing.jobStatus) {
    await logAudit({
      userId: user.id,
      branchId: user.branchId,
      action: "site.jobStatus.change",
      entityType: "Site",
      entityId: id,
      metadata: { from: existing.jobStatus, to: parsed.data.jobStatus },
    });
  }

  if (
    parsed.data.quotationStatus !== undefined &&
    parsed.data.quotationStatus !== existing.quotationStatus
  ) {
    await logAudit({
      userId: user.id,
      branchId: user.branchId,
      action: "site.quotationStatus.change",
      entityType: "Site",
      entityId: id,
      metadata: { from: existing.quotationStatus, to: parsed.data.quotationStatus },
    });
  }

  return NextResponse.json({ site });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "ADMIN")
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const { id } = await params;
  const existing = await prisma.site.findFirst({ where: { id, branchId: user.branchId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.site
    .delete({ where: { id } })
    .catch((err) => logger.warn({ err, siteId: id }, "site delete failed"));
  await deleteSiteUploads(id);

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "site.delete",
    entityType: "Site",
    entityId: id,
    metadata: { customerName: existing.customerName },
  });

  return NextResponse.json({ ok: true });
}
