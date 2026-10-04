import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { logAudit } from "@/lib/audit";
import { deleteUploadedFile } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { photoId } = await params;
  const photo = await prisma.photo.findUnique({ where: { id: photoId } });
  if (!photo) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.photo.delete({ where: { id: photoId } });
  await deleteUploadedFile(photo.siteId, "photos", photo.filename);

  await logAudit({
    userId: session.user.id,
    action: "photo.delete",
    entityType: "Site",
    entityId: photo.siteId,
    metadata: { siteId: photo.siteId, detail: photo.originalName },
  });

  return NextResponse.json({ ok: true });
}
