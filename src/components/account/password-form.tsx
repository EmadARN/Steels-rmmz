"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function PasswordForm({ t }: { t: Dict["auth"] }) {
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        setOk(false);
        const form = e.currentTarget;
        const f = new FormData(form);
        try {
          const res = await authClient.changePassword({
            currentPassword: String(f.get("current") ?? ""),
            newPassword: String(f.get("new") ?? ""),
            revokeOtherSessions: true,
          });
          if (res.error) setError(t.error);
          else {
            setOk(true);
            form.reset();
          }
        } catch {
          setError(t.error);
        } finally {
          setBusy(false);
        }
      }}
      className="store-panel space-y-4 p-5"
    >
      <h2 className="store-subheading">{t.change_password}</h2>
      <div>
        <label className="store-label" htmlFor="current-password">
          {t.current_password}
        </label>
        <input
          id="current-password"
          name="current"
          type="password"
          required
          autoComplete="current-password"
          className="store-field"
          dir="ltr"
        />
      </div>
      <div>
        <label className="store-label" htmlFor="new-password">
          {t.new_password}
        </label>
        <input
          id="new-password"
          name="new"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          className="store-field"
          dir="ltr"
        />
      </div>
      {error && (
        <p role="alert" className="store-status store-status--error">
          {error}
        </p>
      )}
      {ok && (
        <p role="status" className="store-status store-status--success">
          {t.password_changed}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className="store-button">
        {t.set_password}
      </button>
    </form>
  );
}
