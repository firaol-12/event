"use client";
// Demo state kept in localStorage so the UI works before the API exists.
// Every action here maps to a future API call (noted next to each one).
import { useSyncExternalStore } from "react";
import { HOLD_MINUTES, type Booking, type OrganizerStatus, type PaymentProvider, type Role, type Ticket } from "@eventsphere/shared";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string;
  organizerId?: string;
}

export interface DemoBooking extends Booking {
  ticket?: Ticket;
}

export interface DraftEvent {
  id: string;
  title: string;
  startsAt: string;
  city: string;
  price: number;
  capacity: number;
  status: "draft" | "published";
}

interface State {
  user: SessionUser | null;
  bookings: DemoBooking[];
  organizerStatus: Record<string, OrganizerStatus>;
  createdEvents: DraftEvent[];
}

const KEY = "eventsphere-demo-v1";
const initial: State = { user: null, bookings: [], organizerStatus: {}, createdEvents: [] };

let state: State = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch {
    state = initial;
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => initial;

export function useDemoStore<T>(selector: (s: State) => T): T {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return selector(s);
}

/** True after hydration, so pages can avoid flashing "signed out" content. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);

export const DEMO_ACCOUNTS: Record<Role, SessionUser> = {
  customer: {
    id: "user-hanna",
    name: "Hanna Tesfaye",
    email: "hanna@demo.eventsphere.dev",
    role: "customer",
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=70",
  },
  organizer: {
    id: "user-abel",
    name: "Abel Mekonnen",
    email: "abel@demo.eventsphere.dev",
    role: "organizer",
    organizerId: "org-sound",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=70",
  },
  admin: {
    id: "user-admin",
    name: "Platform Admin",
    email: "admin@demo.eventsphere.dev",
    role: "admin",
    avatarUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=70",
  },
};

export const actions = {
  // POST /auth/login
  signIn(user: SessionUser) {
    set({ user });
  },
  // POST /auth/logout
  signOut() {
    set({ user: null });
  },
  // POST /bookings  (API locks the event row and creates a 10-minute hold)
  createHold(eventId: string, quantity: number, amount: number): DemoBooking {
    const now = Date.now();
    const booking: DemoBooking = {
      id: uid(),
      eventId,
      userId: state.user?.id ?? "guest",
      quantity,
      status: "held",
      holdExpiresAt: new Date(now + HOLD_MINUTES * 60_000).toISOString(),
      provider: amount === 0 ? "free" : "stripe",
      amount,
      createdAt: new Date(now).toISOString(),
    };
    set({ bookings: [booking, ...state.bookings] });
    return booking;
  },
  // In production this happens in the webhook handler, never from the browser.
  confirmBooking(id: string, provider: PaymentProvider) {
    set({
      bookings: state.bookings.map((b) =>
        b.id === id && b.status === "held"
          ? {
              ...b,
              provider,
              status: "confirmed",
              ticket: { id: uid(), bookingId: b.id, qrToken: `ES-${uid()}`, checkedInAt: null },
            }
          : b,
      ),
    });
  },
  expireBooking(id: string) {
    set({ bookings: state.bookings.map((b) => (b.id === id && b.status === "held" ? { ...b, status: "expired" } : b)) });
  },
  // POST /bookings/:id/cancel
  cancelBooking(id: string) {
    set({ bookings: state.bookings.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b)) });
  },
  // POST /tickets/check-in
  checkIn(qrToken: string): { ok: boolean; message: string; booking?: DemoBooking } {
    const booking = state.bookings.find((b) => b.ticket?.qrToken === qrToken.trim());
    if (!booking || !booking.ticket) return { ok: false, message: "Ticket not found" };
    if (booking.status !== "confirmed") return { ok: false, message: `Booking is ${booking.status}` };
    if (booking.ticket.checkedInAt) return { ok: false, message: "Already checked in", booking };
    const checkedInAt = new Date().toISOString();
    const updated = { ...booking, ticket: { ...booking.ticket, checkedInAt } };
    set({ bookings: state.bookings.map((b) => (b.id === booking.id ? updated : b)) });
    return { ok: true, message: "Checked in", booking: updated };
  },
  // PATCH /admin/organizers/:id
  setOrganizerStatus(id: string, status: OrganizerStatus) {
    set({ organizerStatus: { ...state.organizerStatus, [id]: status } });
  },
  // POST /organizer/events
  addEvent(e: Omit<DraftEvent, "id">) {
    set({ createdEvents: [{ ...e, id: uid() }, ...state.createdEvents] });
  },
};
