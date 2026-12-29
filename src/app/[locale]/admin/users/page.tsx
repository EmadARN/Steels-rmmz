import { requirePermission } from "@/lib/guard";
import { desc, inArray, sql } from "drizzle-orm";
import { getDict, type Locale } from "@/i18n";
import { db } from "@/db";
import { user, userRoles, roles, userSecurity } from "@/db/schema";
import { unlockUserAction } from "@/lib/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminUsers({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale: raw } = await params;
  const sp = await searchParams;
  const locale = raw as Locale;
  if (!(await requirePermission("users.manage")).ok)
    return <p role="alert">{getDict(locale).admin.forbidden}</p>;
  const t = getDict(locale);
  const users = await db.select().from(user).orderBy(desc(user.createdAt)).limit(100);
  const ids = users.map((u) => u.id);
  const [urRows, secRows, roleRows] = await Promise.all([
    ids.length ? db.select().from(userRoles).where(inArray(userRoles.userId, ids)) : Promise.resolve([]),
    ids.length
      ? db
          .select({
            userId: userSecurity.userId,
            lockedUntil: userSecurity.lockedUntil,
            locked: sql<boolean>`locked_until > now()`,
          })
          .from(userSecurity)
          .where(inArray(userSecurity.userId, ids))
      : Promise.resolve([]),
    db.select().from(roles),
  ]);
  return (
    <section aria-labelledby="au">
      <h1 id="au" className="text-xl font-extrabold text-text">
        {t.admin.users}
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
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface">
            <tr className="text-xs text-muted">
              <th className="p-3 text-start">{t.auth.name}</th>
              <th className="p-3 text-start">{t.auth.email}</th>
              <th className="p-3 text-start">{t.admin.roles_col}</th>
              <th className="p-3 text-start">{t.admin.lock_col}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => {
              const myRoles = urRows
                .filter((r) => r.userId === u.id)
                .map((r) => roleRows.find((rr) => rr.id === r.roleId)?.key)
                .filter(Boolean);
              const sec = secRows.find((s) => s.userId === u.id);
              const locked = !!sec?.locked;
              const initials = (u.name ?? u.email).trim().slice(0, 2).toUpperCase();
              return (
                <tr key={u.id}>
                  <td className="p-3">
                    <span className="flex items-center gap-3">
                      <span
                        className="grid h-9 w-9 place-items-center rounded-full bg-brand-subtle text-[11px] font-extrabold text-brand"
                        aria-hidden="true"
                      >
                        {initials}
                      </span>
                      <span className="font-semibold text-text">{u.name}</span>
                    </span>
                  </td>
                  <td className="p-3" dir="ltr">
                    {u.email}
                  </td>
                  <td className="p-3">
                    <span className="text-xs text-muted" dir="ltr">
                      {myRoles.join(", ") || "—"}
                    </span>
                  </td>
                  <td className="p-3">
                    {locked ? (
                      <form action={unlockUserAction} className="flex items-center gap-2">
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="userId" value={u.id} />
                        <span className="text-[11px] font-bold text-error">🔒</span>
                        <button
                          type="submit"
                          className="cursor-pointer rounded-md border border-success px-3 py-1.5 text-[11px] font-bold text-success"
                        >
                          {t.admin.unlock}
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-success">OK</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
