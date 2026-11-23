"use client";
import { useFormStatus } from "react-dom";
export function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending}
      className="h-11 w-full cursor-pointer rounded-md bg-brand px-6 font-bold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60">
      {pending ? (pendingLabel ?? label) : label}
    </button>
  );
}
