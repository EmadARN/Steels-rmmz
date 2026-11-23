"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
export function SignOutButton({ label }: { label: string }) {
  const router = useRouter();
  return <button type="button" onClick={async () => { await authClient.signOut(); router.push("/"); router.refresh(); }}
    className="cursor-pointer rounded-md border border-border px-4 py-2 text-xs font-semibold text-muted hover:text-text">{label}</button>;
}
