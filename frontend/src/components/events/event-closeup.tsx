"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft, BadgeCheck, CalendarDays, Check, Clock, Heart, IdCard, MapPin, Pause, Play, Rotate3d, Share2, Star, Ticket, Users,
} from "lucide-react";
import type { EventItem, Organizer, Review } from "@eventsphere/shared";
import { EventPin, Masonry } from "./event-pin";
import { OrganizerSheet } from "@/components/organizers/organizer-sheet";
import { VenueTour } from "@/components/venue/venue-tour";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { compactNumber, formatLongDate, formatPrice, formatTime, seatsLabel } from "@/lib/format";
import { api, ApiRequestError } from "@/lib/api";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/cn";

interface Props {
  event: EventItem;
  organizer: Organizer;
  organizerEvents: EventItem[];
  reviews: Review[];
  related: EventItem[];
}

export function EventCloseup({ event, organizer, organizerEvents, reviews, related }: Props) {
  const router = useRouter();
  const [orgOpen, setOrgOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeOrg = useCallback(() => setOrgOpen(false), []);
  const closeTour = useCallback(() => setTourOpen(false), []);

  const panorama = event.media.find((m) => m.type === "panorama");
  const ended = event.status === "completed";
  const soldOut = event.seatsLeft === 0;
  const sold = event.capacity - event.seatsLeft;
  const layoutId = `org-avatar-${organizer.id}`;

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: event.title, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-3 pt-24 sm:px-6">
      <button
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/events"))}
        className="mb-4 hidden size-11 place-items-center rounded-full bg-surface shadow-sm hover:bg-surface-2 lg:grid"
        aria-label="Back"
      >
        <ArrowLeft className="size-5" />
      </button>

      <motion.article
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-surface shadow-xl shadow-black/5 md:grid-cols-2"
      >
        {/* Media: plays like a video pin (slow zoom + progress bar) */}
        <div className="relative min-h-[420px] overflow-hidden bg-neutral-900 md:m-3 md:rounded-[1.6rem]" style={{ aspectRatio: `1 / ${Math.min(event.aspect, 1.45)}` }}>
          <Image
            src={event.coverUrl.replace("w=800", "w=1200")}
            alt={event.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 520px"
            className="animate-ken-burns object-cover"
            style={{ animationPlayState: playing ? "running" : "paused" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

          {panorama && (
            <button
              onClick={() => setTourOpen(true)}
              className="group absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-white"
            >
              <span className="relative grid size-20 place-items-center rounded-full bg-white/20 backdrop-blur-md transition group-hover:scale-110 group-hover:bg-white/30">
                <span className="absolute inset-0 animate-ping rounded-full bg-white/20" />
                <Rotate3d className="size-9" />
              </span>
              <span className="rounded-full bg-black/50 px-3 py-1 text-sm font-semibold backdrop-blur">Explore venue in 360°</span>
            </button>
          )}

          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4 text-white">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="grid size-9 place-items-center rounded-full bg-black/40 backdrop-blur hover:bg-black/60"
              aria-label={playing ? "Pause motion" : "Play motion"}
            >
              {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
            </button>
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full origin-left rounded-full bg-white"
                style={{ animation: "progress 18s linear infinite", animationPlayState: playing ? "running" : "paused" }}
              />
            </div>
            <span className="rounded-full bg-black/40 px-2 py-1 text-xs font-semibold backdrop-blur">{event.location.city}</span>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <button
                onClick={() => setLiked((l) => !l)}
                className="relative grid size-11 place-items-center rounded-full hover:bg-surface-2"
                aria-pressed={liked}
                aria-label="Like"
              >
                <motion.span key={String(liked)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
                  <Heart className={cn("size-5", liked && "fill-accent text-accent")} />
                </motion.span>
              </button>
              <span className="text-sm font-semibold">{compactNumber(sold + (liked ? 1 : 0))}</span>
              <button onClick={share} className="ml-2 grid size-11 place-items-center rounded-full hover:bg-surface-2" aria-label="Share">
                {copied ? <Check className="size-5 text-green-500" /> : <Share2 className="size-5" />}
              </button>
            </div>
            <span className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold capitalize">{event.category}</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight">{event.title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{event.description}</p>

          {/* Organizer: tap the round avatar to see their other events */}
          <div className="mt-6 flex items-center gap-3">
            <button onClick={() => setOrgOpen(true)} className="rounded-full" aria-label={`Open ${organizer.name} profile`}>
              {orgOpen ? (
                <span className="block size-[52px]" />
              ) : (
                <motion.span layoutId={layoutId} className="relative block rounded-full p-[3px]">
                  <span className="story-ring absolute inset-0 animate-spin-slow rounded-full" />
                  <span className="relative block rounded-full bg-surface p-[2px]">
                    <Image src={organizer.avatarUrl} alt="" width={42} height={42} className="size-[42px] rounded-full object-cover" />
                  </span>
                </motion.span>
              )}
            </button>
            <button onClick={() => setOrgOpen(true)} className="min-w-0 flex-1 text-left">
              <p className="flex items-center gap-1 font-semibold hover:underline">
                {organizer.name} {organizer.verified && <BadgeCheck className="size-4 text-sky" />}
              </p>
              <p className="text-xs text-muted">
                {compactNumber(organizer.followers)} followers · {organizerEvents.length} events
              </p>
            </button>
            <button className="rounded-full bg-surface-2 px-4 py-2 text-sm font-semibold hover:bg-line">Follow</button>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <Detail icon={CalendarDays} label="Date" value={formatLongDate(event.startsAt)} wide />
            <Detail icon={Clock} label="Time" value={`${formatTime(event.startsAt)} – ${formatTime(event.endsAt)}`} />
            <Detail icon={IdCard} label="Age limit" value={event.minAge ? `${event.minAge}+` : "All ages"} />
            <Detail icon={MapPin} label="Venue" value={`${event.location.venue}, ${event.location.address}`} wide />
            {event.requirements.length > 0 && <Detail icon={Check} label="Requirements" value={event.requirements.join(" · ")} wide />}
          </dl>

          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="flex items-center gap-1 font-semibold">
                <Users className="size-3.5" /> {seatsLabel(event)}
              </span>
              <span className="text-muted">{event.capacity.toLocaleString("en-US")} capacity</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(sold / event.capacity) * 100}%` }}
                transition={{ duration: 1, delay: 0.3 }}
                className={cn("h-full rounded-full", event.seatsLeft <= 10 ? "bg-accent" : "bg-primary")}
              />
            </div>
          </div>

          <div className="sticky bottom-3 mt-auto pt-6">
            <div className="flex items-center gap-3 rounded-full bg-surface-2 p-2 pl-5">
              <div className="flex-1">
                <p className="text-xs text-muted">Price</p>
                <p className="font-extrabold">{formatPrice(event.price, event.currency)}</p>
              </div>
              {ended ? (
                <span className={buttonClass("outline")}>Event ended</span>
              ) : soldOut ? (
                <span className={buttonClass("outline")} title="Waitlist is planned for a later phase">Sold out</span>
              ) : (
                <Link href={`/events/${event.id}/book`} className={buttonClass("accent")}>
                  <Ticket className="size-4" /> {event.price === 0 ? "Reserve free spot" : "Book tickets"}
                </Link>
              )}
            </div>
          </div>
        </div>
      </motion.article>

      <Reviews eventId={event.id} reviews={reviews} />

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-center text-2xl font-extrabold tracking-tight">More to explore</h2>
          <Masonry className="lg:columns-5">
            {related.map((e, i) => (
              <EventPin key={e.id} event={e} index={i} />
            ))}
          </Masonry>
        </section>
      )}

      <OrganizerSheet organizer={organizer} events={organizerEvents} open={orgOpen} onClose={closeOrg} layoutId={layoutId} />
      {panorama && <VenueTour open={tourOpen} onClose={closeTour} media={panorama} venue={event.location.venue} />}
    </div>
  );
}

function Detail({ icon: Icon, label, value, wide }: { icon: React.ElementType; label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("flex gap-3 rounded-2xl bg-surface-2 p-3", wide && "col-span-2")}>
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <div>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="font-medium">{value}</dd>
      </div>
    </div>
  );
}

function Reviews({ eventId, reviews }: { eventId: string; reviews: Review[] }) {
  const { user } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [list, setList] = useState(reviews);
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;

  return (
    <section className="mx-auto mt-10 max-w-5xl rounded-[2rem] bg-surface p-6 sm:p-8">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">
          {list.length} {list.length === 1 ? "review" : "reviews"}
        </h2>
        {list.length > 0 && (
          <p className="flex items-center gap-1 text-sm font-semibold">
            <Star className="size-4 fill-amber-400 text-amber-400" /> {avg.toFixed(1)}
          </p>
        )}
      </div>
      <ul className="mt-4 space-y-4">
        <AnimatePresence initial={false}>
          {list.map((r) => (
            <motion.li key={r.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex gap-3">
              <Avatar src={r.avatarUrl} alt="" size={36} />
              <div>
                <p className="text-sm">
                  <span className="font-semibold">{r.userName}</span>{" "}
                  <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                </p>
                <p className="text-sm text-muted">{r.comment}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        {list.length === 0 && <li className="text-sm text-muted">No reviews yet.</li>}
      </ul>
      {user ? (
        <form
          className="mt-6 flex items-center gap-2 rounded-full bg-surface-2 p-1.5 pl-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const comment = text.trim().slice(0, 500);
            if (!comment) return;
            setError(null);
            setPosting(true);
            try {
              const review = await api<Review>(`/events/${encodeURIComponent(eventId)}/reviews`, { method: "POST", json: { rating, comment } });
              setList((l) => [review, ...l]);
              setText("");
            } catch (err) {
              setError(err instanceof ApiRequestError ? err.message : "Could not post your review");
            } finally {
              setPosting(false);
            }
          }}
        >
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="bg-transparent text-sm outline-none" aria-label="Rating">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n}★</option>
            ))}
          </select>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a review"
            maxLength={500}
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button className={buttonClass("primary", "sm")} disabled={!text.trim() || posting}>Post</button>
        </form>
      ) : (
        <p className="mt-6 text-sm text-muted">
          <Link href="/login" className="font-semibold text-primary">Sign in</Link> to leave a review. Only guests who booked can post one.
        </p>
      )}
      {error && <p className="mt-2 text-xs text-accent" role="alert">{error}</p>}
    </section>
  );
}
