"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createRfq, type RfqState } from "@/lib/actions/rfq";
import { SubmitButton } from "./submit-button";
import { buyer } from "@/i18n/buyer";
import { salesCopy } from "@/i18n/sales";
import { customCopy } from "@/i18n/custom";
import { unitLabel } from "@/i18n/content";
import type { Locale } from "@/i18n/config";
import { quantityStep, customKeys, customUnits } from "@/lib/quantity";
import type { Dict } from "@/i18n/en";

const contactFields = [
  { name: "name", type: "text", autoComplete: "name", dir: "auto", min: 2, max: 120, required: true },
  { name: "email", type: "email", autoComplete: "email", dir: "ltr", max: 200, required: true },
  { name: "phone", type: "tel", autoComplete: "tel", dir: "ltr", min: 5, max: 40, required: true },
  { name: "company", type: "text", autoComplete: "organization", dir: "auto", max: 160, required: false },
] as const;

export function RfqForm({
  custom = false,
  locale,
  requestKey,
  t,
  defaults,
}: {
  custom?: boolean;
  locale: Locale;
  requestKey: string;
  t: Dict["cart"];
  defaults: { material?: string; name?: string; email?: string };
}) {
  const [state, formAction, pending] = useActionState<RfqState, FormData>(createRfq, {});
  const [draft, setDraft] = useState<RfqState["values"]>({});
  const copy = customCopy[locale];
  const ui = buyer[locale];
  const [stage, setStage] = useState(0);
  const heading = useRef<HTMLDivElement>(null);
  const moveTo = (next: number) => {
    setStage(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  };
  const contactValue = (key: (typeof contactFields)[number]["name"] | "note") =>
    draft?.[key] ??
    state.values?.[key] ??
    (key === "name" || key === "email" ? defaults[key] : undefined) ??
    "";
  const draftKey = custom ? "custom:translation" : `rfq:${requestKey}`;
  const value = (field: (typeof customKeys)[number]) =>
    draft?.[field] ??
    state.values?.[field] ??
    (field === "unit" ? "kg" : field === "material" ? (defaults.material ?? "") : "");
  const step = quantityStep(value("unit"));
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (saved) {
        sessionStorage.removeItem(draftKey);
        const values = JSON.parse(saved);
        queueMicrotask(() => {
          setDraft(values);
          if (custom && [1, 2].includes(values.stage)) setStage(values.stage);
        });
      }
    } catch {
      /* Storage is optional. */
    }
    function saveForTranslation(event: MouseEvent) {
      if (!(event.target instanceof Element) || !event.target.closest("a[hreflang]")) return;
      const form = document.querySelector<HTMLFormElement>("form[aria-labelledby='rfq-heading']");
      if (!form) return;
      const fields = new FormData(form);
      const values = Object.fromEntries(
        ["name", "phone", "email", "company", "note", ...customKeys].map((key) => [key, fields.get(key)]),
      );
      try {
        sessionStorage.setItem(draftKey, JSON.stringify({ ...values, stage }));
      } catch {
        /* Private browsing */
      }
    }
    document.addEventListener("click", saveForTranslation, true);
    return () => document.removeEventListener("click", saveForTranslation, true);
  }, [draftKey, stage, custom]);
  const feedback = useRef<HTMLParagraphElement>(null);
  const err =
    state.error &&
    {
      empty_cart: t.empty,
      changed_cart: t.changed,
      invalid_input: t.validation,
      server_error: t.form_error,
    }[state.error];

  useEffect(() => {
    if (!state.error) return;
    if (custom && state.invalid?.length) {
      const specsInvalid = customKeys.some((key) => state.invalid?.includes(key));
      queueMicrotask(() => setStage(specsInvalid ? 0 : 1));
    }
    feedback.current?.focus();
  }, [state, custom]);

  return (
    <form
      action={formAction}
      className="store-panel quote-form p-4 sm:p-6"
      aria-labelledby="rfq-heading"
      noValidate={custom}
      onSubmit={(event) => {
        if (!custom || stage === 2) return;
        event.preventDefault();
        const fields = event.currentTarget.querySelectorAll<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >("[data-stage]:not([hidden]) :is(input, select, textarea)");
        for (const field of fields) if (!field.reportValidity()) return;
        moveTo(stage + 1);
      }}
    >
      <div id="rfq-heading" tabIndex={-1} ref={heading} aria-live="polite">
        {custom && (
          <ol className="quote-progress">
            {ui.steps.map((label, i) => (
              <li key={label} aria-current={stage === i ? "step" : undefined} data-done={stage > i}>
                <span>{stage > i ? "✓" : (i + 1).toLocaleString(locale)}</span>
                {label}
              </li>
            ))}
          </ol>
        )}
        <h2 className="store-subheading">
          {custom ? [copy.details, copy.contact, ui.review][stage] : t.form_title}
        </h2>
      </div>

      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="requestKey" value={requestKey} />
      {err && (
        <p ref={feedback} tabIndex={-1} role="alert" className="store-status store-status--error mt-4">
          {err}
        </p>
      )}
      {custom && (
        <>
          <input type="hidden" name="kind" value="custom" />
          <div data-stage="0" hidden={stage !== 0} className="my-5 grid gap-4 sm:grid-cols-2">
            {(["material", "grade", "dimensions"] as const).map((field) => (
              <label className={field === "dimensions" ? "sm:col-span-2" : ""} key={field}>
                <span className="store-label">{copy[field]}</span>
                <input
                  name={field}
                  dir="auto"
                  className="store-field"
                  required
                  minLength={field === "dimensions" ? 2 : 1}
                  maxLength={{ material: 100, grade: 80, dimensions: 200 }[field]}
                  value={value(field)}
                  aria-invalid={state.invalid?.includes(field) || undefined}
                  placeholder={
                    { material: copy.example, grade: "316L / ASTM A240", dimensions: copy.size }[field]
                  }
                  onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                />
              </label>
            ))}
            <label>
              <span className="store-label">{copy.quantity}</span>
              <input
                className="store-field"
                type="number"
                name="quantity"
                inputMode="decimal"
                dir="ltr"
                required
                min={step}
                step={step}
                max={1000000}
                value={value("quantity")}
                aria-invalid={state.invalid?.includes("quantity") || undefined}
                onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
              />
            </label>
            <label>
              <span className="store-label">{copy.unit}</span>
              <select
                name="unit"
                className="store-field"
                value={value("unit")}
                required
                onChange={(event) => setDraft({ ...draft, unit: event.target.value })}
              >
                {customUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unitLabel(unit, locale)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
      <div data-stage="1" hidden={custom && stage !== 1}>
        <p className="store-meta mt-2">{t.required}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {contactFields.map((field) => {
            const { name } = field;
            const invalid = state.invalid?.includes(name);
            return (
              <div key={name}>
                <label htmlFor={name} className="store-label">
                  {t[name]}
                </label>
                <input
                  id={name}
                  name={name}
                  type={field.type}
                  required={field.required}
                  pattern={name === "phone" ? "[+]?[0-9۰-۹٠-٩ \\(\\).\\-]+" : undefined}
                  minLength={"min" in field ? field.min : undefined}
                  maxLength={field.max}
                  value={contactValue(name)}
                  onChange={(event) => setDraft({ ...draft, [name]: event.currentTarget.value })}
                  autoComplete={field.autoComplete}
                  dir={field.dir}
                  aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? name + "-error" : undefined}
                  className="store-field aria-invalid:border-error"
                />
                {invalid && (
                  <p id={name + "-error"} className="mt-1 text-sm text-error">
                    {t.validation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-4">
          <label htmlFor="note" className="store-label">
            {t.note}
          </label>
          <textarea
            id="note"
            name="note"
            placeholder={
              locale === "fa"
                ? "استاندارد، محل تحویل و زمان موردنیاز"
                : locale === "zh-CN"
                  ? "标准、交货地点和要求的交期"
                  : "Standard, delivery destination and required date"
            }
            rows={3}
            maxLength={2000}
            dir="auto"
            value={contactValue("note")}
            onChange={(event) => setDraft({ ...draft, note: event.currentTarget.value })}
            aria-invalid={state.invalid?.includes("note") || undefined}
            aria-describedby={state.invalid?.includes("note") ? "note-error" : undefined}
            className="store-field aria-invalid:border-error"
          />
          {state.invalid?.includes("note") && (
            <p id="note-error" className="mt-1 text-sm text-error">
              {t.validation}
            </p>
          )}
        </div>
      </div>
      {custom && stage === 2 && (
        <>
          <p className="store-meta mt-2">{ui.guide}</p>
          <dl className="quote-review">
            {(["material", "grade", "dimensions", "quantity"] as const).map((key) => (
              <div key={key}>
                <dt>{copy[key]}</dt>
                <dd>
                  <bdi>{value(key)}</bdi> {key === "quantity" && unitLabel(value("unit"), locale)}
                </dd>
              </div>
            ))}
            {(["name", "email", "phone", "company", "note"] as const).map(
              (key) =>
                contactValue(key) && (
                  <div key={key}>
                    <dt>{t[key]}</dt>
                    <dd>
                      <bdi>{contactValue(key)}</bdi>
                    </dd>
                  </div>
                ),
            )}
          </dl>
          <button
            type="button"
            disabled={pending}
            className="store-link mt-3 min-h-10"
            onClick={() => moveTo(0)}
          >
            {ui.edit} {copy.details}
          </button>
        </>
      )}
      <p className="store-meta mt-4">{salesCopy[locale].guest}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {custom && stage > 0 && (
          <button
            type="button"
            disabled={pending}
            className="store-button store-button--secondary"
            onClick={() => moveTo(stage - 1)}
          >
            {ui.back}
          </button>
        )}
        {custom && stage !== 2 ? (
          <button type="submit" className="store-button flex-1">
            {ui.next}
          </button>
        ) : (
          <SubmitButton label={t.submit} pendingLabel={t.submitting} className="flex-1" />
        )}
      </div>
    </form>
  );
}
