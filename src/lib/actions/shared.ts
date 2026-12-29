// Shared helpers for server-action modules (not a "use server" file: sync helpers).
import { redirect } from "next/navigation";
import { isLocale, DEFAULT_LOCALE } from "@/i18n/config";
export function localeOf(fd: FormData) {
  const value = fd.get("locale");
  return typeof value === "string" && isLocale(value) ? value : DEFAULT_LOCALE;
}
export const back = (locale: string, path: string, params?: string) =>
  redirect(`/${locale}/admin${path}${params ? `?${params}` : ""}`);
