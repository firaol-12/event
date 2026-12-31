import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/require-auth";
import { TicketList } from "@/components/booking/ticket-list";

export const metadata: Metadata = { title: "My tickets" };

export default function TicketsPage() {
  return (
    <RequireAuth>
      <Suspense>
        <TicketList />
      </Suspense>
    </RequireAuth>
  );
}
