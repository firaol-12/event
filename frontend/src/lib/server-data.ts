// Public data for server components. Cached for a minute, per Next.js "use cache".
// connection() keeps these out of the build, so `next build` doesn't need the API running.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { EventItem, Organizer, Review } from "@eventsphere/shared";
import { api, ApiRequestError } from "./api";

async function cached<T>(path: string, tag: string): Promise<T> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 600 });
  cacheTag(tag);
  return api<T>(path);
}

async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) return null;
    throw err;
  }
}

export async function getEvents() {
  await connection();
  return cached<EventItem[]>("/events", "events");
}

export async function getUpcomingEvents() {
  await connection();
  return cached<EventItem[]>("/events?upcoming=true", "events");
}

export async function getEvent(id: string) {
  await connection();
  return orNull(cached<EventItem>(`/events/${encodeURIComponent(id)}`, `event-${id}`));
}

export async function getReviews(eventId: string) {
  await connection();
  return cached<Review[]>(`/events/${encodeURIComponent(eventId)}/reviews`, `event-${eventId}`);
}

export async function getOrganizers() {
  await connection();
  return cached<Organizer[]>("/organizers", "organizers");
}

export async function getOrganizer(id: string) {
  await connection();
  return orNull(cached<Organizer>(`/organizers/${encodeURIComponent(id)}`, `organizer-${id}`));
}

export async function getOrganizerEvents(organizerId: string) {
  await connection();
  return cached<EventItem[]>(`/events?organizerId=${encodeURIComponent(organizerId)}`, "events");
}

export function relatedEvents(event: EventItem, all: EventItem[], limit = 8) {
  return all
    .filter((e) => e.id !== event.id && e.status === "published")
    .sort((a, b) => Number(b.category === event.category) - Number(a.category === event.category))
    .slice(0, limit);
}
