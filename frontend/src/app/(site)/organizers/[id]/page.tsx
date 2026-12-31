import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { OrganizerEvents } from "@/components/organizers/organizer-events";
import { PageSkeleton } from "@/components/ui/skeletons";
import { getOrganizer, getOrganizerEvents } from "@/lib/server-data";
import { compactNumber } from "@/lib/format";


export async function generateMetadata({ params }: PageProps<"/organizers/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getOrganizer(id))?.name ?? "Organizer not found" };
}

export default function OrganizerPage({ params }: PageProps<"/organizers/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrganizerContent params={params} />
    </Suspense>
  );
}

async function OrganizerContent({ params }: Pick<PageProps<"/organizers/[id]">, "params">) {
  const { id } = await params;
  const o = await getOrganizer(id);
  if (!o || o.status !== "approved") notFound();
  const evs = await getOrganizerEvents(o.id);

  return (
    <div className="mx-auto max-w-6xl px-3 pt-24 sm:px-6">
      <div className="relative h-56 overflow-hidden rounded-[2rem] sm:h-72">
        <Image src={o.coverUrl} alt="" fill priority sizes="1152px" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      </div>
      <div className="-mt-16 flex flex-col items-center text-center">
        <Avatar src={o.avatarUrl} alt={o.name} size={120} ring />
        <h1 className="mt-3 flex items-center gap-2 text-3xl font-extrabold tracking-tight">
          {o.name} {o.verified && <BadgeCheck className="size-6 text-sky" aria-label="Verified" />}
        </h1>
        <p className="text-muted">@{o.handle}</p>
        <p className="mt-3 max-w-lg">{o.bio}</p>
        <p className="mt-2 flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" /> {o.city}</p>
        <p className="mt-3 text-sm">
          <b>{compactNumber(o.followers)}</b> followers · <b>{evs.length}</b> events
        </p>
        <div className="mt-5 flex gap-2">
          <button className="h-11 rounded-full bg-accent px-6 text-sm font-semibold text-white hover:brightness-110">Follow</button>
          <button className="h-11 rounded-full bg-surface px-6 text-sm font-semibold hover:bg-surface-2">Message</button>
        </div>
      </div>
      <OrganizerEvents events={evs} />
    </div>
  );
}
