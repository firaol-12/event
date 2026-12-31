"use client";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Ban, ChevronLeft, ChevronRight, Search, Shield, ShieldOff, Undo2 } from "lucide-react";
import type { AdminUser, AdminUserPage, Role } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
const PAGE = 25;
const roleBadge: Record<Role, string> = {
  customer: "bg-fg/10 text-muted",
  organizer: "bg-sky/15 text-sky",
  admin: "bg-primary/15 text-primary",
};
/** Search accounts, suspend or restore them, and switch admin rights. */
export function AdminUsers() {
  const { user: me } = useSession();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminUserPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Wait for a pause in typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("q", query);
    if (role) params.set("role", role);
    api<AdminUserPage>(`/admin/users?${params}`, { cache: "no-store" })
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load users"));
  }, [page, query, role]);
  useEffect(() => {
    load();
  }, [load]);
  async function change(u: AdminUser, body: { suspended?: boolean; admin?: boolean }) {
    setBusy(u.id);
    setError(null);
    try {
      const updated = await api<AdminUser>(`/admin/users/${u.id}`, { method: "PATCH", json: body });
      setData((d) => d && { ...d, users: d.users.map((x) => (x.id === u.id ? updated : x)) });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not update the user");
    } finally {
      setBusy(null);
    }
  }
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  return (
    <section className="rounded-3xl bg-surface p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search users</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="h-11 w-full rounded-full bg-surface-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary" />
        </label>
        <select
          aria-label="Role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role | "");
            setPage(1);
          }}
          className="h-11 rounded-full border border-line bg-surface px-4 text-sm"
        >
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="organizer">Organizers</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      {error && <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
      {!data && !error && <div className="mt-4 h-64 animate-pulse rounded-2xl bg-surface-2" />}
      {data && (
        <>
          <p className="mt-4 text-xs text-muted">{data.total.toLocaleString("en-US")} accounts</p>
          <ul className="mt-2 divide-y divide-line">
            {data.users.map((u) => {
              const self = u.id === me?.id;
              return (
                <li key={u.id} className={cn("flex flex-wrap items-center gap-3 py-3", u.suspended && "opacity-70")}>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="flex items-center gap-1.5 truncate font-semibold">
                      {u.name}
                      {u.emailVerified && <BadgeCheck className="size-4 shrink-0 text-sky" aria-label="Email verified" />}
                      {self && <span className="text-xs font-normal text-muted">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {u.email} · joined {formatDate(u.createdAt)} · {u.bookings} booking{u.bookings === 1 ? "" : "s"}
                      {u.google ? " · Google" : ""}
                    </p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", roleBadge[u.role])}>{u.role}</span>
                  {u.suspended && <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">suspended</span>}
                  {!self && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" disabled={busy === u.id} onClick={() => change(u, { admin: u.role !== "admin" })}>
                        {u.role === "admin" ? <><ShieldOff className="size-4" /> Remove admin</> : <><Shield className="size-4" /> Make admin</>}
                      </Button>
                      <Button size="sm" variant={u.suspended ? "outline" : "accent"} disabled={busy === u.id} onClick={() => change(u, { suspended: !u.suspended })}>
                        {u.suspended ? <><Undo2 className="size-4" /> Restore</> : <><Ban className="size-4" /> Suspend</>}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
            {data.users.length === 0 && <li className="py-8 text-center text-sm text-muted">No accounts match.</li>}
          </ul>
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2 text-sm">
              <button className="grid size-9 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                <ChevronLeft className="size-4" />
              </button>
              <span className="tabular-nums text-muted">{page} / {pages}</span>
              <button className="grid size-9 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-40" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
