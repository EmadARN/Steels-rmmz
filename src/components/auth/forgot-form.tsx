"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function ForgotForm({ locale, t }: { locale: string; t: Dict["auth"] }) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        try {
          await authClient.requestPasswordReset({ email, redirectTo: `/${locale}/reset-password` });
        } catch {
          /* response stays generic */
        }
        setSent(true);
        setBusy(false);
      }}
      className="store-panel store-auth space-y-4"
    >
      <h1 className="store-heading">{t.forgot_title}</h1>
      {sent ? (
        <p role="status" className="store-status store-status--success">
          {t.link_sent}
        </p>
      ) : (
        <>
          <p className="store-meta">{t.forgot_sub}</p>
          <div>
            <label htmlFor="email" className="store-label">
              {t.email}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              className="store-field"
            />
          </div>
          <button type="submit" disabled={busy} aria-busy={busy} className="store-button w-full">
            {t.send_link}
          </button>
        </>
      )}
    </form>
  );
}
