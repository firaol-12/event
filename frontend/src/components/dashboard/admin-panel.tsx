"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Building2, CalendarDays, Check, Ticket, Users, X } from "lucide-react";
import type { AdminOverview, Organizer, OrganizerStatus } from "@eventsphere/shared";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { AdminUsers } from "./admin-users";
import { AdminSupport } from "./admin-support";

const badge: Record<OrganizerStatus, string> = {
  approved: "bg-green-500/15 text-green-600 dark:text-green-400",
  pending: "bg-amber-400/20 text-amber-600 dark:text-amber-400",
  rejected: "bg-accent/15 text-accent",
};

export function AdminPanel() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"organizers" | "users" | "support">("organizers");
  useEffect(() => {
    api<AdminOverview>("/admin/overview", { cache: "no-store" })
      .then(setData)
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load the admin overview"));
  }, []);

  async function setStatus(o: Organizer, status: "approved" | "rejected") {
    setBusy(o.id);
    setError(null);
    try {
      const updated = await api<Organizer>(`/admin/organizers/${encodeURIComponent(o.id)}`, { method: "PATCH", json: { status } });
      setData((d) => d && { ...d, organizers: d.organizers.map((x) => (x.id === o.id ? updated : x)) });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not update the organizer");
    } finally {
      setBusy(null);
    }
  }

  const list = data?.organizers ?? [];
  const pending = list.filter((o) => o.status === "pending").length;
  const stats = [
    { label: "Users", value: data?.stats.users, icon: Users },
    { label: "Organizers", value: list.filter((o) => o.status === "approved").length, icon: Building2 },
    { label: "Live events", value: data?.stats.liveEvents, icon: CalendarDays },
    { label: "Tickets sold", value: data?.stats.ticketsSold, icon: Ticket },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-28 sm:px-6">
      <div>
        <p className="text-sm text-muted">Super admin</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Platform</h1>
      </div>
      {error && <p className="rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-3xl bg-surface p-5 shadow-sm">
            <s.icon className="size-5 text-primary" />
            <p className="mt-3 text-2xl font-extrabold">{data ? (s.value ?? 0).toLocaleString("en-US") : "–"}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-full bg-surface p-1 shadow-sm sm:w-fit" role="tablist" aria-label="Admin sections">
        {([
          ["organizers", "Organizers"],
          ["users", "Users"],
          ["support", "Support requests"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", tab === id ? "bg-primary text-primary-fg" : "text-muted hover:text-fg")}
          >
            {label}
            {id === "organizers" && pending > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-xs text-white">{pending}</span>}
          </button>
        ))}
      </div>
      {tab === "users" && <AdminUsers />}
      {tab === "support" && <AdminSupport />}
      {tab === "organizers" && (
      <section className="rounded-3xl bg-surface p-6 shadow-sm">
        <h2 className="font-bold">Organizer applications {pending > 0 && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-white">{pending} pending</span>}</h2>
        {!data && !error && <div className="mt-4 h-48 animate-pulse rounded-2xl bg-surface-2" />}
        <ul className="mt-4 divide-y divide-line">
          {list.map((o) => (
            <motion.li layout key={o.id} className="flex flex-wrap items-center gap-4 py-4">
              <Avatar src={o.avatarUrl} name={o.name} alt="" size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{o.name}</p>
                <p className="truncate text-xs text-muted">@{o.handle} · {o.city}{o.bio ? ` · ${o.bio}` : ""}</p>
              </div>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", badge[o.status])}>{o.status}</span>
              <div className="flex gap-2">
                {o.status !== "approved" && (
                  <Button size="sm" disabled={busy === o.id} onClick={() => setStatus(o, "approved")}><Check className="size-4" /> Approve</Button>
                )}
                {o.status !== "rejected" && (
                  <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => setStatus(o, "rejected")}>
                    <X className="size-4" /> {o.status === "approved" ? "Suspend" : "Reject"}
                  </Button>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      </section>
      )}
    </div>
  );
}
