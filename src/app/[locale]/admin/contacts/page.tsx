import { desc } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { requirePermission } from "@/lib/guard";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { contactRequests } from "@/db/schema";
import { markContactHandledAction } from "@/lib/actions/admin-taxonomy";

export const dynamic = "force-dynamic";

export default async function AdminContacts({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const gate = await requirePermission("contacts.view");
  if (!gate.ok) redirect(`/${locale}/admin`);
  const t = getDict(locale);
  const rows = await db.select().from(contactRequests).orderBy(desc(contactRequests.createdAt)).limit(100);
  return (
    <section aria-labelledby="ac">
      <h1 id="ac" className="text-xl font-extrabold text-text">
        {t.admin.contacts}
      </h1>
      {sp.ok && (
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
      <ul className="mt-4 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {rows.map((c) => (
          <li key={c.id} className="p-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-bold text-text">{c.name}</span>
              <span dir="ltr" className="text-xs text-muted">
                {c.email}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${c.status === "new" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}`}
              >
                {c.status === "new" ? t.admin.is_new : t.admin.handled}
              </span>
              <span className="tnum ms-auto text-[11px] text-muted">
                {c.createdAt.toISOString().slice(0, 10)}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-muted">{c.message}</p>
            {c.status === "new" && (
              <form action={markContactHandledAction} className="mt-2">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="id" value={c.id} />
                <button
                  type="submit"
                  className="cursor-pointer rounded-md border border-brand px-3 py-1.5 text-[11px] font-bold text-brand hover:bg-brand-subtle"
                >
                  {t.admin.mark_done}
                </button>
              </form>
            )}
          </li>
        ))}
        {rows.length === 0 && <li className="p-8 text-center text-muted">—</li>}
      </ul>
    </section>
  );
}
