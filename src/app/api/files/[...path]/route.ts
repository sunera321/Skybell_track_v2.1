import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { readUploadedFile, mimeTypeFor, type UploadKind } from "@/lib/storage";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const VALID_KINDS: UploadKind[] = ["photos", "documents", "voice-notes"];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const segments = await params;
  const [siteId, kind, ...rest] = segments.path;
  const filename = path.basename(decodeURIComponent(rest.join("/")));

  if (!siteId || !kind || !filename || !VALID_KINDS.includes(kind as UploadKind)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Files are only served to users of the site's own branch
  const owned = await prisma.site.count({ where: { id: siteId, branchId: user.branchId } });
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const data = await readUploadedFile(siteId, kind as UploadKind, filename);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": mimeTypeFor(filename),
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    logger.warn({ err, siteId, kind, filename }, "uploaded file read failed");
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
