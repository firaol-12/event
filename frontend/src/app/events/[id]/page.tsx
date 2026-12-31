import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventCloseup } from "@/components/events/event-closeup";
import { PageSkeleton } from "@/components/ui/skeletons";
import { getEvent, getOrganizer, getOrganizerEvents, getReviews, getUpcomingEvents, relatedEvents } from "@/lib/server-data";

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(id);
  return event ? { title: event.title, description: event.description } : { title: "Event not found" };
}

export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EventContent params={params} />
    </Suspense>
  );
}

async function EventContent({ params }: Pick<PageProps<"/events/[id]">, "params">) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) notFound();
  const [organizer, organizerEvents, reviews, upcoming] = await Promise.all([
    getOrganizer(event.organizerId),
    getOrganizerEvents(event.organizerId),
    getReviews(event.id),
    getUpcomingEvents(),
  ]);
  if (!organizer) notFound();
  return (
    <EventCloseup
      event={event}
      organizer={organizer}
      organizerEvents={organizerEvents}
      reviews={reviews}
      related={relatedEvents(event, upcoming)}
    />
  );
}
