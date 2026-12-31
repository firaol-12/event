"use client";
import { useEffect, useState } from "react";
import type { OrganizerEventDetail } from "@eventsphere/shared";
import { api, ApiRequestError } from "@/lib/api";
import { EventForm } from "./event-form";
export function EditEvent({ id }: { id: string }) {
  const [event, setEvent] = useState<OrganizerEventDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<OrganizerEventDetail>(`/organizer/events/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(setEvent)
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load the event"));
  }, [id]);
  if (error) return <p className="rounded-3xl bg-accent/10 p-6 text-sm text-accent" role="alert">{error}</p>;
  if (!event) return <div className="h-96 animate-pulse rounded-3xl bg-surface" aria-busy="true" />;
  if (event.status !== "draft" && event.status !== "published") {
    return <p className="rounded-3xl bg-surface p-6 text-sm text-muted">This event is {event.status} and can&apos;t be edited.</p>;
  }
  return <EventForm initial={event} />;
}
