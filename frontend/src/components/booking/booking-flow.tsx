"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CalendarDays, CreditCard, Loader2, MapPin, Minus, Plus, ShieldCheck, Timer } from "lucide-react";
import { MAX_TICKETS_PER_BOOKING, bookingSchema, type BookingView, type CheckoutResult, type EventItem, type PaymentProvider } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { api, ApiRequestError } from "@/lib/api";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

type Step = "quantity" | "pay" | "redirecting" | "expired";

export function BookingFlow({ event }: { event: EventItem }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [step, setStep] = useState<Step>("quantity");
  const [booking, setBooking] = useState<BookingView | null>(null);
  const [provider, setProvider] = useState<Exclude<PaymentProvider, "free">>(event.currency === "ETB" ? "chapa" : "stripe");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const free = event.price === 0;
  const max = Math.min(MAX_TICKETS_PER_BOOKING, event.seatsLeft);
  const total = event.price * qty;

  const fail = (err: unknown) => {
    setBusy(false);
    if (err instanceof ApiRequestError && err.errorCode === "HOLD_EXPIRED") return setStep("expired");
    setError(err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again.");
  };

  // The API locks the event row and holds the seats for 10 minutes
  async function hold() {
    const parsed = bookingSchema.safeParse({ eventId: event.id, quantity: qty });
    if (!parsed.success) return;
    setError(null);
    setBusy(true);
    try {
      setBooking(await api<BookingView>("/bookings", { method: "POST", json: parsed.data }));
      setStep("pay");
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  // Free: confirmed at once. Paid: we go to the provider's checkout, and the provider's webhook
  // to our server confirms the booking. This page never marks anything as paid.
  async function pay() {
    if (!booking) return;
    setError(null);
    setBusy(true);
    try {
      const res = await api<CheckoutResult>(`/bookings/${booking.id}/checkout`, { method: "POST", json: free ? {} : { provider } });
      if (res.redirectUrl) {
        setStep("redirecting");
        window.location.assign(res.redirectUrl);
      } else {
        router.push(`/tickets?new=${booking.id}`);
      }
    } catch (err) {
      fail(err);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-28 sm:px-6">
      <Link href={`/events/${event.id}`} className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Back to event
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <TicketFrame
          topHeight={72}
          top={<div className="flex h-full items-center bg-primary/10 px-6 sm:px-8"><Stepper step={step} free={free} /></div>}
          bodyClassName="p-6 pt-2 sm:p-8 sm:pt-2"
        >
          {error && <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
          <AnimatePresence mode="wait">
            {step === "quantity" && (
              <motion.div key="q" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h1 className="mt-6 font-display text-3xl">How many tickets?</h1>
                <p className="mt-1 text-sm text-muted">
                  {event.seatsLeft} seats left · up to {max} per booking
                  {event.minAge > 0 && ` · every guest must be ${event.minAge}+`}
                </p>
                <div className="mt-6 flex items-center gap-5">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="grid size-12 place-items-center rounded-full border border-line hover:bg-surface-2 disabled:opacity-40" aria-label="Fewer tickets">
                    <Minus className="size-4" />
                  </button>
                  <motion.span key={qty} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-10 text-center text-4xl font-extrabold tabular-nums" aria-live="polite">
                    {qty}
                  </motion.span>
                  <button onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} className="grid size-12 place-items-center rounded-full border border-line hover:bg-surface-2 disabled:opacity-40" aria-label="More tickets">
                    <Plus className="size-4" />
                  </button>
                </div>
                {event.requirements.length > 0 && (
                  <div className="mt-6 rounded-2xl bg-surface-2 p-4 text-sm">
                    <p className="font-semibold">Before you go</p>
                    <ul className="mt-1 list-inside list-disc text-muted">
                      {event.requirements.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  </div>
                )}
                <Button onClick={hold} size="lg" className="mt-8 w-full" disabled={max < 1 || busy}>
                  <Timer className="size-4" /> Hold {qty} {qty === 1 ? "seat" : "seats"} for 10 minutes
                </Button>
              </motion.div>
            )}

            {step === "pay" && booking && (
              <motion.div key="p" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <HoldTimer booking={booking} onExpire={() => setStep("expired")} />
                {free ? (
                  <>
                    <h1 className="mt-6 font-display text-3xl">Confirm your free spot</h1>
                    <p className="mt-1 text-sm text-muted">This event is free, so there is nothing to pay.</p>
                  </>
                ) : (
                  <>
                    <h1 className="mt-6 font-display text-3xl">Choose how to pay</h1>
                    <p className="mt-1 text-sm text-muted">Test mode. No real money is charged.</p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment provider">
                      <ProviderCard id="chapa" selected={provider === "chapa"} onSelect={() => setProvider("chapa")} title="Chapa" text="telebirr, CBE Birr, M-Pesa and local cards" color="bg-[#7dc400]" />
                      <ProviderCard id="stripe" selected={provider === "stripe"} onSelect={() => setProvider("stripe")} title="Stripe" text="Visa, Mastercard and international cards" color="bg-[#635bff]" />
                    </div>
                  </>
                )}
                <Button onClick={pay} size="lg" variant="accent" className="mt-8 w-full" disabled={busy}>
                  {free ? "Confirm booking" : <><CreditCard className="size-4" /> Pay {formatPrice(total, event.currency)} with {provider === "chapa" ? "Chapa" : "Stripe"}</>}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
                  <ShieldCheck className="size-3.5" /> Your booking is confirmed only after the payment provider notifies our server.
                </p>
              </motion.div>
            )}

            {step === "redirecting" && (
              <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid place-items-center py-20 text-center">
                <Loader2 className="size-10 animate-spin text-primary" />
                <p className="mt-4 font-semibold">Redirecting to {provider === "chapa" ? "Chapa" : "Stripe"} checkout…</p>
                <p className="mt-1 text-sm text-muted">Waiting for payment confirmation</p>
              </motion.div>
            )}

            {step === "expired" && (
              <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-14 text-center">
                <Timer className="mx-auto size-10 text-accent" />
                <h1 className="mt-4 text-xl font-bold">Your hold expired</h1>
                <p className="mt-1 text-sm text-muted">The seats went back on sale. You can try again.</p>
                <Button className="mt-6" onClick={() => { setBooking(null); setError(null); setStep("quantity"); }}>Start again</Button>
              </motion.div>
            )}
          </AnimatePresence>
        </TicketFrame>

        <aside className="h-fit lg:sticky lg:top-28">
          <TicketFrame topHeight={160} top={<Image src={event.coverUrl} alt="" fill sizes="380px" className="object-cover" />} bodyClassName="p-6 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Your order</p>
            <h2 className="mt-1 font-display text-2xl leading-tight">{event.title}</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted"><CalendarDays className="size-4" /> {formatLongDate(event.startsAt)}, {formatTime(event.startsAt)}</p>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted"><MapPin className="size-4" /> {event.location.venue}</p>
            <div className="my-5 h-px bg-line" />
            <div className="flex justify-between text-sm"><span className="text-muted">{qty} × {formatPrice(event.price, event.currency)}</span><span>{formatPrice(total, event.currency)}</span></div>
            <div className="mt-2 flex justify-between text-sm"><span className="text-muted">Service fee</span><span>0 {event.currency}</span></div>
            <div className="mt-4 flex justify-between text-lg font-extrabold"><span>Total</span><span>{formatPrice(total, event.currency)}</span></div>
          </TicketFrame>
        </aside>
      </div>
    </div>
  );
}

function Stepper({ step, free }: { step: Step; free: boolean }) {
  const steps = ["Tickets", free ? "Confirm" : "Payment", "Ticket"];
  const idx = step === "quantity" ? 0 : step === "redirecting" ? 2 : 1;
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold">
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2">
          <span className={cn("grid size-6 place-items-center rounded-full transition", i <= idx ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted")}>{i + 1}</span>
          <span className={i <= idx ? "" : "text-muted"}>{s}</span>
          {i < steps.length - 1 && <span className={cn("h-0.5 flex-1 rounded-full", i < idx ? "bg-primary" : "bg-line")} />}
        </li>
      ))}
    </ol>
  );
}

function ProviderCard({ id, selected, onSelect, title, text, color }: { id: string; selected: boolean; onSelect: () => void; title: string; text: string; color: string }) {
  return (
    // Small horizontal ticket: logo stub on the left, notches where the tear line is
    <button
      role="radio"
      aria-checked={selected}
      id={`pay-${id}`}
      onClick={onSelect}
      className={cn(
        "flex items-stretch rounded-2xl border-2 text-left transition ticket-h [--cut:68px] [--r:9px]",
        selected ? "border-primary bg-primary/5" : "border-line bg-surface hover:border-fg/30",
      )}
    >
      <span className="grid w-[66px] shrink-0 place-items-center">
        <span className={cn("grid size-10 place-items-center rounded-xl text-sm font-black text-white", color)}>{title[0]}</span>
      </span>
      <span className="my-3 border-l-2 border-dashed border-line" aria-hidden />
      <span className="p-4">
        <span className="block font-semibold">{title} <span className="ml-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">TEST</span></span>
        <span className="text-xs text-muted">{text}</span>
      </span>
    </button>
  );
}

function HoldTimer({ booking, onExpire }: { booking: BookingView; onExpire: () => void }) {
  const end = new Date(booking.holdExpiresAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, end - now);
  const total = end - new Date(booking.createdAt).getTime();

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left === 0) onExpire();
  }, [left, onExpire]);

  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const urgent = left < 120_000;

  return (
    <div className={cn("mt-6 flex items-center gap-4 rounded-2xl p-4", urgent ? "bg-accent/10" : "bg-primary/10")} role="timer" aria-live="off">
      <Timer className={cn("size-6", urgent ? "text-accent" : "text-primary")} />
      <div className="flex-1">
        <p className="text-sm font-semibold">Seats held for you</p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fg/10">
          <div className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", urgent ? "bg-accent" : "bg-primary")} style={{ width: `${(left / total) * 100}%` }} />
        </div>
      </div>
      <span className={cn("text-2xl font-extrabold tabular-nums", urgent && "text-accent")}>{mm}:{ss}</span>
    </div>
  );
}
