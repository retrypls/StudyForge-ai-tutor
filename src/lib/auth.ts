import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/lib/db";
import * as authSchema from "@/lib/db/auth-schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
  },
  baseURL: {
    allowedHosts: [
      "localhost:*",
      "127.0.0.1:*",
      "[::1]:*",
      "*.e2b.app",
      "*.e2b.dev",
      "*.ideavo.app",
      "*.ideavo.dev",
    ],
    fallback: process.env.BETTER_AUTH_URL,
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
