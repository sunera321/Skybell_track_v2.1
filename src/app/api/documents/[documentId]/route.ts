import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { deleteUploadedFile } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { documentId } = await params;
  const document = await prisma.document.findFirst({
    where: { id: documentId, site: { branchId: user.branchId } },
  });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.document.delete({ where: { id: documentId } });
  await deleteUploadedFile(document.siteId, "documents", document.filename);

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "document.delete",
    entityType: "Site",
    entityId: document.siteId,
    metadata: { siteId: document.siteId, detail: document.originalName },
  });

  return NextResponse.json({ ok: true });
}
