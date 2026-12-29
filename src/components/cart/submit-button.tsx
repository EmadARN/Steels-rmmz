"use client";
import { useFormStatus } from "react-dom";
export function SubmitButton({
  label,
  pendingLabel,
  className = "w-full",
}: {
  label: string;
  pendingLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`store-button ${className}`}>
      {pending ? (pendingLabel ?? label) : label}
    </button>
  );
}
