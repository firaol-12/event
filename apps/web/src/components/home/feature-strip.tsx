"use client";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Megaphone, ScanSearch, Users } from "lucide-react";

// Bottom row of r.jpeg: a live counter plus two feature tiles.
export function FeatureStrip() {
  const [watching, setWatching] = useState(3164);
  useEffect(() => {
    const t = setInterval(() => setWatching((n) => n + Math.floor(Math.random() * 7) - 2), 1800);
    return () => clearInterval(t);
  }, []);

  const items = [
    {
      icon: Users,
      tint: "border border-line text-fg",
      title: watching.toLocaleString("en-US"),
      kicker: "People browsing now",
      live: true,
    },
    { icon: Megaphone, tint: "bg-accent/10 text-accent", title: "Host your event", kicker: "1,000+ organizers onboard" },
    { icon: ScanSearch, tint: "bg-sky/10 text-sky", title: "Search by meaning", kicker: "“Something chill on Friday night”" },
  ];

  return (
    <section className="mx-auto mt-14 grid max-w-6xl gap-4 px-6 sm:grid-cols-3">
      {items.map((it, i) => (
        <motion.div
          key={it.kicker}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          whileHover={{ y: -4 }}
          className="flex items-center gap-4 rounded-3xl bg-surface p-5 shadow-sm"
        >
          <span className={`grid size-12 shrink-0 place-items-center rounded-full ${it.tint}`}>
            <it.icon className="size-5" />
          </span>
          <div>
            {it.live ? (
              <>
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-green-500" />
                  </span>
                  {it.kicker}
                </p>
                <p className="text-xl font-extrabold tabular-nums">{it.title}</p>
              </>
            ) : (
              <>
                <p className="font-bold">{it.title}</p>
                <p className="text-xs text-muted">{it.kicker}</p>
              </>
            )}
          </div>
        </motion.div>
      ))}
    </section>
  );
}
