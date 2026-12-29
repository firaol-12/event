import { Hero } from "@/components/home/hero";
import { FeatureStrip } from "@/components/home/feature-strip";
import { EventWall } from "@/components/home/event-wall";
import { TrendingFeed } from "@/components/home/trending-feed";
import { HowItWorks } from "@/components/home/how-it-works";
import { OrganizerCta } from "@/components/home/organizer-cta";

export default function Home() {
  return (
    <>
      <Hero />
      <FeatureStrip />
      <EventWall />
      <TrendingFeed />
      <HowItWorks />
      <OrganizerCta />
    </>
  );
}
