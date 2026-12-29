"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function ResetForm({ locale, t, token }: { locale: string; t: Dict["auth"]; token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!token)
    return (
      <>
        <p role="alert" className="store-status store-status--error">
          {t.invalid_token}
        </p>
        <Link href={`/${locale}/forgot-password`} className="store-button">
          {t.send_link}
        </Link>
      </>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        try {
          const res = await authClient.resetPassword({ newPassword: password, token });
          if (res.error) setError(t.invalid_token);
          else router.push(`/${locale}/login`);
        } catch {
          setError(t.error);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-4"
    >
      <p className="store-meta">{t.reset_sub}</p>
      <div>
        <label htmlFor="password" className="store-label">
          {t.new_password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          dir="ltr"
          className="store-field"
        />
      </div>
      {error && (
        <p role="alert" className="store-status store-status--error">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className="store-button w-full">
        {t.set_password}
      </button>
    </form>
  );
}
