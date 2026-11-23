import type { Metadata } from "next";
import { getDict, isLocale, type Locale } from "@/i18n";
import { ForgotForm } from "@/components/auth/forgot-form";
export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };
export default async function ForgotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params; const locale = (isLocale(raw) ? raw : "en") as Locale;
  return <div className="mx-auto max-w-md px-6 py-16"><ForgotForm locale={locale} t={getDict(locale)} /></div>;
}
