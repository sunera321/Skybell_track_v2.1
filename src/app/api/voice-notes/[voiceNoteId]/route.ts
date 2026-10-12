import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { deleteUploadedFile } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ voiceNoteId: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { voiceNoteId } = await params;
  const voiceNote = await prisma.voiceNote.findFirst({
    where: { id: voiceNoteId, site: { branchId: user.branchId } },
  });
  if (!voiceNote) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.voiceNote.delete({ where: { id: voiceNoteId } });
  await deleteUploadedFile(voiceNote.siteId, "voice-notes", voiceNote.filename);

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "voiceNote.delete",
    entityType: "Site",
    entityId: voiceNote.siteId,
    metadata: { siteId: voiceNote.siteId, detail: voiceNote.label ?? "Voice note" },
  });

  return NextResponse.json({ ok: true });
}
