import type { Metadata } from "next";
import { EditEvent } from "@/components/dashboard/edit-event";
export const metadata: Metadata = { title: "Edit event" };
export default async function EditEventPage({ params }: PageProps<"/dashboard/events/[id]/edit">) {
  const { id } = await params;
  return <EditEvent id={id} />;
}
