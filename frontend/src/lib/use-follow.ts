"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FollowState } from "@eventsphere/shared";
import { api } from "./api";
import { useSession } from "./session";
/**
 * Follow state for one organizer. Signed-out visitors are sent to sign in first.
 * `followers` starts from the server-rendered count and follows the API after that.
 */
export function useFollow(organizerId: string, initialFollowers: number) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status } = useSession();
  const [state, setState] = useState<FollowState>({ following: false, followers: initialFollowers });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (status !== "ready" || !user) return;
    let live = true;
    api<FollowState>(`/organizers/${encodeURIComponent(organizerId)}/follow`, { cache: "no-store" })
      .then((s) => live && setState(s))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [organizerId, user, status]);
  const own = !!user?.organizerId && user.organizerId === organizerId;
  async function toggle() {
    if (!user) return router.push(`/login?next=${encodeURIComponent(pathname)}`);
    const next = !state.following;
    // Optimistic: flip now, roll back if the API says no
    setState((s) => ({ following: next, followers: Math.max(0, s.followers + (next ? 1 : -1)) }));
    setBusy(true);
    try {
      setState(await api<FollowState>(`/organizers/${encodeURIComponent(organizerId)}/follow`, { method: next ? "PUT" : "DELETE" }));
    } catch {
      setState((s) => ({ following: !next, followers: Math.max(0, s.followers + (next ? -1 : 1)) }));
    } finally {
      setBusy(false);
    }
  }
  return { ...state, busy, own, toggle };
}

export type FollowControl = ReturnType<typeof useFollow>;
