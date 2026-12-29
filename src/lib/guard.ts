import { panelsEnabled } from "./panels";
import "server-only";
import { headers } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "@/db";
import { userRoles, rolePermissions, permissions, userSecurity } from "@/db/schema";

export async function getSession() {
  if (!panelsEnabled()) return null;
  return auth.api.getSession({ headers: await headers() });
}

export async function getPermissionKeys(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ key: permissions.key })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, userRoles.roleId))
    .innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
    .where(eq(userRoles.userId, userId));
  return new Set(rows.map((r) => r.key));
}

export async function requireUser() {
  const session = await getSession();
  if (!session) return null;
  return session;
}

export async function requirePermission(perm: string) {
  const session = await getSession();
  if (!session) return { ok: false as const, reason: "unauthenticated" as const };
  const keys = await getPermissionKeys(session.user.id);
  if (!keys.has(perm)) return { ok: false as const, reason: "forbidden" as const };
  return { ok: true as const, session };
}

export async function isUserLocked(userId: string) {
  const [sec] = await db.select().from(userSecurity).where(eq(userSecurity.userId, userId)).limit(1);
  return !!sec?.lockedUntil && sec.lockedUntil.getTime() > Date.now();
}

export { inArray };
