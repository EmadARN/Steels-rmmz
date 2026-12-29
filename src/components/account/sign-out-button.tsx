"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { Locale } from "@/i18n/config";

export function SignOutButton({
  label,
  locale,
  errorLabel,
}: {
  label: string;
  locale: Locale;
  errorLabel: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) setError(true);
      else {
        router.push(`/${locale}`);
        router.refresh();
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        aria-busy={busy}
        onClick={signOut}
        className="store-button store-button--secondary"
      >
        {label}
      </button>
      {error && (
        <p role="alert" className="store-status store-status--error mt-2">
          {errorLabel}
        </p>
      )}
    </div>
  );
}
