import { Suspense } from "react";
import type { Metadata } from "next";
import { getDict, isLocale, type Locale } from "@/i18n";
import { ResetForm } from "@/components/auth/reset-form";
export const metadata: Metadata = { title: "Reset password", robots: { index: false } };
export default async function ResetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params; const locale = (isLocale(raw) ? raw : "en") as Locale;
  return <div className="mx-auto max-w-md px-6 py-16"><Suspense><ResetForm locale={locale} t={getDict(locale)} /></Suspense></div>;
}
