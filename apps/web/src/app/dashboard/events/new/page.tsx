import type { Metadata } from "next";
import { EventForm } from "@/components/dashboard/event-form";

export const metadata: Metadata = { title: "Create event" };

export default function NewEventPage() {
  return <EventForm />;
}
