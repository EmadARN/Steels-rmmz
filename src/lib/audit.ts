import "server-only";
import { db } from "@/db";
import { auditEvents } from "@/db/schema";

export async function audit(
  action: string,
  entity: string,
  entityId: string | number | null,
  meta?: unknown,
  actorId?: string | null,
) {
  try {
    await db.insert(auditEvents).values({
      actorId: actorId ?? null,
      action,
      entity,
      entityId: entityId == null ? null : String(entityId),
      meta: meta === undefined ? null : JSON.stringify(meta),
    });
  } catch (err) {
    console.error("[audit] failed to write audit event", { action, entity, err });
  }
}
