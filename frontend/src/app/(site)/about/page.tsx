import type { Metadata } from "next";
import { Bot, CreditCard, QrCode, ShieldCheck } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { TicketFrame } from "@/components/ui/ticket-frame";

export const metadata: Metadata = { title: "About" };

const blocks = [
  { icon: QrCode, title: "Tickets on your phone", text: "Every booking gets a QR ticket. The organizer scans it at the door, so there is nothing to print." },
  { icon: CreditCard, title: "Fair, safe booking", text: "Seats are held for 10 minutes while you pay. Payments are confirmed by the provider, never by the browser." },
  { icon: Bot, title: "An assistant that acts", text: "Ask in plain words. It searches events, shows your bookings and cancels only after you confirm." },
  { icon: ShieldCheck, title: "Private organizer portals", text: "Each organizer sees only their own events and bookings, enforced in the database." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 pt-28">
      <span className="text-sm font-semibold text-primary">About</span>
      <h1 className="mt-1 font-display text-4xl sm:text-5xl">Events you can explore before you go</h1>
      <p className="mt-4 text-lg text-muted">
        EventSphere is a portfolio project: an event booking platform for Ethiopia with test-mode
        payments through Stripe and Chapa, QR tickets and an AI assistant, with Amharic and Afaan Oromo planned.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {blocks.map((b) => (
          <TicketFrame
            key={b.title}
            topHeight={84}
            top={
              <div className="flex h-full items-center gap-3 bg-primary/10 px-5 text-primary">
                <span className="grid size-11 place-items-center rounded-xl bg-surface"><b.icon className="size-5" /></span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">EventSphere</span>
              </div>
            }
          >
            <h2 className="font-display text-2xl leading-tight">{b.title}</h2>
            <p className="mt-1 text-sm text-muted">{b.text}</p>
          </TicketFrame>
        ))}
      </div>
      <p className="mt-10 text-sm text-muted">Built with Next.js, TypeScript and Tailwind CSS on the front, and NestJS with PostgreSQL behind it.</p>
      <LinkButton href="/events" className="mt-6">Explore events</LinkButton>
    </div>
  );
}
