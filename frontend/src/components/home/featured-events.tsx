import type { EventItem } from "@eventsphere/shared";
import { EventRow } from "@/components/events/event-row";
import { LinkButton } from "@/components/ui/button";

export function FeaturedEvents({ events }: { events: EventItem[] }) {
  return (
    <section className="mx-auto mt-16 max-w-5xl px-5 sm:px-8 md:mt-20">
      <div className="mx-auto max-w-xl text-center">
        <h2 className="font-display text-4xl leading-tight sm:text-5xl">Featured Upcoming Events</h2>
        <p className="mt-3 text-sm text-muted">
          New events are added every week. Pick one, walk through the venue in 360° and reserve your seats in a minute.
        </p>
      </div>
      <div className="mt-8">
        {events.map((e) => (
          <EventRow key={e.id} event={e} />
        ))}
      </div>
      <div className="mt-8 text-center">
        <LinkButton href="/events" variant="outline" className="rounded-md">View All Events</LinkButton>
      </div>
    </section>
  );
}
