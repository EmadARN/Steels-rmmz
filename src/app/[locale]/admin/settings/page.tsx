import { requirePermission } from "@/lib/guard";
import { getDict, type Locale } from "@/i18n";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { updateSettingsAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";
const KEYS = [
  "company.name",
  "contact.email",
  "contact.phone",
  "contact.address",
  "bank.name",
  "bank.iban",
  "bank.holder",
  "bank.note",
] as const;

export default async function AdminSettings({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  if (!(await requirePermission("settings.manage")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const all = await db.select().from(settings);
  const map = Object.fromEntries(all.map((r) => [r.key, r.value]));
  const field =
    "h-10 w-full rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand";
  const labels: Record<string, string> = {
    "company.name": t.admin.company_name,
    "contact.email": t.auth.email,
    "contact.phone": locale === "fa" ? "تلفن" : locale === "zh-CN" ? "电话" : "Phone",
    "contact.address": locale === "fa" ? "نشانی" : locale === "zh-CN" ? "地址" : "Address",
    "bank.name": locale === "fa" ? "نام بانک" : locale === "zh-CN" ? "银行名称" : "Bank name",
    "bank.iban": locale === "fa" ? "شماره شبا" : "IBAN",
    "bank.holder": locale === "fa" ? "نام صاحب حساب" : locale === "zh-CN" ? "账户持有人" : "Account holder",
    "bank.note": t.admin.note,
  };
  return (
    <section aria-labelledby="as">
      <h1 id="as" className="text-xl font-extrabold text-text">
        {t.admin.settings}
      </h1>
      {sp.ok === "saved" && (
        <p role="status" className="mt-3 text-xs font-bold text-success">
          {t.admin.saved}
        </p>
      )}
      {sp.err && (
        <p role="alert" className="mt-3 text-xs font-bold text-error">
          {sp.err === "forbidden"
            ? t.admin.forbidden
            : sp.err === "invalid"
              ? t.cart.validation
              : t.storefront.actionFailed}
        </p>
      )}
      <form
        action={updateSettingsAction}
        className="mt-4 grid max-w-2xl gap-4 rounded-xl border border-border bg-surface p-6 sm:grid-cols-2"
      >
        <input type="hidden" name="locale" value={locale} />
        {KEYS.map((key) => (
          <div key={key} className={key === "contact.address" || key === "bank.note" ? "sm:col-span-2" : ""}>
            <label htmlFor={key} className="mb-1 block text-[11px] font-semibold text-muted">
              {labels[key]}
            </label>
            <input
              id={key}
              name={key}
              defaultValue={map[key] ?? ""}
              dir={key.includes("iban") || key.includes("email") || key.includes("phone") ? "ltr" : undefined}
              maxLength={2000}
              className={field}
            />
          </div>
        ))}
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="h-11 cursor-pointer rounded-md bg-brand px-8 font-bold text-brand-fg hover:bg-brand-hover"
          >
            {t.admin.save}
          </button>
        </div>
      </form>
    </section>
  );
}
