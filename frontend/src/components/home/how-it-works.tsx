"use client";
import { motion } from "motion/react";
import { QrCode, Rotate3d, Search, Timer } from "lucide-react";
import { TicketFrame } from "@/components/ui/ticket-frame";

const steps = [
  { icon: Search, title: "Discover", text: "Search by name, city, date, or just describe what you feel like doing.", tint: "bg-primary/10 text-primary" },
  { icon: Rotate3d, title: "Look around in 360°", text: "Drag to look around the venue and tap hotspots to see the stage, entrance and seating.", tint: "bg-sky/10 text-sky" },
  { icon: Timer, title: "Hold your seats", text: "Seats are held for 10 minutes while you pay with Stripe or Chapa. Free events skip payment.", tint: "bg-accent/10 text-accent" },
  { icon: QrCode, title: "Show your QR", text: "Your ticket arrives by email. The organizer scans it at the door.", tint: "bg-green-500/10 text-green-600 dark:text-green-400" },
];

export function HowItWorks() {
  return (
    <section className="mx-auto mt-24 max-w-6xl px-6" id="how">
      <div className="mx-auto max-w-xl text-center">
        <span className="text-sm font-semibold text-accent">How it works</span>
        <h2 className="mt-1 font-display text-4xl sm:text-5xl">From idea to the front row in four steps</h2>
      </div>
      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
          >
            <TicketFrame
              topHeight={84}
              top={
                <div className={`flex h-full items-center justify-between px-5 ${s.tint}`}>
                  <span className="grid size-11 place-items-center rounded-xl bg-surface"><s.icon className="size-5" /></span>
                  <span className="font-display text-4xl opacity-60">{String(i + 1).padStart(2, "0")}</span>
                </div>
              }
            >
              <h3 className="font-display text-2xl leading-tight">{s.title}</h3>
              <p className="mt-2 text-sm text-muted">{s.text}</p>
            </TicketFrame>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
