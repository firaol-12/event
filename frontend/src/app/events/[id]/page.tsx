import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventCloseup } from "@/components/events/event-closeup";
import { events, eventsByOrganizer, getEvent, getOrganizer, relatedEvents, reviewsForEvent } from "@/lib/data";

export function generateStaticParams() {
  return events.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = getEvent(id);
  return event ? { title: event.title, description: event.description } : { title: "Event not found" };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const event = getEvent(id);
  const organizer = event && getOrganizer(event.organizerId);
  if (!event || !organizer) notFound();

  return (
    <EventCloseup
      event={event}
      organizer={organizer}
      organizerEvents={eventsByOrganizer(organizer.id)}
      reviews={reviewsForEvent(event.id)}
      related={relatedEvents(event)}
    />
  );
}
