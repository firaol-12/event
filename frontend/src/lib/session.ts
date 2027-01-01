"use client";
// The signed-in user, loaded once from GET /api/auth/me and shared by every component.
// The session itself is an httpOnly cookie the browser can't read; this is only a view of it.
import { useSyncExternalStore } from "react";
import type { Role, SessionUser } from "@eventsphere/shared";
import { api } from "./api";

interface State {
  status: "loading" | "ready";
  user: SessionUser | null;
  demoLogin: boolean;
}

let state: State = { status: "loading", user: null, demoLogin: false };
let started = false;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export function refreshSession() {
  started = true;
  return api<{ user: SessionUser | null; demoLogin: boolean }>("/auth/me", { cache: "no-store" })
    .then((r) => set({ status: "ready", user: r.user, demoLogin: r.demoLogin }))
    .catch(() => set({ status: "ready", user: null }));
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!started) void refreshSession();
  return () => listeners.delete(l);
}

const server: State = { status: "loading", user: null, demoLogin: false };

export function useSession() {
  return useSyncExternalStore(subscribe, () => state, () => server);
}

export const session = {
  /** Store the user returned by login, demo login or email verification. */
  signedIn(user: SessionUser) {
    set({ status: "ready", user });
  },
  /** The server already ended the session (e.g. the account was deleted). */
  signedOut() {
    set({ user: null });
  },
  async signOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    // Saved assistant chats can mention bookings, so they don't outlive the session on this browser
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith("chat:") && k !== "chat:guest") localStorage.removeItem(k);
    } catch {
      // storage blocked: nothing was saved
    }
    set({ user: null });
  },
  demoLogin(role: Role) {
    return api<SessionUser>("/auth/demo-login", { method: "POST", json: { role } }).then((u) => {
      set({ user: u });
      return u;
    });
  },
};

/** True after hydration, so pages can avoid flashing "signed out" content. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
