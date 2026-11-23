"use client";
import { useActionState } from "react";
import { createRfq, type RfqState } from "@/lib/actions/rfq";
import { SubmitButton } from "./submit-button";
import type { Dict } from "@/i18n/en";

export function RfqForm({ locale, t, defaults }: { locale: string; t: Dict; defaults: { name?: string; email?: string } }) {
  const [state, formAction] = useActionState<RfqState, FormData>(createRfq, {});
  const err = state.error ? (state.error === "empty_cart" ? t.cart.empty : t.cart.form_error) : null;
  const field = "h-10 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand";
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-border bg-surface p-5">
      <h2 className="font-bold text-text">{t.cart.form_title}</h2>
      <input type="hidden" name="locale" value={locale} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="name" className="mb-1 block text-[11px] font-semibold text-muted">{t.cart.name}</label><input id="name" name="name" required minLength={2} defaultValue={defaults.name} autoComplete="name" className={field} /></div>
        <div><label htmlFor="email" className="mb-1 block text-[11px] font-semibold text-muted">{t.cart.email}</label><input id="email" name="email" required type="email" defaultValue={defaults.email} autoComplete="email" className={field} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label htmlFor="phone" className="mb-1 block text-[11px] font-semibold text-muted">{t.cart.phone}</label><input id="phone" name="phone" required autoComplete="tel" className={`${field} tnum`} dir="ltr" /></div>
        <div><label htmlFor="company" className="mb-1 block text-[11px] font-semibold text-muted">{t.cart.company}</label><input id="company" name="company" autoComplete="organization" className={field} /></div>
      </div>
      <div><label htmlFor="note" className="mb-1 block text-[11px] font-semibold text-muted">{t.cart.note}</label><textarea id="note" name="note" rows={3} maxLength={2000} className="w-full rounded-md border border-border bg-bg p-3 text-sm outline-none focus:border-brand" /></div>
      {err && <p role="alert" className="text-xs font-semibold text-error">{err}</p>}
      <SubmitButton label={t.cart.submit} pendingLabel={t.cart.submitting} />
    </form>
  );
}
