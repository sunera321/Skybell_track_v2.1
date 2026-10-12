import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/session";
import { userSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

function generateTempPassword() {
  return randomBytes(9).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
}

export async function GET() {
  const user = await getUser();
  if (!user || user.role !== "ADMIN")
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const users = await prisma.user.findMany({
    where: { branchId: user.branchId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, createdAt: true, mustResetPassword: true },
  });

  return NextResponse.json({ users });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user || user.role !== "ADMIN")
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const body = await request.json();
  const parsed = userSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      role: parsed.data.role,
      passwordHash,
      mustResetPassword: true,
      // New team members join the admin's own branch
      branchId: user.branchId,
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true, mustResetPassword: true },
  });

  await logAudit({
    userId: user.id,
    branchId: user.branchId,
    action: "user.create",
    entityType: "User",
    entityId: created.id,
    metadata: { email: created.email, role: created.role },
  });

  return NextResponse.json({ user: created, tempPassword }, { status: 201 });
}
