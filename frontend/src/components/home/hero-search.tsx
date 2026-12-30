"use client";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Search } from "lucide-react";
import { CITIES } from "@/lib/data";

export function HeroSearch() {
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["q", "city", "when"]) {
      const v = String(fd.get(key) ?? "").trim();
      if (v) params.set(key, v);
    }
    router.push(`/events${params.size ? `?${params}` : ""}`);
  }

  const field = "flex flex-1 items-center gap-3 rounded-2xl px-4 py-2 transition hover:bg-surface-2";

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-2 shadow-2xl shadow-primary/10 sm:flex-row sm:items-center sm:rounded-full"
    >
      <label className={field}>
        <Search className="size-5 shrink-0 text-primary" />
        <span className="flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">What</span>
          <input
            name="q"
            placeholder="Jazz, tech meetup, coffee…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
            maxLength={100}
          />
        </span>
      </label>
      <span className="hidden h-8 w-px bg-line sm:block" />
      <label className={field}>
        <MapPin className="size-5 shrink-0 text-accent" />
        <span className="flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">Where</span>
          <select name="city" className="w-full bg-transparent text-sm outline-none" defaultValue="">
            <option value="">Any city</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </span>
      </label>
      <span className="hidden h-8 w-px bg-line sm:block" />
      <label className={field}>
        <CalendarDays className="size-5 shrink-0 text-sky" />
        <span className="flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">When</span>
          <select name="when" className="w-full bg-transparent text-sm outline-none" defaultValue="">
            <option value="">Any time</option>
            <option value="this-month">This month</option>
            <option value="next-month">Next month</option>
            <option value="free">Free events</option>
          </select>
        </span>
      </label>
      <button
        type="submit"
        className="grid h-12 place-items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-fg transition hover:brightness-110 sm:size-12 sm:px-0"
        aria-label="Search"
      >
        <Search className="size-5" />
      </button>
    </form>
  );
}
