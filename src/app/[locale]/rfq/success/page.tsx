import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getDict, type Locale } from "@/i18n";
export default async function RfqSuccess({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ n?: string }> }) {
  const { locale: raw } = await params;
  const { n } = await searchParams;
  const locale = raw as Locale;
  const t = getDict(locale);
  return (
    <div className="mx-auto max-w-lg px-6 py-20 text-center">
      <CheckCircle2 size={56} strokeWidth={1.5} className="mx-auto text-success" aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-extrabold text-text">{t.cart.success_t}</h1>
      <p className="mt-2 text-muted">{t.cart.success_d}</p>
      {n && <p className="tnum mt-4 inline-block rounded-lg border border-brand/40 bg-brand-subtle px-5 py-2 text-lg font-extrabold tracking-widest text-brand" dir="ltr">{n}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <Link href={`/${locale}/catalog`} className="cursor-pointer rounded-md bg-brand px-5 py-2.5 font-bold text-brand-fg">{t.cat.title}</Link>
        <Link href={`/${locale}/account`} className="cursor-pointer rounded-md border border-border px-5 py-2.5 font-bold text-text">{t.nav.account}</Link>
      </div>
    </div>
  );
}
