"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, BadgeCheck, CalendarDays, MapPin, X } from "lucide-react";
import { useFollow, type FollowControl } from "@/lib/use-follow";
import type { EventItem, Organizer } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { compactNumber, formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Slide-over that opens when the user taps an organizer's round avatar.
 * The avatar morphs (shared layoutId) from the event page into the sheet header,
 * then the organizer's upcoming and past events cascade in.
 */
export function OrganizerSheet({
  organizer,
  events,
  open,
  onClose,
  layoutId,
  follow: shared,
}: {
  organizer: Organizer;
  events: EventItem[];
  open: boolean;
  onClose: () => void;
  layoutId: string;
  /** Pass the parent's follow state so both places show the same thing */
  follow?: FollowControl;
}) {
  const own = useFollow(organizer.id, organizer.followers);
  const follow = shared ?? own;
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const closeRef = useRef<HTMLButtonElement>(null);
  const upcoming = events.filter((e) => e.status === "published");
  const past = events.filter((e) => e.status === "completed");
  const list = tab === "upcoming" ? upcoming : past;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={`${organizer.name} profile`}>
          <motion.button
            aria-label="Close profile"
            tabIndex={-1}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto bg-surface shadow-2xl sm:m-3 sm:rounded-[2rem]"
          >
            <div className="relative h-36 shrink-0">
              <Image src={organizer.coverUrl} alt="" fill sizes="448px" className="object-cover sm:rounded-t-[2rem]" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
              <button
                ref={closeRef}
                onClick={onClose}
                className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-black/40 text-white hover:bg-black/60"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="-mt-14 flex flex-col items-center px-6 text-center">
              <motion.div layoutId={layoutId} className="relative rounded-full p-[4px]" transition={{ type: "spring", damping: 22, stiffness: 200 }}>
                <span className="story-ring absolute inset-0 animate-spin-slow rounded-full" />
                <span className="relative block rounded-full bg-surface p-[3px]">
                  <Image src={organizer.avatarUrl} alt={organizer.name} width={104} height={104} className="size-[104px] rounded-full object-cover" />
                </span>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <h2 className="mt-3 flex items-center justify-center gap-1.5 text-xl font-bold">
                  {organizer.name}
                  {organizer.verified && <BadgeCheck className="size-5 text-sky" aria-label="Verified organizer" />}
                </h2>
                <p className="text-sm text-muted">@{organizer.handle}</p>
                <p className="mt-3 text-sm">{organizer.bio}</p>
                <p className="mt-2 flex items-center justify-center gap-1 text-xs text-muted">
                  <MapPin className="size-3.5" /> {organizer.city}
                </p>
              </motion.div>

              <motion.dl
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22 }}
                className="mt-5 grid w-full grid-cols-3 rounded-2xl bg-surface-2 py-3"
              >
                {[
                  [compactNumber(follow.followers), "Followers"],
                  [String(events.length), "Events"],
                  [String(upcoming.length), "Upcoming"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dd className="text-lg font-bold">{v}</dd>
                    <dt className="text-xs text-muted">{l}</dt>
                  </div>
                ))}
              </motion.dl>

              <div className="mt-5 flex w-full gap-2">
                {!follow.own && (
                  <button
                    onClick={follow.toggle}
                    disabled={follow.busy}
                    aria-pressed={follow.following}
                    className={follow.following ? "h-11 flex-1 rounded-full bg-surface-2 text-sm font-semibold hover:bg-line" : "h-11 flex-1 rounded-full bg-accent text-sm font-semibold text-white hover:brightness-110"}
                  >
                    {follow.following ? "Following" : "Follow"}
                  </button>
                )}
                <LinkButton href={`/organizers/${organizer.id}`} variant="outline" className="flex-1" onNavigate={onClose}>
                  Full profile <ArrowUpRight className="size-4" />
                </LinkButton>
              </div>
            </div>

            <div className="sticky top-0 z-10 mt-6 flex gap-6 border-b border-line bg-surface px-6" role="tablist">
              {(["upcoming", "past"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn("relative py-3 text-sm font-semibold capitalize", tab === t ? "text-fg" : "text-muted")}
                >
                  {t === "upcoming" ? `Upcoming (${upcoming.length})` : `Past events (${past.length})`}
                  {tab === t && <motion.span layoutId="org-tab" className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-fg" />}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 p-6">
              {list.length === 0 && <p className="col-span-2 py-8 text-center text-sm text-muted">Nothing here yet.</p>}
              {list.map((e, i) => (
                <motion.div
                  key={`${tab}-${e.id}`}
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.35 }}
                >
                  <Link href={`/events/${e.id}`} onNavigate={onClose} className="group block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-surface-2">
                      <Image src={e.coverUrl} alt={e.title} fill sizes="200px" className="object-cover transition duration-500 group-hover:scale-105" />
                      <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-neutral-900">
                        {e.status === "completed" ? "Ended" : formatPrice(e.price, e.currency)}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-1 text-sm font-semibold group-hover:text-primary">{e.title}</p>
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <CalendarDays className="size-3" /> {formatDate(e.startsAt)}
                    </p>
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
