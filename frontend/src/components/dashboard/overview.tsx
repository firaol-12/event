"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { CalendarCheck, Clock, Coins, Pencil, Plus, ScanLine, Ticket, XCircle } from "lucide-react";
import type { OrganizerEventRow, OrganizerOverview } from "@eventsphere/shared";
import { Button, LinkButton } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { compactNumber, formatDate, formatDay, formatMonth, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

const statusBadge: Record<OrganizerEventRow["status"], { label: string; cls: string }> = {
  published: { label: "live", cls: "bg-green-500/15 text-green-600 dark:text-green-400" },
  draft: { label: "draft", cls: "bg-amber-400/20 text-amber-600 dark:text-amber-400" },
  completed: { label: "ended", cls: "bg-fg/10 text-muted" },
  cancelled: { label: "cancelled", cls: "bg-accent/15 text-accent" },
};

export function DashboardOverview() {
  const { user } = useSession();
  const [data, setData] = useState<OrganizerOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Every number here is computed by the API from this organizer's own bookings
  const load = useCallback(
    () =>
      api<OrganizerOverview>("/organizer/overview", { cache: "no-store" })
        .then(setData)
        .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load your dashboard")),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function publish(id: string) {
    setError(null);
    try {
      await api(`/organizer/events/${encodeURIComponent(id)}/publish`, { method: "POST" });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not publish the event");
    }
  }

  async function cancelEvent(id: string) {
    setError(null);
    setCancelling(true);
    try {
      const r = await api<{ cancelled: number; refunded: number }>(`/organizer/events/${encodeURIComponent(id)}/cancel`, { method: "POST" });
      setNotice(`Event cancelled. ${r.cancelled} booking${r.cancelled === 1 ? "" : "s"} cancelled, ${r.refunded} refunded, and ticket holders were emailed.`);
      setConfirmCancel(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not cancel the event");
    } finally {
      setCancelling(false);
    }
  }
  if (!data) {
    return error ? (
      <p className="rounded-3xl bg-accent/10 p-6 text-sm text-accent" role="alert">{error}</p>
    ) : (
      <div className="space-y-6" aria-busy="true">
        <div className="h-16 w-64 animate-pulse rounded-2xl bg-surface" />
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-surface" />)}
        </div>
        <div className="h-72 animate-pulse rounded-3xl bg-surface" />
      </div>
    );
  }

  const { stats, weekly, recentBookings, events, organizer } = data;
  const revenue = stats.revenue.length
    ? stats.revenue.map((r) => `${compactNumber(r.amount)} ${r.currency}`).join(" + ")
    : "0 ETB";
  const cards = [
    { label: "Tickets sold", value: stats.ticketsSold.toLocaleString("en-US"), icon: Ticket, tint: "bg-primary/10 text-primary" },
    { label: "Revenue", value: revenue, icon: Coins, tint: "bg-green-500/10 text-green-600 dark:text-green-400" },
    { label: "Upcoming events", value: String(stats.upcomingEvents), icon: CalendarCheck, tint: "bg-sky/10 text-sky" },
    { label: "Checked in today", value: String(stats.checkedInToday), icon: ScanLine, tint: "bg-accent/10 text-accent" },
  ];
  const maxW = Math.max(1, ...weekly.map((w) => w.tickets));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Welcome back, {user?.name.split(" ")[0]}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Overview</h1>
        </div>
        <LinkButton href="/dashboard/events/new"><Plus className="size-4" /> New event</LinkButton>
      </div>

      {organizer.status !== "approved" && (
        <p className="flex items-start gap-3 rounded-3xl bg-amber-400/15 p-5 text-sm text-amber-800 dark:text-amber-200">
          <Clock className="mt-0.5 size-5 shrink-0" />
          {organizer.status === "pending"
            ? "Your organizer account is waiting for approval. You can prepare drafts now and publish them once an admin approves you."
            : "Your organizer account is not approved, so your events are hidden from the public. Contact support for details."}
        </p>
      )}
      {error && <p className="rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
      {notice && <p className="rounded-2xl bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400" role="status">{notice}</p>}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="rounded-3xl bg-surface p-5 shadow-sm">
            <span className={cn("grid size-10 place-items-center rounded-xl", s.tint)}><s.icon className="size-5" /></span>
            <p className="mt-4 text-2xl font-extrabold">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl bg-surface p-6 shadow-sm">
          <h2 className="font-bold">Tickets sold per week</h2>
          <div className="mt-6 flex h-44 items-end gap-3" role="img" aria-label={`Bar chart of weekly ticket sales: ${weekly.map((w) => w.tickets).join(", ")}`}>
            {weekly.map((w, i) => (
              <div key={w.weekStart} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${w.tickets} tickets`}>
                <div className="flex w-full flex-1 items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(w.tickets / maxW) * 100}%` }}
                    transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: "easeOut" }}
                    className={cn("w-full rounded-xl", i === weekly.length - 1 ? "bg-primary" : "bg-primary/25")}
                  />
                </div>
                <span className="text-[10px] text-muted">{formatMonth(w.weekStart)} {formatDay(w.weekStart)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-surface p-6 shadow-sm">
          <h2 className="font-bold">Recent bookings</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {recentBookings.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{b.eventTitle}</span>
                <span className="shrink-0 text-muted">{b.quantity} × · {b.checkedIn ? "checked in" : "confirmed"}</span>
              </li>
            ))}
            {recentBookings.length === 0 && <li className="text-muted">No bookings yet.</li>}
          </ul>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl bg-surface shadow-sm">
        <h2 className="p-6 pb-2 font-bold">Your events</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="px-6 py-3 font-medium">Event</th><th className="font-medium">Date</th><th className="font-medium">Price</th><th className="font-medium">Sales</th><th className="font-medium">Status</th><th className="pr-6 text-right font-medium">Actions</th></tr>
            </thead>
            <tbody>
              {events.map((e) => {
                const pct = e.capacity ? (e.sold / e.capacity) * 100 : 0;
                const badge = statusBadge[e.status];
                const open = (e.status === "draft" || e.status === "published") && new Date(e.startsAt) > new Date();
                return (
                  <tr key={e.id} className="border-t border-line">
                    <td className="px-6 py-3">
                      <Link href={e.status === "draft" ? "#" : `/events/${e.id}`} className="flex items-center gap-3 font-medium hover:text-primary">
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-xl"><Image src={e.coverUrl} alt="" fill sizes="40px" className="object-cover" /></span>
                        {e.title}
                      </Link>
                    </td>
                    <td>{formatDate(e.startsAt)}</td>
                    <td>{formatPrice(e.price, e.currency)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                        <span className="text-xs text-muted">{e.sold} / {e.capacity}</span>
                      </div>
                    </td>
                    <td>
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", badge.cls)}>{badge.label}</span>
                      {e.status === "draft" && organizer.status === "approved" && (
                        <Button size="sm" variant="outline" className="ml-2" onClick={() => publish(e.id)}>Publish</Button>
                      )}
                    </td>
                    <td className="pr-6 text-right">
                      {open && confirmCancel === e.id ? (
                        <span className="inline-flex items-center gap-2 whitespace-nowrap">
                          <span className="text-xs text-muted">Cancel and refund {e.sold} sold?</span>
                          <Button size="sm" variant="accent" disabled={cancelling} onClick={() => cancelEvent(e.id)}>Yes</Button>
                          <Button size="sm" variant="outline" onClick={() => setConfirmCancel(null)}>No</Button>
                        </span>
                      ) : open ? (
                        <span className="inline-flex gap-1">
                          <Link href={`/dashboard/events/${encodeURIComponent(e.id)}/edit`} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg" aria-label={`Edit ${e.title}`} title="Edit">
                            <Pencil className="size-4" />
                          </Link>
                          <button onClick={() => setConfirmCancel(e.id)} className="grid size-9 place-items-center rounded-full text-muted hover:bg-accent/10 hover:text-accent" aria-label={`Cancel ${e.title}`} title="Cancel event">
                            <XCircle className="size-4" />
                          </button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {events.length === 0 && (
                <tr className="border-t border-line"><td colSpan={6} className="px-6 py-6 text-muted">No events yet. Create your first one.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
