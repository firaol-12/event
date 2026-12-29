import type { EventItem } from "@eventsphere/shared";

export interface EventFilters {
  q?: string;
  category?: string;
  city?: string;
  when?: string; // this-month | next-month | free
  price?: string; // free | paid
  allAges?: boolean;
  sort?: string; // date | price-asc | price-desc | seats
}

// Simple keyword match for now. Phase 5 replaces this with pgvector "search by meaning".
export function filterEvents(list: EventItem[], f: EventFilters, now = new Date()) {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const monthStart = (offset: number) => new Date(now.getFullYear(), now.getMonth() + offset, 1);

  const out = list.filter((e) => {
    if (words.length) {
      const hay = [e.title, e.description, e.location.venue, e.location.city, e.category, ...e.tags].join(" ").toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    if (f.category && e.category !== f.category) return false;
    if (f.city && e.location.city !== f.city) return false;
    if (f.price === "free" || f.when === "free") {
      if (e.price !== 0) return false;
    }
    if (f.price === "paid" && e.price === 0) return false;
    if (f.allAges && e.minAge > 0) return false;
    const start = new Date(e.startsAt);
    if (f.when === "this-month" && !(start >= monthStart(0) && start < monthStart(1))) return false;
    if (f.when === "next-month" && !(start >= monthStart(1) && start < monthStart(2))) return false;
    return true;
  });

  const by: Record<string, (a: EventItem, b: EventItem) => number> = {
    date: (a, b) => a.startsAt.localeCompare(b.startsAt),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    seats: (a, b) => a.seatsLeft - b.seatsLeft,
  };
  return out.sort(by[f.sort ?? "date"] ?? by.date);
}
