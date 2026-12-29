"use client";
import { useActionState, useEffect, useRef } from "react";
import { submitContactAction, type ContactState } from "@/lib/actions/contact";
import { SubmitButton } from "@/components/cart/submit-button";
import type { Dict } from "@/i18n/en";

type Labels = Pick<Dict, "contact_sent" | "contact_err" | "contact_msg" | "send_msg"> & {
  cart: Pick<Dict["cart"], "name" | "email" | "submitting">;
  failure: string;
};

export function ContactForm({ locale, t, placeholder }: { locale: string; t: Labels; placeholder: string }) {
  const [state, action] = useActionState<ContactState, FormData>(submitContactAction, {});
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.result) feedback.current?.focus();
    const node = form.current;
    if (!node) return;
    const key = "contact:translation";
    try {
      const saved = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (saved && !state.result) {
        const fields = JSON.parse(saved);
        for (const name of ["name", "email", "message"]) {
          const field = node.elements.namedItem(name);
          if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)
            field.value = fields[name] ?? "";
        }
      }
    } catch {
      /* Storage is optional. */
    }
    function save(event: MouseEvent) {
      if (!node || !(event.target instanceof Element) || !event.target.closest("a[hreflang]")) return;
      const data = new FormData(node);
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({ name: data.get("name"), email: data.get("email"), message: data.get("message") }),
        );
      } catch {
        /* Storage is optional. */
      }
    }
    document.addEventListener("click", save, true);
    return () => document.removeEventListener("click", save, true);
  }, [state]);
  return (
    <>
      {state.result === "sent" && (
        <p ref={feedback} tabIndex={-1} role="status" className="store-status store-status--success mt-5">
          {t.contact_sent}
        </p>
      )}
      {state.result && state.result !== "sent" && (
        <p ref={feedback} tabIndex={-1} role="alert" className="store-status store-status--error mt-5">
          {state.result === "invalid" ? t.contact_err : t.failure}
        </p>
      )}
      <form action={action} ref={form} className="editorial-contact-fields mt-7 grid gap-5 sm:grid-cols-2">
        <input type="hidden" name="locale" value={locale} />
        <input
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <div>
          <label className="store-label" htmlFor="contact-name">
            {t.cart.name}
          </label>
          <input
            id="contact-name"
            name="name"
            defaultValue={state.values?.name}
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            dir="auto"
            className="store-field"
          />
        </div>
        <div>
          <label className="store-label" htmlFor="contact-email">
            {t.cart.email}
          </label>
          <input
            id="contact-email"
            name="email"
            defaultValue={state.values?.email}
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            dir="ltr"
            className="store-field"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="store-label" htmlFor="contact-message">
            {t.contact_msg}
          </label>
          <textarea
            id="contact-message"
            name="message"
            defaultValue={state.values?.message}
            required
            minLength={10}
            maxLength={2000}
            rows={5}
            dir="auto"
            placeholder={placeholder}
            className="store-field"
          />
        </div>
        <div className="sm:col-span-2">
          <SubmitButton
            label={t.send_msg}
            pendingLabel={t.cart.submitting}
            className="editorial-contact-submit w-full sm:w-auto"
          />
        </div>
      </form>
    </>
  );
}
