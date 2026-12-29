"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import type { Dict } from "@/i18n/en";

export function AuthForm({
  admin = false,
  mode,
  locale,
  t,
}: {
  admin?: boolean;
  mode: "signin" | "signup";
  locale: string;
  t: Dict["auth"];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          name: String(f.get("name")),
          email,
          password,
        });
        if (res.error) {
          setError(t.error);
          return;
        }
      } else {
        const res = await authClient.signIn.email({ email, password });
        const status = (res.error as { status?: number } | null)?.status;
        if (res.error) {
          setError(status === 423 ? t.locked : t.error);
          return;
        }
      }
      router.push(admin ? `/${locale}/admin` : `/${locale}/account`);
      router.refresh();
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={onSubmit} className="store-panel store-auth max-w-md space-y-4">
      <h1 className="store-heading">{mode === "signin" ? t.signin : t.signup}</h1>
      {mode === "signup" && (
        <div>
          <label htmlFor="name" className="store-label">
            {t.name}
          </label>
          <input id="name" name="name" required autoComplete="name" dir="auto" className="store-field" />
        </div>
      )}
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
          className="store-field"
          dir="ltr"
        />
      </div>
      <div>
        <label htmlFor="password" className="store-label">
          {t.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          className="store-field"
          dir="ltr"
        />
      </div>
      {mode === "signin" && (
        <Link
          href={`/${locale}/forgot-password`}
          className="store-link inline-flex min-h-10 items-center text-sm"
        >
          {t.forgot_link}
        </Link>
      )}
      {error && (
        <p role="alert" className="store-status store-status--error">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} aria-busy={busy} className="store-button w-full">
        {mode === "signin" ? t.do_signin : t.do_signup}
      </button>
    </form>
  );
}
