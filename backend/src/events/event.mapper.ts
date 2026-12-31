import type { EventItem, Organizer } from '@eventsphere/shared';
import type { eventMedia, events, organizers } from '../db/schema.js';

type EventRow = typeof events.$inferSelect;
type MediaRow = typeof eventMedia.$inferSelect;
type OrganizerRow = typeof organizers.$inferSelect;

export function toEventItem(e: EventRow, media: MediaRow[], org?: OrganizerRow): EventItem {
  return {
    id: e.id,
    organizerId: e.organizerId,
    title: e.title,
    description: e.description,
    category: e.category,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    location: { venue: e.venue, city: e.city, address: e.address, lat: e.lat, lng: e.lng },
    minAge: e.minAge,
    requirements: e.requirements,
    price: e.price,
    currency: e.currency,
    capacity: e.capacity,
    seatsLeft: e.seatsLeft,
    status: e.status,
    coverUrl: e.coverUrl,
    aspect: e.aspect,
    tags: e.tags,
    media: media
      .filter((m) => m.eventId === e.id)
      .sort((a, b) => a.position - b.position)
      .map((m) => ({ id: m.id, type: m.type, url: m.url, ...(m.hotspots ? { hotspots: m.hotspots } : {}) })),
    ...(org ? { organizer: { id: org.id, name: org.name, avatarUrl: org.avatarUrl, verified: org.verified } } : {}),
  };
}

export function toOrganizer(o: OrganizerRow): Organizer {
  return {
    id: o.id,
    name: o.name,
    handle: o.handle,
    status: o.status,
    avatarUrl: o.avatarUrl,
    coverUrl: o.coverUrl,
    bio: o.bio,
    city: o.city,
    followers: o.followers,
    verified: o.verified,
  };
}
