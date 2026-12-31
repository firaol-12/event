"use client";
import { motion } from "motion/react";
import { ClipboardCheck, QrCode, Search, Timer } from "lucide-react";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { useT } from "@/lib/i18n";
import type { MessageKey } from "@/lib/i18n/messages";

const steps: { icon: React.ElementType; title: MessageKey; text: MessageKey; tint: string }[] = [
  { icon: Search, title: "how.s1t", text: "how.s1", tint: "bg-primary/10 text-primary" },
  { icon: ClipboardCheck, title: "how.s2t", text: "how.s2", tint: "bg-sky/10 text-sky" },
  { icon: Timer, title: "how.s3t", text: "how.s3", tint: "bg-accent/10 text-accent" },
  { icon: QrCode, title: "how.s4t", text: "how.s4", tint: "bg-green-500/10 text-green-600 dark:text-green-400" },
];

export function HowItWorks() {
  const t = useT();
  return (
    <section className="mx-auto mt-24 max-w-6xl px-6" id="how">
      <div className="mx-auto max-w-xl text-center">
        <span className="text-sm font-semibold text-accent">{t("how.kicker")}</span>
        <h2 className="mt-1 font-display text-4xl sm:text-5xl">{t("how.title")}</h2>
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
              <h3 className="font-display text-2xl leading-tight">{t(s.title)}</h3>
              <p className="mt-2 text-sm text-muted">{t(s.text)}</p>
            </TicketFrame>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
