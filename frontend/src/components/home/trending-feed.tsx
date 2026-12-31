"use client";
import { useState } from "react";
import { motion } from "motion/react";
import type { EventCategory, EventItem } from "@eventsphere/shared";
import { EventPin, Masonry } from "@/components/events/event-pin";
import { LinkButton } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/data";
import { cn } from "@/lib/cn";

export function TrendingFeed({ events }: { events: EventItem[] }) {
  const [cat, setCat] = useState<EventCategory | "all">("all");
  const list = events.filter((e) => cat === "all" || e.category === cat);

  return (
    <section className="mx-auto mt-24 max-w-6xl px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-sm font-semibold text-primary">Trending now</span>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Happening soon near you</h2>
        </div>
        <LinkButton href="/events" variant="outline" size="sm">
          See all
        </LinkButton>
      </div>

      <div className="no-scrollbar -mx-6 mb-8 flex gap-2 overflow-x-auto px-6" role="tablist" aria-label="Categories">
        {[{ id: "all" as const, label: "All", emoji: "✨" }, ...CATEGORIES].map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={cat === c.id}
            onClick={() => setCat(c.id)}
            className={cn(
              "relative shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
              cat === c.id ? "text-bg" : "bg-surface text-muted hover:text-fg",
            )}
          >
            {cat === c.id && (
              <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-fg" transition={{ type: "spring", duration: 0.4 }} />
            )}
            <span className="relative">
              {c.emoji} {c.label}
            </span>
          </button>
        ))}
      </div>

      {list.length ? (
        <Masonry>
          {list.map((e, i) => (
            <EventPin key={e.id} event={e} index={i} />
          ))}
        </Masonry>
      ) : (
        <p className="rounded-3xl bg-surface p-10 text-center text-muted">No upcoming events in this category yet.</p>
      )}
    </section>
  );
}
