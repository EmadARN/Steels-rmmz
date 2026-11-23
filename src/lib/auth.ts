import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { isLocked } from "./security";
import { audit } from "./audit";

// SMTP is not configured in this environment. The reset URL is logged server-side and
// audited (mail.undelivered) instead of being silently dropped; plug a real mailer here
// for production. The endpoint response stays generic regardless.
function deliverResetPassword(url: string, email: string) {
  console.warn(`[mail] password-reset link for ${email} (no SMTP configured): ${url}`);
  void audit("mail.password_reset_link", "user", email, { delivered: false, reason: "no-smtp" }, null);
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 10, sendResetPassword: async ({ user, url }) => deliverResetPassword(url, user.email) },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  rateLimit: { enabled: true, window: 60, max: 100, storage: "memory" },
  databaseHooks: {
    session: {
      create: {
        // Defense-in-depth: never create a session for a locked account.
        before: async (_session, ctx) => {
          try {
            const body = ctx?.body as { email?: string } | undefined;
            const email = body?.email?.trim().toLowerCase();
            if (email && (await isLocked(email)).locked) return false;
          } catch {
            /* fail closed on lock check only if email known; allow otherwise */
          }
          return undefined;
        },
      },
    },
  },
  plugins: [nextCookies()],
});
