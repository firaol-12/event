"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { categoryLabel } from "@/components/events/event-row";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Ticket-shaped event cards. The current card sits in the middle; its neighbours peek in
 * from the sides, dimmed. Phone: vertical ticket with Prev / Next under it. Laptop:
 * horizontal ticket with round arrow buttons on its edges.
 */
export function HeroSlider({ events }: { events: EventItem[] }) {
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
              <TicketCard event={e} active={k === i} />
            </li>
          ))}
        </ul>
      </div>

      {/* Laptop: round arrows on the card edges */}
      {(["prev", "next"] as const).map((dir) => (
        <button
          key={dir}
          onClick={() => go(dir === "prev" ? -1 : 1)}
          aria-label={dir === "prev" ? "Previous event" : "Next event"}
          className={cn(
            "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-neutral-900 shadow-lg ring-1 ring-black/5 transition hover:scale-105 md:grid",
            dir === "prev" ? "left-[calc(50%-var(--w)/2)] -translate-x-1/2" : "left-[calc(50%+var(--w)/2)] -translate-x-1/2",
          )}
        >
          {dir === "prev" ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
        </button>
      ))}

      {/* Phone: Prev / Next under the card */}
      <div className="mx-auto flex w-[var(--w)] items-center justify-between px-1 text-sm font-semibold md:hidden">
        <button onClick={() => go(-1)} className="flex items-center gap-1 py-2" aria-label="Previous event">
          <ChevronLeft className="size-4" /> Prev
        </button>
        <span className="text-xs text-white/80" aria-live="polite">{i + 1} / {n}</span>
        <button onClick={() => go(1)} className="flex items-center gap-1 py-2" aria-label="Next event">
          Next <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function TicketCard({ event: e, active }: { event: EventItem; active: boolean }) {
  const soldOut = e.seatsLeft === 0;
  const tab = active ? 0 : -1;
  return (
    // drop-shadow follows the notched shape; a box-shadow would be cut off by the mask
    <div className="drop-shadow-[0_10px_18px_rgba(0,30,90,0.22)]">
      <div className="flex flex-col overflow-hidden rounded-2xl bg-white text-neutral-900 ticket-v [--cut:176px] md:h-[250px] md:flex-row-reverse md:ticket-h md:[--cut:57%]">
        <div className="relative h-[176px] shrink-0 md:h-auto md:w-[43%]">
          <Image src={e.coverUrl} alt="" fill sizes="(max-width: 768px) 82vw, 300px" className="object-cover" priority={active} />
        </div>
        {/* Dashed tear line between the stub and the photo */}
        <div className="mx-5 border-t-2 border-dashed border-neutral-200 md:mx-0 md:my-5 md:border-l-2 md:border-t-0" aria-hidden />
        <div className="flex flex-1 flex-col p-5 pt-4 md:justify-center md:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{categoryLabel(e.category)}</p>
          <h3 className="mt-1 line-clamp-2 font-display text-2xl leading-[1.1] md:text-[28px]">{e.title}</h3>
          <p className="mt-1 truncate text-sm text-neutral-500">{e.location.venue}, {e.location.city}</p>
          <p className="mt-3 flex items-center gap-4 text-sm text-neutral-700">
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> {formatDate(e.startsAt)}</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4" /> {formatTime(e.startsAt)}</span>
          </p>
          <div className="mt-4 flex flex-col-reverse items-stretch gap-3 md:mt-5 md:flex-row md:items-center md:gap-6">
            {soldOut ? (
              <span className="grid h-11 place-items-center rounded-md bg-neutral-100 px-6 text-sm font-semibold text-neutral-500">Sold out</span>
            ) : (
              <LinkButton href={`/events/${e.id}/book`} tabIndex={tab} className="rounded-md bg-[#7c5cff] text-white">Get Tickets</LinkButton>
            )}
            <Link href={`/events/${e.id}`} tabIndex={tab} className="text-center text-sm font-medium underline underline-offset-4 hover:text-[#7c5cff]">
              View Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
