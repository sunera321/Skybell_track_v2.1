import type { NextAuthConfig } from "next-auth";

// Database-free part of the auth setup. src/proxy.ts uses this directly so the
// proxy never loads Prisma — hosts like Netlify run the proxy as middleware,
// where native database engines and the filesystem aren't available.
// src/auth.ts adds the credentials provider and audit events on top.
export const authConfig = {
  trustHost: true,
  logger: {
    error(error) {
      // A session cookie that can't be decrypted (e.g. signed with an old
      // AUTH_SECRET) is treated as logged out — warn instead of erroring.
      if ((error as { type?: string }).type === "JWTSessionError") {
        console.warn("[auth] Ignoring unreadable session cookie; user treated as logged out");
        return;
      }
      console.error(error);
    },
  },
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.mustResetPassword = user.mustResetPassword;
        token.branchId = user.branchId;
        token.branchName = user.branchName;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "STAFF";
        session.user.mustResetPassword = token.mustResetPassword as boolean;
        // Missing on tokens issued before branches existed; those sessions
        // are sent back to the login page (see src/proxy.ts).
        session.user.branchId = token.branchId as string;
        session.user.branchName = token.branchName as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
