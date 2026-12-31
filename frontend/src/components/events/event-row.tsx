import Image from "next/image";
import Link from "next/link";
import type { EventItem } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/data";
import { formatDay, formatMonth, formatPrice, formatTime, formatYear } from "@/lib/format";
import { cn } from "@/lib/cn";
import { T } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;
/** The category name in the chosen interface language. */
export function CategoryName({ id }: { id: string }) {
  return CATEGORIES.some((c) => c.id === id) ? <T k={`cat.${id}` as MessageKey} /> : <>{id}</>;
}

/** Month / day / year box with the start time in a dark chip underneath. */
export function DateBadge({ iso, className }: { iso: string; className?: string }) {
  return (
    <div className={cn("w-16 shrink-0 text-center sm:w-[72px]", className)}>
      <div className="rounded-t-lg border border-b-0 border-line bg-surface-2 px-1 pb-1.5 pt-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{formatMonth(iso)}</p>
        <p className="font-display text-3xl leading-none">{formatDay(iso)}</p>
        <p className="text-[10px] text-muted">{formatYear(iso)}</p>
      </div>
      <p className="rounded-b-lg bg-fg py-1 text-[10px] font-semibold text-bg">{formatTime(iso)}</p>
    </div>
  );
}

/** One row of the "Featured upcoming events" list: date, details and a ticket-stub photo. */
export function EventRow({ event }: { event: EventItem }) {
  const soldOut = event.seatsLeft === 0;
  return (
    <article className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-4 border-b border-line py-6 last:border-0 sm:gap-x-6 md:grid-cols-[auto_1fr_minmax(0,38%)] md:items-center">
      <Link
        href={`/events/${event.id}`}
        className="relative col-span-2 aspect-[2/1] overflow-hidden rounded-xl ticket-photo md:order-last md:col-span-1 md:aspect-[16/9]"
        tabIndex={-1}
        aria-hidden
      >
        <Image src={event.coverUrl} alt="" fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover transition duration-500 hover:scale-105" />
      </Link>
      <DateBadge iso={event.startsAt} className="self-start" />
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"><CategoryName id={event.category} /></p>
        <h3 className="mt-1 font-display text-xl leading-tight sm:text-2xl">
          <Link href={`/events/${event.id}`} className="hover:text-primary">{event.title}</Link>
        </h3>
        <p className="mt-1 truncate text-sm text-muted">
          {event.location.venue} · {event.location.city} · {formatPrice(event.price, event.currency)}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {soldOut ? (
            <span className="inline-flex h-9 items-center rounded-md bg-surface-2 px-4 text-sm font-semibold text-muted"><T k="card.soldOut" /></span>
          ) : (
            <LinkButton href={`/events/${event.id}/book`} size="sm" className="rounded-md"><T k="card.getTickets" /></LinkButton>
          )}
          <Link href={`/events/${event.id}`} className="text-sm font-medium underline underline-offset-4 hover:text-primary">
            <T k="card.details" />
          </Link>
        </div>
      </div>
    </article>
  );
}
