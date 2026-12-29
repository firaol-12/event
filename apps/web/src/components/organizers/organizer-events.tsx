"use client";
import { useState } from "react";
import { motion } from "motion/react";
import type { EventItem } from "@eventsphere/shared";
import { EventPin, Masonry } from "@/components/events/event-pin";
import { cn } from "@/lib/cn";

export function OrganizerEvents({ events }: { events: EventItem[] }) {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const upcoming = events.filter((e) => e.status === "published");
  const past = events.filter((e) => e.status === "completed");
  const list = tab === "upcoming" ? upcoming : past;

  return (
    <section className="mt-10">
      <div className="mb-8 flex justify-center gap-8" role="tablist">
        {(["upcoming", "past"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("relative pb-2 font-semibold", tab === t ? "text-fg" : "text-muted")}>
            {t === "upcoming" ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
            {tab === t && <motion.span layoutId="org-page-tab" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-fg" />}
          </button>
        ))}
      </div>
      {list.length ? (
        <Masonry key={tab}>
          {list.map((e, i) => <EventPin key={e.id} event={e} index={i} showOrganizer={false} />)}
        </Masonry>
      ) : (
        <p className="py-10 text-center text-muted">Nothing here yet.</p>
      )}
    </section>
  );
}
