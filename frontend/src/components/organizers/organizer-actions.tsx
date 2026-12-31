"use client";
import { compactNumber } from "@/lib/format";
import { useFollow } from "@/lib/use-follow";
import { cn } from "@/lib/cn";
import { MessageButton } from "./message-dialog";
/** Follower count, Follow and Message on the organizer's public page. */
export function OrganizerActions({ organizerId, organizerName, followers, events }: { organizerId: string; organizerName: string; followers: number; events: number }) {
  const f = useFollow(organizerId, followers);
  return (
    <>
      <p className="mt-3 text-sm">
        <b>{compactNumber(f.followers)}</b> followers · <b>{events}</b> events
      </p>
      {!f.own && (
        <div className="mt-5 flex gap-2">
          <button
            onClick={f.toggle}
            disabled={f.busy}
            aria-pressed={f.following}
            className={cn("h-11 rounded-full px-6 text-sm font-semibold transition", f.following ? "bg-surface hover:bg-surface-2" : "bg-accent text-white hover:brightness-110")}
          >
            {f.following ? "Following" : "Follow"}
          </button>
          <MessageButton organizerId={organizerId} organizerName={organizerName} className="h-11 rounded-full bg-surface px-6 text-sm font-semibold hover:bg-surface-2" />
        </div>
      )}
    </>
  );
}
