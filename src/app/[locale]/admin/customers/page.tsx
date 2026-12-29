import { desc, ilike, or, sql, eq, inArray } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { requirePermission } from "@/lib/guard";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { user, rfqs, orders, userRoles, roles } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function AdminCustomers({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  const gate = await requirePermission("users.manage");
  if (!gate.ok) redirect(`/${locale}/admin`);
  const t = getDict(locale);
  const q = (sp.q ?? "").trim();
  const where = q ? or(ilike(user.email, `%${q}%`), ilike(user.name, `%${q}%`)) : undefined;
  const rows = await db.select().from(user).where(where).orderBy(desc(user.createdAt)).limit(100);
  const ids = rows.map((u) => u.id);
  const [rfqCounts, orderCounts, roleRows] = ids.length
    ? await Promise.all([
        db
          .select({ userId: rfqs.userId, n: sql<number>`count(*)::int` })
          .from(rfqs)
          .where(inArray(rfqs.userId, ids))
          .groupBy(rfqs.userId),
        db
          .select({ userId: orders.userId, n: sql<number>`count(*)::int` })
          .from(orders)
          .where(inArray(orders.userId, ids))
          .groupBy(orders.userId),
        db
          .select({ userId: userRoles.userId, key: roles.key })
          .from(userRoles)
          .innerJoin(roles, eq(roles.id, userRoles.roleId))
          .where(inArray(userRoles.userId, ids)),
      ])
    : [[], [], []];
  const rc = Object.fromEntries(rfqCounts.map((r) => [r.userId, Number(r.n)]));
  const oc = Object.fromEntries(orderCounts.map((r) => [r.userId, Number(r.n)]));
  return (
    <section aria-labelledby="acu">
      <h1 id="acu" className="text-xl font-extrabold text-text">
        {t.admin.customers}
      </h1>
      <form method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder={t.cat.search}
          aria-label={t.cat.search}
          className="h-10 w-full max-w-sm rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand"
        />
        <button
          type="submit"
          className="h-10 cursor-pointer rounded-md border border-border px-4 text-xs font-bold text-text hover:border-brand"
        >
          {t.cat.search}
        </button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-surface">
            <tr className="text-xs text-muted">
              <th className="p-3 text-start">{t.auth.name}</th>
              <th className="p-3 text-start">{t.auth.email}</th>
              <th className="p-3 text-start">{t.admin.roles_col}</th>
              <th className="p-3 text-end">RFQ</th>
              <th className="p-3 text-end">{t.admin.orders}</th>
              <th className="p-3 text-start">{t.admin.col_date}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-semibold text-text">{u.name}</td>
                <td className="p-3 text-muted" dir="ltr">
                  {u.email}
                </td>
                <td className="p-3 text-xs text-muted">
                  {roleRows
                    .filter((r) => r.userId === u.id)
                    .map((r) => r.key)
                    .join(", ") || "customer"}
                </td>
                <td className="tnum p-3 text-end">{rc[u.id] ?? 0}</td>
                <td className="tnum p-3 text-end">{oc[u.id] ?? 0}</td>
                <td className="tnum p-3 text-xs text-muted">{u.createdAt.toISOString().slice(0, 10)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted">
                  —
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
