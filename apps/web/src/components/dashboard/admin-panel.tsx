"use client";
import { motion } from "motion/react";
import { Building2, CalendarDays, Check, Ticket, Users, X } from "lucide-react";
import type { OrganizerStatus } from "@eventsphere/shared";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { events, organizers } from "@/lib/data";
import { actions, useDemoStore } from "@/lib/store";
import { cn } from "@/lib/cn";

const badge: Record<OrganizerStatus, string> = {
  approved: "bg-green-500/15 text-green-600 dark:text-green-400",
  pending: "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  rejected: "bg-accent/15 text-accent",
};

export function AdminPanel() {
  const overrides = useDemoStore((s) => s.organizerStatus);
  const list = organizers.map((o) => ({ ...o, status: overrides[o.id] ?? o.status }));
  const pending = list.filter((o) => o.status === "pending").length;

  const stats = [
    { label: "Users", value: "50,214", icon: Users },
    { label: "Organizers", value: String(list.filter((o) => o.status === "approved").length), icon: Building2 },
    { label: "Live events", value: String(events.filter((e) => e.status === "published").length), icon: CalendarDays },
    { label: "Tickets sold", value: events.reduce((s, e) => s + e.capacity - e.seatsLeft, 0).toLocaleString("en-US"), icon: Ticket },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-28 sm:px-6">
      <div>
        <p className="text-sm text-muted">Super admin</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Platform</h1>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-3xl bg-surface p-5 shadow-sm">
            <s.icon className="size-5 text-primary" />
            <p className="mt-3 text-2xl font-extrabold">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h2 className="font-bold">Organizer applications {pending > 0 && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-white">{pending} pending</span>}</h2>
        <ul className="mt-4 divide-y divide-line">
          {list.map((o) => (
            <motion.li layout key={o.id} className="flex flex-wrap items-center gap-4 py-4">
              <Avatar src={o.avatarUrl} alt="" size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.name}</p>
                <p className="truncate text-xs text-muted">@{o.handle} · {o.city} · {o.bio}</p>
              </div>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", badge[o.status])}>{o.status}</span>
              <div className="flex gap-2">
                {o.status !== "approved" && (
                  <Button size="sm" onClick={() => actions.setOrganizerStatus(o.id, "approved")}><Check className="size-4" /> Approve</Button>
                )}
                {o.status !== "rejected" && (
                  <Button size="sm" variant="outline" onClick={() => actions.setOrganizerStatus(o.id, "rejected")}><X className="size-4" /> {o.status === "approved" ? "Suspend" : "Reject"}</Button>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      </section>
    </div>
  );
}
