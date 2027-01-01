import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SectionSkeleton } from "@/components/ui/skeletons";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { getEvents, getOrganizers } from "@/lib/server-data";
import { compactNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Organizers" };

export default function OrganizersPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-28">
      <span className="text-sm font-semibold text-primary">Organizers</span>
      <h1 className="mt-1 font-display text-4xl sm:text-5xl">The people behind the events</h1>
      <p className="mt-2 text-muted">Every organizer is reviewed by our team before they can sell tickets.</p>
      <Suspense fallback={<SectionSkeleton className="mt-10 h-96" />}>
        <OrganizerGrid />
      </Suspense>
    </div>
  );
}

async function OrganizerGrid() {
  const [list, events] = await Promise.all([getOrganizers(), getEvents()]);
  return (
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((o) => {
          const evs = events.filter((e) => e.organizerId === o.id);
          return (
            <Link key={o.id} href={`/organizers/${o.id}`} className="group block transition hover:-translate-y-1">
              <TicketFrame
                topHeight={150}
                top={
                  <>
                    <Image src={o.coverUrl} alt="" fill sizes="(max-width: 640px) 90vw, 380px" className="object-cover transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <span className="absolute bottom-3 left-4 flex items-center gap-2 text-white">
                      <Avatar src={o.avatarUrl} name={o.name} size={52} ring />
                      <span className="flex items-center gap-1 text-xs font-semibold"><MapPin className="size-3.5" /> {o.city}</span>
                    </span>
                  </>
                }
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">@{o.handle}</p>
                <h2 className="mt-1 flex items-center gap-1.5 font-display text-2xl leading-tight group-hover:text-primary">
                  {o.name} {o.verified && <BadgeCheck className="size-5 shrink-0 text-sky" aria-label="Verified" />}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{o.bio}</p>
                <div className="mt-4 grid grid-cols-4 gap-1.5">
                  {evs.slice(0, 4).map((e) => (
                    <div key={e.id} className="relative aspect-square overflow-hidden rounded-lg">
                      <Image src={e.coverUrl} alt="" fill sizes="80px" className="object-cover" />
                    </div>
                  ))}
                </div>
                <div className="mt-auto flex items-center gap-4 pt-4 text-sm text-muted">
                  <span><b className="text-fg">{compactNumber(o.followers)}</b> followers</span>
                  <span><b className="text-fg">{evs.length}</b> events</span>
                  <span className="ml-auto text-sm font-medium text-fg underline underline-offset-4">View Profile</span>
                </div>
              </TicketFrame>
            </Link>
          );
        })}
      </div>
  );
}
