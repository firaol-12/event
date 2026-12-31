import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, Rotate3d } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { categoryLabel } from "./event-row";
import { formatDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * The ticket-shaped event card used everywhere events are shown as cards.
 * - "vertical": photo on top, notches where the photo ends (grids, phone slider)
 * - "responsive": vertical on phones, horizontal with the photo on the right from md up (hero slider)
 */
export function TicketCard({
  event: e,
  layout = "vertical",
  focusable = true,
  priority = false,
}: {
  event: EventItem;
  layout?: "vertical" | "responsive";
  focusable?: boolean;
  priority?: boolean;
}) {
  const wide = layout === "responsive";
  const soldOut = e.seatsLeft === 0;
  const ended = e.status !== "published";
  const has360 = e.media.some((m) => m.type === "panorama");
  const tab = focusable ? undefined : -1;

  return (
    // drop-shadow follows the notched shape; a box-shadow would be cut off by the mask
    <div className="h-full drop-shadow-[0_10px_18px_rgba(0,30,90,0.18)]">
      <div
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-2xl bg-surface text-fg ticket-v [--cut:176px]",
          wide && "md:h-[250px] md:flex-row-reverse md:ticket-h md:[--cut:57%]",
        )}
      >
        <div className={cn("relative h-[176px] shrink-0", wide && "md:h-auto md:w-[43%]")}>
          <Image
            src={e.coverUrl}
            alt=""
            fill
            sizes={wide ? "(max-width: 768px) 82vw, 300px" : "(max-width: 640px) 90vw, 320px"}
            className="object-cover"
            priority={priority}
          />
          <div className="absolute left-3 top-3 flex gap-1.5 text-xs font-semibold">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-neutral-900 backdrop-blur">{formatPrice(e.price, e.currency)}</span>
            {has360 && (
              <span className="flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-white backdrop-blur">
                <Rotate3d className="size-3.5" /> 360°
              </span>
            )}
          </div>
          {e.minAge > 0 && (
            <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2 py-1 text-xs font-semibold text-white backdrop-blur">{e.minAge}+</span>
          )}
        </div>
        {/* Dashed tear line between the photo and the stub */}
        <div className={cn("mx-5 border-t-2 border-dashed border-line", wide && "md:mx-0 md:my-5 md:border-l-2 md:border-t-0")} aria-hidden />
        <div className={cn("flex flex-1 flex-col p-5 pt-4", wide && "md:justify-center md:p-7")}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{categoryLabel(e.category)}</p>
          <h3 className={cn("mt-1 line-clamp-2 font-display text-2xl leading-[1.1]", wide && "md:text-[28px]")}>
            <Link href={`/events/${e.id}`} tabIndex={tab} className="hover:text-primary">{e.title}</Link>
          </h3>
          <p className="mt-1 truncate text-sm text-muted">{e.location.venue}, {e.location.city}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> {formatDate(e.startsAt)}</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4" /> {formatTime(e.startsAt)}</span>
          </p>
          {!ended && !soldOut && e.seatsLeft <= 10 && (
            <p className="mt-2 text-xs font-semibold text-accent">Only {e.seatsLeft} left</p>
          )}
          <div className={cn("mt-auto flex flex-col-reverse items-stretch gap-3 pt-4", wide && "md:mt-0 md:flex-row md:items-center md:gap-6 md:pt-5")}>
            {ended ? (
              <span className="grid h-11 place-items-center rounded-md bg-surface-2 px-6 text-sm font-semibold text-muted">Ended</span>
            ) : soldOut ? (
              <span className="grid h-11 place-items-center rounded-md bg-surface-2 px-6 text-sm font-semibold text-muted">Sold out</span>
            ) : (
              <LinkButton href={`/events/${e.id}/book`} tabIndex={tab} className="rounded-md">Get Tickets</LinkButton>
            )}
            <Link href={`/events/${e.id}`} tabIndex={tab} className="text-center text-sm font-medium underline underline-offset-4 hover:text-primary">
              View Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Responsive grid for ticket cards. */
export function TicketGrid({ events, className }: { events: EventItem[]; className?: string }) {
  return (
    <ul className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {events.map((e) => (
        <li key={e.id}>
          <TicketCard event={e} />
        </li>
      ))}
    </ul>
  );
}
