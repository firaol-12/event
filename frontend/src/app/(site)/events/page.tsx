import type { Metadata } from "next";
import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { EventsExplorer } from "@/components/events/events-explorer";
import { getUpcomingEvents } from "@/lib/server-data";

export const metadata: Metadata = { title: "Explore events" };

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-28">
      <header className="mb-8">
        <span className="text-sm font-semibold text-primary"><T k="events.kicker" /></span>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight"><T k="events.title" /></h1>
        <p className="mt-2 text-muted"><T k="events.text" /></p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <Explorer />
      </Suspense>
    </div>
  );
}

async function Explorer() {
  return <EventsExplorer events={await getUpcomingEvents()} />;
}
