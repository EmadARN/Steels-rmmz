"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function PasswordForm({ t }: { t: Dict }) {
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const field = "h-11 w-full rounded-md border border-border bg-bg px-4 text-sm outline-none focus:border-brand";
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null); setOk(false);
        const f = new FormData(e.currentTarget);
        const res = await authClient.changePassword({ currentPassword: String(f.get("current") ?? ""), newPassword: String(f.get("new") ?? ""), revokeOtherSessions: true });
        if (res.error) { setError(t.auth.error); setBusy(false); return; }
        setOk(true); setBusy(false); e.currentTarget.reset();
      }}
      className="mt-4 max-w-md space-y-3 rounded-xl border border-border bg-surface p-5"
    >
      <h2 className="font-bold text-text">{t.auth.change_password}</h2>
      <input name="current" type="password" required autoComplete="current-password" placeholder={t.auth.current_password} aria-label={t.auth.current_password} className={field} dir="ltr" />
      <input name="new" type="password" required minLength={10} autoComplete="new-password" placeholder={t.auth.new_password} aria-label={t.auth.new_password} className={field} dir="ltr" />
      {error && <p role="alert" className="text-xs font-semibold text-error">{error}</p>}
      {ok && <p role="status" className="text-xs font-semibold text-success">{t.auth.password_changed}</p>}
      <button type="submit" disabled={busy} className="h-10 cursor-pointer rounded-md bg-brand px-5 text-sm font-bold text-brand-fg hover:bg-brand-hover disabled:opacity-60">{t.auth.set_password}</button>
    </form>
  );
}
