// Shared helpers for server-action modules (not a "use server" file: sync helpers).
import { redirect } from "next/navigation";
export const localeOf = (fd: FormData) => String(fd.get("locale") ?? "en");
export const back = (locale: string, path: string, params?: string) => redirect(`/${locale}/admin${path}${params ? `?${params}` : ""}`);
