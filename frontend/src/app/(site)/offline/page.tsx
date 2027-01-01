import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";
import { TicketFrame } from "@/components/ui/ticket-frame";
export const metadata: Metadata = { title: "You&apos;re offline" };
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-32">
      <TicketFrame
        topHeight={100}
        top={<div className="grid h-full place-items-center bg-surface-2"><WifiOff className="size-10 text-muted" /></div>}
        bodyClassName="p-7 pt-5 text-center"
      >
        <h1 className="font-display text-3xl">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-muted">
          Check your connection and try again. Pages you visited before are still available.
        </p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-fg">
          Back to home
        </Link>
      </TicketFrame>
    </div>
  );
}
