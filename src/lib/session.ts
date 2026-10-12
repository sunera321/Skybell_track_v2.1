import { redirect } from "next/navigation";
import { auth } from "@/auth";

export async function getSession() {
  return auth();
}

/**
 * The signed-in user, or null. Every data query must be filtered by
 * `user.branchId` so a branch never sees another branch's records. Sessions
 * without a branch (issued before branches existed) count as signed out.
 */
export async function getUser() {
  const session = await auth();
  if (!session?.user?.id || !session.user.branchId) return null;
  return session.user;
}

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
