"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function ResetForm({ locale, t }: { locale: string; t: Dict }) {
  const router = useRouter(); const sp = useSearchParams(); const token = sp.get("token") ?? "";
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const field = "h-11 w-full rounded-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand";
  if (!token) return <p role="alert" className="rounded-md border border-error/40 bg-error/10 px-3 py-2 text-sm font-semibold text-error">{t.auth.invalid_token}</p>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null);
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        const res = await authClient.resetPassword({ newPassword: password, token });
        if (res.error) { setError(t.auth.invalid_token); setBusy(false); return; }
        router.push(`/${locale}/login`);
      }}
      className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm"
    >
      <h1 className="text-2xl font-extrabold text-text">{t.auth.reset_title}</h1>
      <p className="text-sm text-muted">{t.auth.reset_sub}</p>
      <label htmlFor="password" className="mb-1 block text-xs font-semibold text-muted">{t.auth.new_password}</label>
      <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className={field} />
      {error && <p role="alert" className="text-xs font-semibold text-error">{error}</p>}
      <button type="submit" disabled={busy} className="h-11 w-full cursor-pointer rounded-md bg-brand font-bold text-brand-fg hover:bg-brand-hover disabled:opacity-60">{t.auth.set_password}</button>
      <p className="text-xs text-muted"><Link href={`/${locale}/login`} className="font-semibold text-brand hover:underline">{t.auth.have_account}</Link></p>
    </form>
  );
}
