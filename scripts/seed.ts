import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@skybell.lk").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || "changeme123";
  const name = process.env.ADMIN_NAME || "Admin";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin user already exists: ${email} (id ${existing.id})`);
    return;
  }

  // The original branch; the add_branches migration creates it with this id
  const branch = await prisma.branch.upsert({
    where: { name: "Skybell" },
    update: {},
    create: { id: "skybell", name: "Skybell" },
  });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "ADMIN",
      mustResetPassword: true,
      branchId: branch.id,
    },
  });

  console.log("Created admin user:");
  console.log(`  email:    ${user.email}`);
  console.log(`  password: ${password}  (temporary — change it after first login)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
