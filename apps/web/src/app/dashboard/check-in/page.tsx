import type { Metadata } from "next";
import { CheckIn } from "@/components/dashboard/check-in";

export const metadata: Metadata = { title: "Ticket check-in" };

export default function CheckInPage() {
  return <CheckIn />;
}
