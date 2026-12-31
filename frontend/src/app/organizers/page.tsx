import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { BadgeCheck, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SectionSkeleton } from "@/components/ui/skeletons";
import { getEvents, getOrganizers } from "@/lib/server-data";
import { compactNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Organizers" };

export default function OrganizersPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-28">
      <span className="text-sm font-semibold text-primary">Organizers</span>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight">The people behind the events</h1>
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
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((o) => {
          const evs = events.filter((e) => e.organizerId === o.id);
          return (
            <Link key={o.id} href={`/organizers/${o.id}`} className="group overflow-hidden rounded-[2rem] bg-surface shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className="relative h-32">
                <Image src={o.coverUrl} alt="" fill sizes="400px" className="object-cover transition duration-700 group-hover:scale-105" />
              </div>
              <div className="-mt-10 px-5 pb-5">
                <Avatar src={o.avatarUrl} alt={o.name} size={72} ring />
                <h2 className="mt-2 flex items-center gap-1 font-bold">
                  {o.name} {o.verified && <BadgeCheck className="size-4 text-sky" />}
                </h2>
                <p className="line-clamp-2 text-sm text-muted">{o.bio}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-muted">
                  <span><b className="text-fg">{compactNumber(o.followers)}</b> followers</span>
                  <span><b className="text-fg">{evs.length}</b> events</span>
                  <span className="ml-auto flex items-center gap-1"><MapPin className="size-3" /> {o.city}</span>
                </div>
                <div className="mt-4 flex gap-1.5">
                  {evs.slice(0, 4).map((e) => (
                    <div key={e.id} className="relative aspect-square flex-1 overflow-hidden rounded-xl">
                      <Image src={e.coverUrl} alt="" fill sizes="80px" className="object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
  );
}
