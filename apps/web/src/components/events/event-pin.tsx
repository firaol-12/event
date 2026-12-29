"use client";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { CalendarDays, Rotate3d } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { Avatar } from "@/components/ui/avatar";
import { getOrganizer } from "@/lib/data";
import { formatDate, formatPrice, formatTime, seatsLabel } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Pinterest-style card for masonry grids. */
export function EventPin({ event, index = 0, showOrganizer = true }: { event: EventItem; index?: number; showOrganizer?: boolean }) {
  const org = getOrganizer(event.organizerId);
  const has360 = event.media.some((m) => m.type === "panorama");
  const low = event.seatsLeft > 0 && event.seatsLeft <= 10;
  const soldOut = event.seatsLeft === 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: (index % 6) * 0.05 }}
      className="mb-5 break-inside-avoid"
    >
      <Link href={`/events/${event.id}`} className="group block" prefetch={false}>
        <div
          className="relative overflow-hidden rounded-3xl bg-surface-2"
          style={{ aspectRatio: `1 / ${event.aspect}` }}
        >
          <Image
            src={event.coverUrl}
            alt={event.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/30" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-neutral-900 backdrop-blur">
              {formatPrice(event.price, event.currency)}
            </span>
            {has360 && (
              <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-xs font-semibold text-white backdrop-blur">
                <Rotate3d className="size-3" /> 360°
              </span>
            )}
          </div>
          {event.minAge > 0 && (
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-1 text-xs font-semibold text-white">
              {event.minAge}+
            </span>
          )}
          <span
            className={cn(
              "absolute bottom-3 right-3 translate-y-2 rounded-full px-4 py-2 text-sm font-semibold opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100",
              soldOut || event.status === "completed" ? "bg-white text-neutral-900" : "bg-accent text-white",
            )}
          >
            {event.status === "completed" ? "View" : soldOut ? "Join waitlist" : "Book"}
          </span>
          {(low || soldOut) && event.status !== "completed" && (
            <span className="absolute bottom-3 left-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">
              {seatsLabel(event)}
            </span>
          )}
        </div>
        <div className="px-1 pt-2.5">
          <h3 className="line-clamp-2 font-semibold leading-snug group-hover:text-primary">{event.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <CalendarDays className="size-3.5" /> {formatDate(event.startsAt)} · {formatTime(event.startsAt)} ·{" "}
            {event.location.city}
          </p>
          {showOrganizer && org && (
            <p className="mt-2 flex items-center gap-2 text-xs font-medium">
              <Avatar src={org.avatarUrl} alt="" size={22} /> {org.name}
            </p>
          )}
        </div>
      </Link>
    </motion.article>
  );
}

export function Masonry({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("columns-2 gap-5 sm:columns-3 lg:columns-4", className)}>{children}</div>;
}
