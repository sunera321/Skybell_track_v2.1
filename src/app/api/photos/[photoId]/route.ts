import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { deleteUploadedFile } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { photoId } = await params;
  const photo = await prisma.photo.findFirst({
    where: { id: photoId, site: { branchId: user.branchId } },
  });
  if (!photo) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.photo.delete({ where: { id: photoId } });
  await deleteUploadedFile(photo.siteId, "photos", photo.filename);

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "photo.delete",
    entityType: "Site",
    entityId: photo.siteId,
    metadata: { siteId: photo.siteId, detail: photo.originalName },
  });

  return NextResponse.json({ ok: true });
}
