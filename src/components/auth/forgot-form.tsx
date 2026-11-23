"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function ForgotForm({ locale, t }: { locale: string; t: Dict }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const field = "h-11 w-full rounded-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand";
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        try { await authClient.requestPasswordReset({ email, redirectTo: `/${locale}/reset-password` }); } catch { /* response stays generic */ }
        setSent(true); setBusy(false);
      }}
      className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm"
    >
      <h1 className="text-2xl font-extrabold text-text">{t.auth.forgot_title}</h1>
      {sent ? (
        <p role="status" className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm font-semibold text-success">{t.auth.link_sent}</p>
      ) : (
        <>
          <p className="text-sm text-muted">{t.auth.forgot_sub}</p>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-muted">{t.auth.email}</label>
          <input id="email" name="email" type="email" required autoComplete="email" dir="ltr" className={field} />
          <button type="submit" disabled={busy} className="h-11 w-full cursor-pointer rounded-md bg-brand font-bold text-brand-fg hover:bg-brand-hover disabled:opacity-60">{t.auth.send_link}</button>
        </>
      )}
    </form>
  );
}
