import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";

// Creates a separate branch (e.g. "Havelock - Telecom") with its first admin.
// That admin signs in with a temporary password, then adds their own team
// from the Team page. Branches never see each other's data.
//
//   npm run branch:create -- "Havelock - Telecom" admin@havelock.lk "Havelock Admin"

async function main() {
  const [branchName, rawEmail, adminName] = process.argv.slice(2).map((a) => a?.trim());
  if (!branchName || !rawEmail) {
    console.error('Usage: npm run branch:create -- "<branch name>" <admin email> ["<admin name>"]');
    process.exit(1);
  }
  const email = rawEmail.toLowerCase();

  if (await prisma.user.findUnique({ where: { email } })) {
    console.error(`A user with the email ${email} already exists.`);
    process.exit(1);
  }

  const branch = await prisma.branch.upsert({
    where: { name: branchName },
    update: {},
    create: { name: branchName },
  });

  const password =
    process.env.ADMIN_PASSWORD ||
    randomBytes(9).toString("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  const user = await prisma.user.create({
    data: {
      name: adminName || `${branchName} Admin`,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "ADMIN",
      mustResetPassword: true,
      branchId: branch.id,
    },
  });

  console.log(`Branch:   ${branch.name}`);
  console.log(`Admin:    ${user.name}`);
  console.log(`email:    ${user.email}`);
  console.log(`password: ${password}  (temporary — must be changed at first login)`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
