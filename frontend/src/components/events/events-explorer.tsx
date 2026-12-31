"use client";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LayoutGrid, List, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import { EventPin, Masonry } from "./event-pin";
import { EventRow } from "./event-row";
import type { EventItem } from "@eventsphere/shared";
import { CATEGORIES, CITIES } from "@/lib/data";
import { filterEvents } from "@/lib/filter";
import { cn } from "@/lib/cn";

const EventMap = dynamic(() => import("./event-map").then((m) => m.EventMap), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-3xl bg-surface" />,
});

export function EventsExplorer({ events }: { events: EventItem[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [showFilters, setShowFilters] = useState(false);

  const f = {
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    city: params.get("city") ?? "",
    when: params.get("when") ?? "",
    price: params.get("price") ?? "",
    allAges: params.get("allAges") === "1",
    sort: params.get("sort") ?? "date",
  };
  const view = params.get("view") === "map" ? "map" : params.get("view") === "grid" ? "grid" : "list";
  const results = useMemo(() => filterEvents(events, f), [events, params]); // eslint-disable-line react-hooks/exhaustive-deps

  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  const active = [f.category, f.city, f.when, f.price, f.allAges ? "1" : ""].filter(Boolean).length;
  const select = "h-11 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-primary";

  return (
    <div>
      <div className="sticky top-24 z-30 rounded-3xl border border-line bg-surface/90 p-3 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-11 min-w-[220px] flex-1 items-center gap-2 rounded-full bg-surface-2 px-4">
            <Search className="size-4 text-muted" />
            <input
              defaultValue={f.q}
              onChange={(e) => update({ q: e.target.value || null })}
              placeholder="Search events, venues, tags…"
              className="w-full bg-transparent text-sm outline-none"
              maxLength={100}
              aria-label="Search events"
            />
          </label>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={cn(select, "flex items-center gap-2 md:hidden")}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="size-4" /> Filters {active > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-fg">{active}</span>}
          </button>
          <div className={cn("w-full flex-wrap gap-2 md:flex md:w-auto", showFilters ? "flex" : "hidden")}>
            <select aria-label="Category" className={select} value={f.category} onChange={(e) => update({ category: e.target.value || null })}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <select aria-label="City" className={select} value={f.city} onChange={(e) => update({ city: e.target.value || null })}>
              <option value="">Any city</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select aria-label="Date" className={select} value={f.when} onChange={(e) => update({ when: e.target.value || null })}>
              <option value="">Any date</option>
              <option value="this-month">This month</option>
              <option value="next-month">Next month</option>
            </select>
            <select aria-label="Price" className={select} value={f.price} onChange={(e) => update({ price: e.target.value || null })}>
              <option value="">Any price</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
            <select aria-label="Sort" className={select} value={f.sort} onChange={(e) => update({ sort: e.target.value === "date" ? null : e.target.value })}>
              <option value="date">Soonest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="seats">Almost sold out</option>
            </select>
          </div>
          <div className="ml-auto flex rounded-full bg-surface-2 p-1" role="group" aria-label="View">
            {[
              { id: "list", icon: List, label: "List" },
              { id: "grid", icon: LayoutGrid, label: "Grid" },
              { id: "map", icon: MapIcon, label: "Map" },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => update({ view: v.id === "list" ? null : v.id })}
                aria-pressed={view === v.id}
                className={cn("flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium", view === v.id ? "bg-surface shadow" : "text-muted")}
              >
                <v.icon className="size-4" /> {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 px-1 text-sm">
          <span className="text-muted">{results.length} {results.length === 1 ? "event" : "events"}</span>
          <label className="ml-2 flex cursor-pointer items-center gap-2 text-muted">
            <input type="checkbox" checked={f.allAges} onChange={(e) => update({ allAges: e.target.checked ? "1" : null })} className="accent-[var(--primary)]" />
            All ages only
          </label>
          {active > 0 && (
            <button
              onClick={() => update({ category: null, city: null, when: null, price: null, allAges: null })}
              className="ml-auto flex items-center gap-1 text-primary"
            >
              <X className="size-3.5" /> Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="mt-8">
        {results.length === 0 ? (
          <div className="rounded-3xl bg-surface p-14 text-center">
            <p className="text-lg font-semibold">No events match</p>
            <p className="mt-1 text-sm text-muted">Try another city or clear the filters.</p>
          </div>
        ) : view === "map" ? (
          <EventMap events={results} />
        ) : view === "list" ? (
          <div className="rounded-3xl bg-surface px-5 sm:px-8">
            {results.map((e) => <EventRow key={e.id} event={e} />)}
          </div>
        ) : (
          <Masonry>
            {results.map((e, i) => (
              <EventPin key={e.id} event={e} index={i} />
            ))}
          </Masonry>
        )}
      </div>
    </div>
  );
}
