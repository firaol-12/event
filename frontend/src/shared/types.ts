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
  /** null = no picture; the site shows the first letter of the name */
  avatarUrl: string | null;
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

export interface EventMedia {
  id: string;
  type: "image";
  url: string;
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
  /** Included by list and detail endpoints */
  organizer?: Pick<Organizer, "id" | "name" | "avatarUrl" | "verified">;
}

export type BookingStatus = "held" | "confirmed" | "cancelled" | "expired";
export type PaymentProvider = "stripe" | "free";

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
  avatarUrl: string | null;
  rating: number;
  comment: string;
}

// ---- API payloads ----

/** The signed-in user, as returned by GET /auth/me. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  emailVerified: boolean;
  /** False for accounts that only sign in with Google */
  hasPassword: boolean;
  organizerId?: string;
  organizerStatus?: OrganizerStatus;
}

/** A booking with its ticket (once confirmed) and a short summary of the event. */
export interface BookingView extends Booking {
  currency: EventItem["currency"];
  ticket?: Ticket;
  event: Pick<EventItem, "id" | "title" | "coverUrl" | "startsAt" | "currency"> & { venue: string };
}

export interface CheckoutResult {
  status: BookingStatus;
  /** Where to send the browser to pay. Missing for free bookings, which are confirmed at once. */
  redirectUrl?: string;
}

export interface CheckInResult {
  ok: boolean;
  message: string;
  booking?: { id: string; quantity: number; eventTitle: string; checkedInAt: string | null };
}

export interface OrganizerEventRow {
  id: string;
  title: string;
  startsAt: string;
  city: string;
  price: number;
  currency: EventItem["currency"];
  capacity: number;
  seatsLeft: number;
  sold: number;
  status: EventStatus;
  coverUrl: string;
}

/** One of the organizer's own events, with the values the edit form needs. */
export interface OrganizerEventDetail {
  id: string;
  title: string;
  description: string;
  category: EventItem["category"];
  startsAt: string;
  endsAt: string;
  venue: string;
  city: string;
  minAge: number;
  requirements: string[];
  price: number;
  currency: EventItem["currency"];
  capacity: number;
  seatsLeft: number;
  status: EventStatus;
  coverUrl: string;
}

export interface OrganizerOverview {
  organizer: Organizer;
  stats: { ticketsSold: number; revenue: { currency: string; amount: number }[]; upcomingEvents: number; checkedInToday: number };
  /** Tickets sold per week, oldest first, last 8 weeks */
  weekly: { weekStart: string; tickets: number }[];
  recentBookings: { id: string; eventTitle: string; quantity: number; checkedIn: boolean; createdAt: string }[];
  events: OrganizerEventRow[];
}

export interface RecentTicket {
  bookingId: string;
  eventTitle: string;
  quantity: number;
  qrToken: string;
  checkedInAt: string | null;
}

export interface AdminOverview {
  stats: { users: number; organizers: number; liveEvents: number; ticketsSold: number };
  organizers: Organizer[];
}

export type AgentReply =
  | { kind: "text"; text: string }
  | { kind: "events"; text: string; events: EventItem[] }
  | { kind: "bookings"; text: string; bookings: BookingView[] }
  | { kind: "confirm-cancel"; text: string; booking: BookingView }
  | { kind: "support"; text: string; ticketId: string };

/** Error body returned by the API. `errorCode` is stable, `message` is for people. */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  errorCode?: string;
}

export interface FollowState {
  following: boolean;
  followers: number;
}

export interface OrganizerMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export type NotificationKind = "booking" | "refund" | "event" | "message" | "reminder" | "account";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
  read: boolean;
}

export interface NotificationList {
  items: NotificationItem[];
  unread: number;
}

/** What the AI read from a poster. Every field is a guess the organizer checks before saving. */
export interface PosterReading {
  title?: string;
  description?: string;
  category?: EventCategory;
  /** "YYYY-MM-DDTHH:mm", local time in Addis Ababa, ready for a datetime-local input */
  startsAt?: string;
  endsAt?: string;
  venue?: string;
  city?: string;
  price?: number;
  currency?: "ETB" | "USD";
  minAge?: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  suspended: boolean;
  google: boolean;
  createdAt: string;
  bookings: number;
}

export interface AdminUserPage {
  users: AdminUser[];
  total: number;
}

export interface SupportRequestItem {
  id: string;
  message: string;
  createdAt: string;
  resolved: boolean;
  user: { name: string; email: string } | null;
}
