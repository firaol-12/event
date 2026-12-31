import { Suspense } from "react";
import { Hero } from "@/components/home/hero";
import { HeroSlider } from "@/components/home/hero-slider";
import { FeaturedEvents } from "@/components/home/featured-events";
import { EventCalendar } from "@/components/home/event-calendar";
import { EventWall } from "@/components/home/event-wall";
import { HowItWorks } from "@/components/home/how-it-works";
import { OrganizerCta } from "@/components/home/organizer-cta";
import { SectionSkeleton } from "@/components/ui/skeletons";
import { getEvents, getUpcomingEvents } from "@/lib/server-data";

// Same structure as the reference design: hero with ticket slider, featured list, calendar
export default function Home() {
  return (
    <>
      <Hero>
        <Suspense fallback={<div className="mx-auto h-[480px] w-[min(330px,82vw)] animate-pulse rounded-2xl bg-white/30 md:h-[250px] md:w-[640px] lg:w-[700px]" />}>
          <Slider />
        </Suspense>
      </Hero>
      <Suspense fallback={<SectionSkeleton />}>
        <Featured />
      </Suspense>
      <Suspense fallback={<SectionSkeleton />}>
        <Calendar />
      </Suspense>
      <Suspense fallback={<SectionSkeleton className="h-[560px]" />}>
        <Wall />
      </Suspense>
      <HowItWorks />
      <OrganizerCta />
    </>
  );
}

async function Slider() {
  return <HeroSlider events={(await getUpcomingEvents()).slice(0, 6)} />;
}

async function Featured() {
  return <FeaturedEvents events={(await getUpcomingEvents()).slice(0, 5)} />;
}

async function Calendar() {
  return <EventCalendar events={await getUpcomingEvents()} />;
}

async function Wall() {
  return <EventWall events={await getEvents()} />;
}
