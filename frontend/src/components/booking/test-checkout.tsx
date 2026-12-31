"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, FlaskConical, Loader2 } from "lucide-react";
import type { BookingView } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Stand-in for the Stripe/Chapa hosted page when the API runs without payment keys.
 * "Pay" asks the API to run the same confirmation the real webhooks run.
 */
export function TestCheckout() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("booking") ?? "";
  const provider = params.get("provider") === "chapa" ? "Chapa" : "Stripe";
  const [booking, setBooking] = useState<BookingView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!id) return;
    api<BookingView>(`/bookings/${encodeURIComponent(id)}`)
      .then(setBooking)
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : "Could not load the booking"));
  }, [id]);

  async function pay() {
    setPaying(true);
    setError(null);
    try {
      await api("/payments/test/complete", { method: "POST", json: { bookingId: id } });
      router.push(`/tickets?new=${id}`);
    } catch (err) {
      setPaying(false);
      setError(err instanceof ApiRequestError ? err.message : "Payment failed");
    }
  }

  return (
    <div className="mx-auto mt-32 max-w-md px-4">
      <div className="rounded-[2rem] bg-surface p-8 shadow-sm">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
          <FlaskConical className="size-4" /> Test checkout · no real money
        </p>
        <h1 className="mt-3 text-2xl font-bold">Pay with {provider}</h1>
        <p className="mt-1 text-sm text-muted">The API has no {provider} keys, so this page stands in for {provider}&apos;s checkout.</p>
        {booking ? (
          <div className="mt-6 rounded-2xl bg-surface-2 p-4 text-sm">
            <p className="font-semibold">{booking.event.title}</p>
            <p className="mt-1 text-muted">{booking.quantity} × ticket</p>
            <p className="mt-3 text-lg font-extrabold">{formatPrice(booking.amount, booking.currency)}</p>
          </div>
        ) : (
          !error && <Loader2 className="mx-auto mt-8 size-6 animate-spin text-muted" />
        )}
        {error && <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
        <Button
          size="lg"
          variant="accent"
          className={cn("mt-6 w-full", !booking && "opacity-50")}
          disabled={!booking || paying || booking.status !== "held"}
          onClick={pay}
        >
          {paying ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />} Pay (test)
        </Button>
        {booking && (
          <Link href={`/events/${booking.eventId}/book`} className="mt-4 block text-center text-sm text-muted hover:text-fg">
            Cancel and go back
          </Link>
        )}
      </div>
    </div>
  );
}
