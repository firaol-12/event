import { Suspense } from "react";
import { Hero } from "@/components/home/hero";
import { FeatureStrip } from "@/components/home/feature-strip";
import { EventWall } from "@/components/home/event-wall";
import { TrendingFeed } from "@/components/home/trending-feed";
import { HowItWorks } from "@/components/home/how-it-works";
import { OrganizerCta } from "@/components/home/organizer-cta";
import { SectionSkeleton } from "@/components/ui/skeletons";
import { getEvents, getUpcomingEvents } from "@/lib/server-data";

export default function Home() {
  return (
    <>
      <Hero />
      <FeatureStrip />
      <Suspense fallback={<SectionSkeleton className="h-[560px]" />}>
        <Wall />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <Trending />
      </Suspense>
      <HowItWorks />
      <OrganizerCta />
    </>
  );
}

async function Wall() {
  return <EventWall events={await getEvents()} />;
}

async function Trending() {
  return <TrendingFeed events={await getUpcomingEvents()} />;
}
