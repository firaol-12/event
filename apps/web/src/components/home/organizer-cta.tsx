import Image from "next/image";
import { BadgeCheck, LayoutDashboard, ScanLine } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { img } from "@/lib/data";

export function OrganizerCta() {
  return (
    <section className="mx-auto mt-24 max-w-6xl px-3 sm:px-6">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-neutral-950 text-white">
        <Image src={img("1470229722913-7c0e2dbbafd3", 1600)} alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/80 to-transparent" />
        <div className="relative max-w-xl p-8 sm:p-14">
          <span className="text-sm font-semibold text-[#ff8a73]">For organizers</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Your own private portal to run every event</h2>
          <ul className="mt-6 space-y-3 text-sm text-white/80">
            <li className="flex gap-3"><LayoutDashboard className="size-5 text-[#9b82ff]" /> Create events, upload 360° photos and track sales live</li>
            <li className="flex gap-3"><ScanLine className="size-5 text-[#9b82ff]" /> Scan QR tickets at the door from your phone</li>
            <li className="flex gap-3"><BadgeCheck className="size-5 text-[#9b82ff]" /> Get verified after a quick review by our team</li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/register?type=organizer" variant="accent">Become an organizer</LinkButton>
            <LinkButton href="/login" className="border border-white/30 bg-transparent text-white hover:bg-white/10">
              Try the demo portal
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}
