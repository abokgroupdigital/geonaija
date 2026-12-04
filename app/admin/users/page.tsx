import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { setUserRoleAction } from "../actions";
import { Card, btnCls, inputCls } from "../_ui";
import { ROLES, ROLE_LABELS } from "@/lib/access";

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requireAdmin();
  const { q, role } = await searchParams;
  const roleFilter = (ROLES as readonly string[]).includes(role ?? "") ? (role as (typeof ROLES)[number]) : undefined;
  const term = q?.trim();
  const [users, counts] = await Promise.all([
    prisma.profile.findMany({
      where: { ...(roleFilter ? { role: roleFilter } : {}), ...(term ? { OR: [{ email: { contains: term, mode: "insensitive" } }, { fullName: { contains: term, mode: "insensitive" } }] } : {}) },
      orderBy: [{ role: "desc" }, { createdAt: "desc" }], take: 100,
    }),
    prisma.profile.groupBy({ by: ["role"], _count: true }),
  ]);
  const n = (r: string) => counts.find((c) => c.role === r)?._count ?? 0;
  return (
    <div className="space-y-5 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Users &amp; access</h1>
      <p className="text-muted">Only <b>Admins</b> can open this dashboard. Everyone else uses the public site. People appear here after they sign in once. You cannot remove your own admin access, and the last admin cannot be demoted. Every change is written to the audit log. Admins can also be bootstrapped with the <code>ADMIN_EMAILS</code> setting.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ROLES.map((r) => <div key={r} className="rounded-xl border border-border bg-white p-3"><p className="text-xs text-muted">{r[0] + r.slice(1).toLowerCase()}</p><p className="font-display text-xl font-bold text-ink">{n(r)}</p></div>)}
      </div>
      <form method="get" className="flex flex-wrap gap-2">
        <input name="q" defaultValue={term} placeholder="Search name or email" className={`${inputCls} max-w-xs`} />
        <select name="role" defaultValue={roleFilter ?? ""} className={`${inputCls} max-w-[10rem]`}><option value="">All roles</option>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
        <button className={btnCls}>Search</button>
      </form>
      <Card title={`${users.length} user${users.length === 1 ? "" : "s"}`}>
        {users.length === 0 ? <p className="text-muted">No one matches.</p> : (
          <ul className="divide-y divide-border">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0"><p className="truncate font-medium text-ink">{u.fullName || u.email}{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}</p><p className="truncate text-xs text-muted">{u.email} · joined {u.createdAt.toISOString().slice(0, 10)}</p></div>
                <form action={setUserRoleAction} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <select name="role" defaultValue={u.role} className={`${inputCls} w-auto`} aria-label={`Role for ${u.email}`}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select>
                  <button className="rounded-lg border border-border px-3 py-1 text-xs font-semibold text-ink hover:bg-border-soft">Change</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
