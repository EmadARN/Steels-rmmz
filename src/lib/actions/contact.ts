"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { db } from "@/db";
import { contactRequests } from "@/db/schema";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  message: z.string().trim().min(10).max(2000),
  locale: z.string().trim().max(10).default("en"),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot: bots fill this
});

export async function submitContactAction(formData: FormData) {
  const locale = String(formData.get("locale") ?? "en");
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/${locale}/contact?err=invalid`);
  const d = parsed.data!;
  if (d.website) redirect(`/${locale}/contact?ok=1`); // silently drop bot submission
  try {
    await db.insert(contactRequests).values({ name: d.name, email: d.email, message: d.message, locale, status: "new" });
    await audit("contact.created", "contact_request", null, { locale }, null);
  } catch (err) {
    console.error("[contact] insert failed", err);
    redirect(`/${locale}/contact?err=server`);
  }
  redirect(`/${locale}/contact?ok=1`);
}
