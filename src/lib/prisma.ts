import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Prisma runs its JS engine over the "pg" driver (no native binary to locate
 * on Vercel). The Prisma-only URL options `pgbouncer` and `connection_limit`
 * aren't understood by "pg", so they're stripped here; `connection_limit`
 * becomes the pool size (keep it at 1 on serverless with Supabase's pooler).
 */
function createClient() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  const limit = Number(url.searchParams.get("connection_limit")) || undefined;
  url.searchParams.delete("pgbouncer");
  url.searchParams.delete("connection_limit");

  const adapter = new PrismaPg({ connectionString: url.toString(), max: limit });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
