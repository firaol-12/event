// Domain types shared by the web app and the API.
// They mirror the database tables in the project plan.

export type Role = "customer" | "organizer" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  avatarUrl?: string;
}

export type OrganizerStatus = "pending" | "approved" | "rejected";

export interface Organizer {
  id: string;
  name: string;
  handle: string;
  status: OrganizerStatus;
  avatarUrl: string;
  coverUrl: string;
  bio: string;
  city: string;
  followers: number;
  verified: boolean;
}

export type EventStatus = "draft" | "published" | "cancelled" | "completed";

export type EventCategory =
  | "music"
  | "tech"
  | "food"
  | "art"
  | "sports"
  | "business"
  | "culture"
  | "nightlife";

export interface Hotspot {
  id: string;
  /** Longitude in degrees, -180..180 */
  yaw: number;
  /** Latitude in degrees, -90..90 */
  pitch: number;
  label: string;
  description: string;
}

export interface EventMedia {
  id: string;
  type: "image" | "panorama";
  url: string;
  hotspots?: Hotspot[];
}

export interface EventLocation {
  venue: string;
  city: string;
  address: string;
  lat: number;
  lng: number;
}

export interface EventItem {
  id: string;
  organizerId: string;
  title: string;
  description: string;
  category: EventCategory;
  startsAt: string; // ISO date-time
  endsAt: string;
  location: EventLocation;
  minAge: number;
  requirements: string[];
  /** Price in the smallest currency unit is overkill for a demo; this is a whole amount. 0 = free. */
  price: number;
  currency: "ETB" | "USD";
  capacity: number;
  seatsLeft: number;
  status: EventStatus;
  coverUrl: string;
  /** Height/width ratio for the masonry layout */
  aspect: number;
  media: EventMedia[];
  tags: string[];
}

export type BookingStatus = "held" | "confirmed" | "cancelled" | "expired";
export type PaymentProvider = "stripe" | "chapa" | "free";

export interface Booking {
  id: string;
  eventId: string;
  userId: string;
  quantity: number;
  status: BookingStatus;
  holdExpiresAt: string;
  provider: PaymentProvider;
  amount: number;
  createdAt: string;
}

export interface Ticket {
  id: string;
  bookingId: string;
  qrToken: string;
  checkedInAt: string | null;
}

export interface Review {
  id: string;
  eventId: string;
  userName: string;
  avatarUrl: string;
  rating: number;
  comment: string;
}
