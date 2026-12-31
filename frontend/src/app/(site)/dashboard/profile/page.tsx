import type { Metadata } from "next";
import { OrganizerProfileForm } from "@/components/dashboard/profile-form";
export const metadata: Metadata = { title: "Organizer profile" };
export default function OrganizerProfilePage() {
  return <OrganizerProfileForm />;
}
