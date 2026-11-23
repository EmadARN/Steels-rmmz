"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function AuthForm({ mode, locale, t }: { mode: "signin" | "signup"; locale: string; t: Dict }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")); const password = String(f.get("password"));
    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({ name: String(f.get("name")), email, password });
        if (res.error) { setError(t.auth.error); return; }
      } else {
        const res = await authClient.signIn.email({ email, password });
        const status = (res.error as { status?: number } | null)?.status;
        if (res.error) { setError(status === 423 ? t.auth.locked : t.auth.error); return; }
      }
      router.push(`/${locale}/account`);
      router.refresh();
    } catch {
      setError(t.auth.error);
    } finally {
      setBusy(false);
    }
  }
  const field = "h-11 w-full rounded-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand";
  return (
    <form onSubmit={onSubmit} className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <h1 className="text-2xl font-extrabold text-text">{mode === "signin" ? t.auth.signin : t.auth.signup}</h1>
      {mode === "signup" && (
        <div><label htmlFor="name" className="mb-1 block text-xs font-semibold text-muted">{t.auth.name}</label><input id="name" name="name" required autoComplete="name" className={field} /></div>
      )}
      <div><label htmlFor="email" className="mb-1 block text-xs font-semibold text-muted">{t.auth.email}</label><input id="email" name="email" type="email" required autoComplete="email" className={field} dir="ltr" /></div>
      <div><label htmlFor="password" className="mb-1 block text-xs font-semibold text-muted">{t.auth.password}</label><input id="password" name="password" type="password" required minLength={10} autoComplete={mode === "signin" ? "current-password" : "new-password"} className={field} dir="ltr" /></div>
      {error && <p role="alert" className="rounded-md border border-error/40 bg-error/10 px-3 py-2 text-xs font-semibold text-error">{error}</p>}
      <button type="submit" disabled={busy} className="h-11 w-full cursor-pointer rounded-md bg-brand font-bold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60">{mode === "signin" ? t.auth.do_signin : t.auth.do_signup}</button>
      <p className="text-center text-xs text-muted">
        {mode === "signin" ? (<><span>{t.auth.no_account} </span><Link className="cursor-pointer font-bold text-brand hover:underline" href={`/${locale}/register`}>{t.auth.signup}</Link></>) : (<><span>{t.auth.have_account} </span><Link className="cursor-pointer font-bold text-brand hover:underline" href={`/${locale}/login`}>{t.auth.signin}</Link></>)}
      </p>
    </form>
  );
}
