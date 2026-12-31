import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import type { EventItem } from "@eventsphere/shared";
import { LinkButton } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/data";
import { formatDate, formatPrice } from "@/lib/format";

// Tilted columns of event cards that scroll up and down forever (r.jpeg style).
// Pure CSS animation, so it costs nothing on the main thread. Hover pauses it.
export function EventWall({ events }: { events: EventItem[] }) {
  const pool = events;
  const cols = [0, 1, 2, 3, 4].map((c) => pool.filter((_, i) => i % 5 === c));

  return (
    <section className="mt-24 w-full">
      {/* Full-bleed band; the text column stays aligned with the page content */}
      <div className="relative grid w-full overflow-hidden bg-surface lg:grid-cols-[1fr_1.1fr]">
        <div className="relative z-10 flex flex-col justify-center gap-6 p-8 sm:p-12 lg:pl-[max(3rem,calc((100vw-72rem)/2+1.5rem))]">
          <span className="text-sm font-semibold text-accent">Explore everything</span>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-[2.6rem] xl:text-5xl">
            Over <span className="text-sky">5,000+</span>{" "}
            <span className="whitespace-nowrap">
              events
              <span className="inline-flex translate-y-1 pl-2 text-sky/60">
                <Play className="size-8 fill-current" />
              </span>
            </span>
            <br />
            available to explore
          </h2>
          <p className="max-w-sm text-muted">
            Music, tech, food, art and culture from verified organizers across Ethiopia. Every event shows the date, age
            limit, requirements, price and live seat count.
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                href={`/events?category=${c.id}`}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
              >
                {c.emoji} {c.label}
              </Link>
            ))}
          </div>
          <div>
            <LinkButton href="/events" variant="accent">
              Browse all events <ArrowRight className="size-4" />
            </LinkButton>
          </div>
        </div>

        <div className="marquee-group fade-y relative h-[520px] overflow-hidden sm:h-[640px]" aria-hidden>
          <div className="absolute -inset-x-20 -inset-y-32 grid rotate-[-12deg] grid-cols-3 gap-4 sm:grid-cols-4 2xl:grid-cols-5">
            {cols.map((col, ci) => (
              <div
                key={ci}
                className={`marquee-col flex flex-col ${ci % 2 ? "animate-scroll-down" : "animate-scroll-up"} ${ci === 3 ? "hidden sm:flex" : ""} ${ci === 4 ? "hidden 2xl:flex" : ""}`}
                style={{ "--duration": `${34 + (ci % 4) * 7}s` } as React.CSSProperties}
              >
                {[...col, ...col].map((e, i) => (
                  <WallCard key={`${e.id}-${i}`} e={e} />
                ))}
              </div>
            ))}
          </div>
          {/* soft side fades like the reference */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-surface to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-surface to-transparent" />
        </div>
      </div>
    </section>
  );
}

function WallCard({ e }: { e: EventItem }) {
  return (
    <Link
      href={`/events/${e.id}`}
      tabIndex={-1}
      className="group relative mb-4 block overflow-hidden rounded-3xl bg-surface-2 shadow-md"
      style={{ aspectRatio: `1 / ${Math.min(e.aspect, 1.4)}` }}
    >
      <Image
        src={e.coverUrl}
        alt=""
        fill
        sizes="220px"
        className="object-cover transition duration-500 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
      <div className="absolute inset-x-3 bottom-3 translate-y-2 text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
        <p className="line-clamp-1 text-sm font-semibold">{e.title}</p>
        <p className="text-xs opacity-80">
          {formatDate(e.startsAt)} · {formatPrice(e.price, e.currency)}
        </p>
      </div>
    </Link>
  );
}
