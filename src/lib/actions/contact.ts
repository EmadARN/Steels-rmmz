"use server";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { db } from "@/db";
import { contactRequests } from "@/db/schema";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  message: z.string().trim().min(10).max(2000),
  locale: z.string().trim().max(10).default("en"),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot: bots fill this
});

export type ContactState = { result?: "sent" | "invalid" | "failed"; values?: Record<string, string> };
export async function submitContactAction(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const values = Object.fromEntries(
    ["name", "email", "message"].map((key) => [key, String(formData.get(key) ?? "").slice(0, 2000)]),
  );
  const requestedLocale = String(formData.get("locale") ?? "");
  const locale = isLocale(requestedLocale) ? requestedLocale : DEFAULT_LOCALE;
  const parsed = schema.safeParse({ ...Object.fromEntries(formData), locale });
  if (!parsed.success) return { result: "invalid", values };
  const d = parsed.data!;
  try {
    await db
      .insert(contactRequests)
      .values({ name: d.name, email: d.email, message: d.message, locale, status: "new" });
    await audit("contact.created", "contact_request", null, { locale }, null);
  } catch (err) {
    console.error("[contact] insert failed", err instanceof Error ? err.name : "unknown");
    return { result: "failed", values };
  }
  return { result: "sent" };
}
