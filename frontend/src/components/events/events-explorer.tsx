"use client";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LayoutGrid, List, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import { EventRow } from "./event-row";
import { TicketGrid } from "./ticket-card";
import type { EventItem } from "@eventsphere/shared";
import { CATEGORIES, CITIES } from "@/lib/data";
import { filterEvents } from "@/lib/filter";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

const EventMap = dynamic(() => import("./event-map").then((m) => m.EventMap), {
  ssr: false,
  loading: () => <div className="h-[560px] animate-pulse rounded-3xl bg-surface" />,
});

export function EventsExplorer({ events }: { events: EventItem[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [showFilters, setShowFilters] = useState(false);
  const t = useT();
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
              placeholder={t("events.search")}
              className="w-full bg-transparent text-sm outline-none"
              maxLength={100}
              aria-label={t("nav.search")}
            />
          </label>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={cn(select, "flex items-center gap-2 md:hidden")}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal className="size-4" /> {t("events.filters")} {active > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-fg">{active}</span>}
          </button>
          <div className={cn("w-full flex-wrap gap-2 md:flex md:w-auto", showFilters ? "flex" : "hidden")}>
            <select aria-label="Category" className={select} value={f.category} onChange={(e) => update({ category: e.target.value || null })}>
              <option value="">{t("events.allCategories")}</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{t(`cat.${c.id}`)}</option>
              ))}
            </select>
            <select aria-label="City" className={select} value={f.city} onChange={(e) => update({ city: e.target.value || null })}>
              <option value="">{t("events.anyCity")}</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select aria-label="Date" className={select} value={f.when} onChange={(e) => update({ when: e.target.value || null })}>
              <option value="">{t("events.anyDate")}</option>
              <option value="this-month">{t("events.thisMonth")}</option>
              <option value="next-month">{t("events.nextMonth")}</option>
            </select>
            <select aria-label="Price" className={select} value={f.price} onChange={(e) => update({ price: e.target.value || null })}>
              <option value="">{t("events.anyPrice")}</option>
              <option value="free">{t("events.free")}</option>
              <option value="paid">{t("events.paid")}</option>
            </select>
            <select aria-label="Sort" className={select} value={f.sort} onChange={(e) => update({ sort: e.target.value === "date" ? null : e.target.value })}>
              <option value="date">{t("events.sortDate")}</option>
              <option value="price-asc">{t("events.priceAsc")}</option>
              <option value="price-desc">{t("events.priceDesc")}</option>
              <option value="seats">{t("events.sortSeats")}</option>
            </select>
          </div>
          <div className="ml-auto flex rounded-full bg-surface-2 p-1" role="group" aria-label="View">
            {[
              { id: "list", icon: List, label: t("events.list") },
              { id: "grid", icon: LayoutGrid, label: t("events.grid") },
              { id: "map", icon: MapIcon, label: t("events.map") },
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
          <span className="text-muted">{results.length === 1 ? t("events.count1") : t("events.count", { n: results.length })}</span>
          <label className="ml-2 flex cursor-pointer items-center gap-2 text-muted">
            <input type="checkbox" checked={f.allAges} onChange={(e) => update({ allAges: e.target.checked ? "1" : null })} className="accent-[var(--primary)]" />
            {t("events.allAges")}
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
            <p className="text-lg font-semibold">{t("events.noMatch")}</p>
            <p className="mt-1 text-sm text-muted">{t("events.noMatchText")}</p>
          </div>
        ) : view === "map" ? (
          <EventMap events={results} />
        ) : view === "list" ? (
          <div>
            {results.map((e) => <EventRow key={e.id} event={e} />)}
          </div>
        ) : (
          <TicketGrid events={results} />
        )}
      </div>
    </div>
  );
}
