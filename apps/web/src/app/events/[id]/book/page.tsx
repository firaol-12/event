import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/booking/booking-flow";
import { RequireAuth } from "@/components/auth/require-auth";
import { events, getEvent } from "@/lib/data";

export const metadata: Metadata = { title: "Book tickets" };

export function generateStaticParams() {
  return events.filter((e) => e.status === "published").map((e) => ({ id: e.id }));
}

export default async function BookPage({ params }: PageProps<"/events/[id]/book">) {
  const { id } = await params;
  const event = getEvent(id);
  if (!event || event.status !== "published") notFound();
  return (
    <RequireAuth>
      <BookingFlow event={event} />
    </RequireAuth>
  );
}
