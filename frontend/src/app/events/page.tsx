import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsExplorer } from "@/components/events/events-explorer";

export const metadata: Metadata = { title: "Explore events" };

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-28">
      <header className="mb-8">
        <span className="text-sm font-semibold text-primary">Explore</span>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight">Find your next event</h1>
        <p className="mt-2 text-muted">Filter by city, date, price and age, or switch to the map.</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <EventsExplorer />
      </Suspense>
    </div>
  );
}
