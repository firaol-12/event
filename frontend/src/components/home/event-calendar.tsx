"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { dayKey, formatDate, formatMonthYear, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Month grid; days with events are marked, and picking one lists its events beside the grid. */
export function EventCalendar({ events }: { events: EventItem[] }) {
  const t = useT();
  const byDay = useMemo(() => {
    const m = new Map<string, EventItem[]>();
    for (const e of events) {
      const k = dayKey(e.startsAt);
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return m;
  }, [events]);
  const days = [...byDay.keys()].sort();

  // Start on the month of the first upcoming event (deterministic, so server and browser agree)
  const first = days[0] ?? dayKey(new Date().toISOString());
  const [ym, setYm] = useState(() => ({ y: Number(first.slice(0, 4)), m: Number(first.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState<string>(first);

  const cells = useMemo(() => {
    const start = (new Date(Date.UTC(ym.y, ym.m, 1)).getUTCDay() + 6) % 7; // Monday first
    const count = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
    return [...Array(start).fill(null), ...Array.from({ length: count }, (_, i) => `${ym.y}-${pad(ym.m + 1)}-${pad(i + 1)}`)];
  }, [ym]);

  const move = (d: number) => {
    const next = new Date(Date.UTC(ym.y, ym.m + d, 1));
    const y = next.getUTCFullYear(), m = next.getUTCMonth();
    setYm({ y, m });
    const firstInMonth = days.find((k) => k.startsWith(`${y}-${pad(m + 1)}`));
    if (firstInMonth) setSelected(firstInMonth);
  };
  const list = byDay.get(selected) ?? [];

  return (
    <section className="mt-20 w-full bg-surface py-14 md:mt-24 md:py-20">
      <div className="mx-auto grid max-w-5xl gap-10 px-5 sm:px-8 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 className="font-display text-4xl sm:text-5xl">{t("calendar.title")}</h2>
          <p className="mt-3 max-w-md text-sm text-muted">{t("calendar.text")}</p>

          <div className="mt-8 rounded-2xl border border-line p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <button onClick={() => move(-1)} className="grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label={t("calendar.prev")}>
                <ChevronLeft className="size-4" />
              </button>
              <p className="font-display text-xl" aria-live="polite">{formatMonthYear(ym.y, ym.m)}</p>
              <button onClick={() => move(1)} className="grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label={t("calendar.next")}>
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted">
              {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {cells.map((k, i) => {
                if (!k) return <span key={`b${i}`} />;
                const has = byDay.has(k);
                return (
                  <button
                    key={k}
                    disabled={!has}
                    onClick={() => setSelected(k)}
                    aria-pressed={selected === k}
                    aria-label={`${k}${has ? `, ${byDay.get(k)!.length} event(s)` : ""}`}
                    className={cn(
                      "relative aspect-square rounded-lg text-sm transition",
                      has ? "font-semibold hover:bg-primary/10" : "text-muted/60",
                      selected === k && "bg-fg text-bg hover:bg-fg",
                    )}
                  >
                    {Number(k.slice(8))}
                    {has && <span className={cn("absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full", selected === k ? "bg-bg" : "bg-primary")} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:pt-24">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {list.length ? formatDate(list[0].startsAt) : t("calendar.none")}
          </p>
          <ul className="mt-3 space-y-3">
            {list.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.id}`} className="flex items-center gap-4 rounded-2xl border border-line p-3 transition hover:border-primary">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                    <Image src={e.coverUrl} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-lg leading-tight">{e.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{formatTime(e.startsAt)} · {e.location.venue}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted">{events.length} upcoming events across {days.length} days.</p>
        </div>
      </div>
    </section>
  );
}
