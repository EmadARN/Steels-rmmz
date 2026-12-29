import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user, userSecurity, auditEvents } from "@/db/schema";

const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;
export const MAX_FAILED_ATTEMPTS = 4;

export async function isLocked(email: string) {
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!u) return { locked: false as const };
  const [sec] = await db.select().from(userSecurity).where(eq(userSecurity.userId, u.id)).limit(1);
  if (sec?.lockedUntil && sec.lockedUntil.getTime() > Date.now()) {
    return { locked: true as const, until: sec.lockedUntil };
  }
  return { locked: false as const };
}

export async function recordFailure(email: string) {
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!u) return; // do not reveal existence
  const [sec] = await db.select().from(userSecurity).where(eq(userSecurity.userId, u.id)).limit(1);
  const now = new Date();
  const stale = !sec || now.getTime() - sec.updatedAt.getTime() > WINDOW_MS;
  const failed = (stale ? 0 : sec.failedAttempts) + 1;
  const lock = failed >= MAX_FAILED_ATTEMPTS;
  const values = {
    userId: u.id,
    failedAttempts: lock ? 0 : failed,
    lockedUntil: lock ? new Date(now.getTime() + LOCK_MS) : (sec?.lockedUntil ?? null),
    updatedAt: now,
  };
  await db
    .insert(userSecurity)
    .values(values)
    .onConflictDoUpdate({ target: userSecurity.userId, set: values });
  if (lock) {
    await db.insert(auditEvents).values({
      actorId: null,
      action: "auth.lockout",
      entity: "user",
      entityId: u.id,
      meta: JSON.stringify({ reason: "4 failed attempts / 15min" }),
    });
  }
}

export async function resetFailures(email: string) {
  const [u] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!u) return;
  await db
    .update(userSecurity)
    .set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
    .where(eq(userSecurity.userId, u.id));
}
