import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingFlow } from "@/components/booking/booking-flow";
import { RequireAuth } from "@/components/auth/require-auth";
import { PageSkeleton } from "@/components/ui/skeletons";
import { getEvent } from "@/lib/server-data";

export const metadata: Metadata = { title: "Book tickets" };

export default function BookPage({ params }: PageProps<"/events/[id]/book">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookContent params={params} />
    </Suspense>
  );
}

async function BookContent({ params }: Pick<PageProps<"/events/[id]/book">, "params">) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event || event.status !== "published") notFound();
  return (
    <RequireAuth>
      <BookingFlow event={event} />
    </RequireAuth>
  );
}
