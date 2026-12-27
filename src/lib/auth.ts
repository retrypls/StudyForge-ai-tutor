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
      "*.ideavo.ai",
      "*.ideavo.app",
      "*.ideavo.dev",
      "*.ideavo.com",
    ],
    // Never leave this undefined: Better Auth throws on unknown hosts during
    // server rendering, which surfaces as a 500/502 in the preview instead of
    // the page. Known preview hosts are matched explicitly above.
    fallback: process.env.BETTER_AUTH_URL ?? "http://localhost:4000",
  },
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
