"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { contactRequests, categories } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { audit } from "@/lib/audit";
import { localeOf, back } from "./shared";

export async function markContactHandledAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("contacts.view");
  if (!gate.ok) back(locale, "/contacts", "err=forbidden");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) back(locale, "/contacts", "err=invalid");
  await db.update(contactRequests).set({ status: "handled" }).where(eq(contactRequests.id, id));
  await audit("contact.handled", "contact_request", id, null, gate.ok ? gate.session.user.id : null);
  back(locale, "/contacts", "ok=handled");
}

const categorySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,80}$/),
  nameEn: z.string().trim().min(2).max(120),
  nameFa: z.string().trim().min(2).max(120),
  nameZh: z.string().trim().min(2).max(120),
});
export async function createCategoryAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("products.manage");
  if (!gate.ok) back(locale, "/categories", "err=forbidden");
  const d = categorySchema.safeParse(Object.fromEntries(formData));
  if (!d.success) back(locale, "/categories", "err=invalid");
  try {
    await db
      .insert(categories)
      .values({ slug: d.data!.slug, nameEn: d.data!.nameEn, nameFa: d.data!.nameFa, nameZh: d.data!.nameZh });
  } catch (err) {
    console.error("[category] insert failed", err);
    back(locale, "/categories", "err=exists");
  }
  await audit("category.create", "category", d.data!.slug, null, gate.ok ? gate.session.user.id : null);
  back(locale, "/categories", "ok=created");
}

export async function toggleCategoryAction(formData: FormData) {
  const locale = localeOf(formData);
  const gate = await requirePermission("products.manage");
  if (!gate.ok) back(locale, "/categories", "err=forbidden");
  const id = Number(formData.get("id"));
  const active = String(formData.get("active")) === "1";
  if (!Number.isInteger(id) || id <= 0) back(locale, "/categories", "err=invalid");
  await db.update(categories).set({ isActive: active }).where(eq(categories.id, id));
  await audit(
    active ? "category.enable" : "category.disable",
    "category",
    id,
    null,
    gate.ok ? gate.session.user.id : null,
  );
  back(locale, "/categories", "ok=saved");
}
