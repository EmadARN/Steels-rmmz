// Integration test against industrial_shop_test (migrated copy of the schema).
// Run: DATABASE_URL=postgres://shop_dev:shop_dev_local_2026@127.0.0.1:5432/industrial_shop_test npm run test:integration
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";

const required = process.env.DATABASE_URL ?? "";
if (!required.includes("industrial_shop_test")) {
  throw new Error(
    "Integration tests must run against industrial_shop_test — set DATABASE_URL explicitly (see README).",
  );
}

const { db } = await import("@/db");
const { user, userSecurity, auditEvents } = await import("@/db/schema");
const { recordFailure, isLocked, resetFailures, MAX_FAILED_ATTEMPTS } = await import("@/lib/security");

const EMAIL = `test-lock-${Date.now()}@example.com`;
const ID = `test-lock-${Date.now()}`;

beforeAll(async () => {
  await db.insert(user).values({ id: ID, name: "Lock Test", email: EMAIL });
});

afterAll(async () => {
  await db.delete(auditEvents).where(eq(auditEvents.entityId, ID));
  await db.delete(userSecurity).where(eq(userSecurity.userId, ID));
  await db.delete(user).where(eq(user.id, ID));
});

describe("4-failed-login lockout", () => {
  it("locks the account after MAX_FAILED_ATTEMPTS failures and unlocks on reset", async () => {
    expect((await isLocked(EMAIL)).locked).toBe(false);
    for (let i = 0; i < MAX_FAILED_ATTEMPTS; i++) {
      await recordFailure(EMAIL);
    }
    expect((await isLocked(EMAIL)).locked).toBe(true);
    await resetFailures(EMAIL);
    expect((await isLocked(EMAIL)).locked).toBe(false);
  });
});
