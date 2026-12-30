"use client";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { CalendarCheck, Coins, Plus, ScanLine, Ticket } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { eventsByOrganizer, getEvent } from "@/lib/data";
import { useDemoStore } from "@/lib/store";
import { compactNumber, formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

// Demo sales per week for the chart
const weekly = [42, 58, 35, 77, 64, 92, 81, 110];

export function DashboardOverview() {
  const user = useDemoStore((s) => s.user);
  const bookings = useDemoStore((s) => s.bookings);
  const drafts = useDemoStore((s) => s.createdEvents);
  // In the API every query is filtered by organizer_id (plus row-level security)
  const mine = user?.organizerId ? eventsByOrganizer(user.organizerId) : [];
  const upcoming = mine.filter((e) => e.status === "published");
  const sold = mine.reduce((s, e) => s + (e.capacity - e.seatsLeft), 0);
  const revenue = mine.reduce((s, e) => s + (e.capacity - e.seatsLeft) * e.price, 0);
  const myBookings = bookings.filter((b) => mine.some((e) => e.id === b.eventId) && b.status === "confirmed");
  const checkedIn = myBookings.filter((b) => b.ticket?.checkedInAt).length;

  const stats = [
    { label: "Tickets sold", value: sold.toLocaleString("en-US"), icon: Ticket, tint: "bg-primary/10 text-primary" },
    { label: "Revenue", value: `${compactNumber(revenue)} ETB`, icon: Coins, tint: "bg-green-500/10 text-green-600 dark:text-green-400" },
    { label: "Upcoming events", value: String(upcoming.length), icon: CalendarCheck, tint: "bg-sky/10 text-sky" },
    { label: "Checked in today", value: String(checkedIn), icon: ScanLine, tint: "bg-accent/10 text-accent" },
  ];
  const maxW = Math.max(...weekly);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Welcome back, {user?.name.split(" ")[0]}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Overview</h1>
        </div>
        <LinkButton href="/dashboard/events/new"><Plus className="size-4" /> New event</LinkButton>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s, i) => (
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
          <div className="mt-6 flex h-44 items-end gap-3" role="img" aria-label="Bar chart of weekly ticket sales">
            {weekly.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full flex-1 items-end">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(w / maxW) * 100}%` }}
                  transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: "easeOut" }}
                  className={cn("w-full rounded-xl", i === weekly.length - 1 ? "bg-primary" : "bg-primary/25")}
                />
                </div>
                <span className="text-[10px] text-muted">W{i + 1}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-3xl bg-surface p-6 shadow-sm">
          <h2 className="font-bold">Recent bookings</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {myBookings.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{getEvent(b.eventId)?.title}</span>
                <span className="shrink-0 text-muted">{b.quantity} × · {b.ticket?.checkedInAt ? "checked in" : "confirmed"}</span>
              </li>
            ))}
            {myBookings.length === 0 && (
              <li className="text-muted">No bookings in this browser yet. Sign in as the demo customer, book an Addis Sound Collective event, then come back.</li>
            )}
          </ul>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl bg-surface shadow-sm">
        <h2 className="p-6 pb-2 font-bold">Your events</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr><th className="px-6 py-3 font-medium">Event</th><th className="font-medium">Date</th><th className="font-medium">Price</th><th className="font-medium">Sales</th><th className="pr-6 font-medium">Status</th></tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.id} className="border-t border-line">
                  <td className="px-6 py-3 font-medium">{d.title}</td>
                  <td>{formatDate(d.startsAt)}</td>
                  <td>{formatPrice(d.price, "ETB")}</td>
                  <td className="text-muted">0 / {d.capacity}</td>
                  <td className="pr-6"><span className="rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">{d.status}</span></td>
                </tr>
              ))}
              {mine.map((e) => {
                const pct = ((e.capacity - e.seatsLeft) / e.capacity) * 100;
                return (
                  <tr key={e.id} className="border-t border-line">
                    <td className="px-6 py-3">
                      <Link href={`/events/${e.id}`} className="flex items-center gap-3 font-medium hover:text-primary">
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-xl"><Image src={e.coverUrl} alt="" fill sizes="40px" className="object-cover" /></span>
                        {e.title}
                      </Link>
                    </td>
                    <td>{formatDate(e.startsAt)}</td>
                    <td>{formatPrice(e.price, e.currency)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                        <span className="text-xs text-muted">{Math.round(pct)}%</span>
                      </div>
                    </td>
                    <td className="pr-6">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", e.status === "published" ? "bg-green-500/15 text-green-600 dark:text-green-400" : "bg-fg/10 text-muted")}>
                        {e.status === "published" ? "live" : "ended"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
