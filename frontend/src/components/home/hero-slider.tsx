"use client";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { TicketCard } from "@/components/events/ticket-card";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

/**
 * Ticket-shaped event cards. The current card sits in the middle; its neighbours peek in
 * from the sides, dimmed. Phone: vertical ticket with Prev / Next under it. Laptop:
 * horizontal ticket with round arrow buttons on its edges.
 */
export function HeroSlider({ events }: { events: EventItem[] }) {
  const t = useT();
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const n = events.length;
  if (!n) return null;
  const go = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <div
      className="relative [--gap:16px] [--w:min(330px,82vw)] md:[--gap:28px] md:[--w:640px] lg:[--w:700px]"
      role="region"
      aria-roledescription="carousel"
      aria-label="Upcoming events"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="overflow-hidden py-4">
        <ul
          className="flex gap-[var(--gap)] pl-[calc(50%-var(--w)/2)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(calc(${-i} * (var(--w) + var(--gap))))` }}
        >
          {events.map((e, k) => (
            <li
              key={e.id}
              className={cn(
                "w-[var(--w)] shrink-0 transition duration-500",
                k === i ? "opacity-100" : "pointer-events-none scale-[0.92] opacity-45",
              )}
              aria-hidden={k !== i}
              aria-roledescription="slide"
              aria-label={`${k + 1} of ${n}`}
            >
              <TicketCard event={e} layout="responsive" focusable={k === i} priority={k === i} />
            </li>
          ))}
        </ul>
      </div>

      {/* Laptop: round arrows on the card edges */}
      {(["prev", "next"] as const).map((dir) => (
        <button
          key={dir}
          onClick={() => go(dir === "prev" ? -1 : 1)}
          aria-label={dir === "prev" ? t("slider.prevEvent") : t("slider.nextEvent")}
          className={cn(
            "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-neutral-900 shadow-lg ring-1 ring-black/5 transition hover:scale-105 md:grid",
            dir === "prev" ? "left-[calc(50%-var(--w)/2)] -translate-x-1/2" : "left-[calc(50%+var(--w)/2)] -translate-x-1/2",
          )}
        >
          {dir === "prev" ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
        </button>
      ))}

      {/* Phone: Prev / Next under the card */}
      <div data-chat-avoid className="mx-auto flex w-[var(--w)] items-center justify-between px-1 text-sm font-semibold md:hidden">
        <button onClick={() => go(-1)} className="flex items-center gap-1 py-2" aria-label={t("slider.prevEvent")}>
          <ChevronLeft className="size-4" /> {t("slider.prev")}
        </button>
        <span className="text-xs text-white/80" aria-live="polite">{i + 1} / {n}</span>
        <button onClick={() => go(1)} className="flex items-center gap-1 py-2" aria-label={t("slider.nextEvent")}>
          {t("slider.next")} <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
