import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { saveUploadedFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: siteId } = await params;
  const site = await prisma.site.findFirst({ where: { id: siteId, branchId: user.branchId } });
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const formData = await request.formData();
  const file = formData.get("file");
  const label = formData.get("label");
  const durationRaw = formData.get("durationSeconds");

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const { filename } = await saveUploadedFile(siteId, "voice-notes", file);
  const durationSeconds =
    typeof durationRaw === "string" && durationRaw ? Math.round(Number(durationRaw)) : null;

  const voiceNote = await prisma.voiceNote.create({
    data: {
      siteId,
      filename,
      durationSeconds,
      label: typeof label === "string" && label ? label : null,
      recordedById: user.id,
    },
  });

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "voiceNote.upload",
    entityType: "Site",
    entityId: siteId,
    metadata: { siteId, detail: voiceNote.label ?? "Voice note" },
  });

  return NextResponse.json({ voiceNote }, { status: 201 });
}
