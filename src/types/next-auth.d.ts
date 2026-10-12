import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: "ADMIN" | "STAFF";
    mustResetPassword?: boolean;
    branchId?: string;
    branchName?: string;
  }

  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "STAFF";
      mustResetPassword: boolean;
      branchId: string;
      branchName: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "ADMIN" | "STAFF";
    mustResetPassword?: boolean;
    branchId?: string;
    branchName?: string;
  }
}
