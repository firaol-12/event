"use client";
import Image from "next/image";
import { useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Rotate3d, Sparkles } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { CountUp } from "@/components/ui/count-up";
import { AVATARS, HERO_IMAGE } from "@/lib/data";
import { HeroSearch } from "./hero-search";

const activity = [
  { name: "Hanna", avatar: AVATARS.f, text: "booked 2 seats for Addis Jazz Night" },
  { name: "Dawit", avatar: AVATARS.g, text: "joined DevFest Addis 2027" },
  { name: "Liya", avatar: AVATARS.e, text: "booked the Hawassa Lake 10K" },
  { name: "Abel", avatar: AVATARS.a, text: "is going to Coffee Ceremony Festival" },
];

const stats = [
  { value: 50000, suffix: "", label: ["Active", "members"] },
  { value: 1200, suffix: "+", label: ["Events", "hosted"] },
  { value: 100, suffix: "+", label: ["Verified", "organizers"] },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } }),
};

export function Hero() {
  return (
    <section>
      {/* Full-bleed: spans the whole viewport, the navbar floats over the photo */}
      <div className="relative w-full overflow-hidden rounded-b-[2rem] bg-surface shadow-xl shadow-black/5 sm:rounded-b-[3rem]">
        {/* Photo with wave cut-out */}
        <div className="relative h-[460px] sm:h-[560px]">
          <Image
            src={HERO_IMAGE}
            alt="Friends celebrating with party props and confetti"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_8%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
          <svg
            className="absolute -bottom-px left-0 h-[45%] w-full text-surface"
            viewBox="0 0 1200 220"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              fill="currentColor"
              d="M0,120 C180,40 360,30 560,110 C760,190 960,210 1200,90 L1200,220 L0,220 Z"
            />
          </svg>

          {/* Floating cards stay aligned with the page content */}
          <div className="pointer-events-none absolute inset-0 mx-auto max-w-6xl [&>*]:pointer-events-auto">
          <LiveActivityCard />

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
            className="absolute right-4 top-28 hidden sm:right-10 sm:block"
          >
            <div className="flex animate-float items-center gap-2 rounded-2xl bg-surface/90 px-3 py-2 text-sm font-semibold shadow-lg backdrop-blur [animation-delay:-2s]">
              <Rotate3d className="size-4 text-primary" /> 360° venue tours
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="absolute bottom-14 right-12 hidden sm:block"
          >
            <div className="flex animate-float items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-xl [animation-delay:-3s]">
              <AvatarStack srcs={[AVATARS.b, AVATARS.d, AVATARS.e, AVATARS.c]} size={30} />
              <div>
                <p className="text-sm font-bold">
                  <CountUp to={120} suffix="+" />
                </p>
                <p className="text-xs text-muted">People booked today</p>
              </div>
            </div>
          </motion.div>
          </div>
        </div>

        {/* Copy */}
        <div className="relative mx-auto grid max-w-6xl gap-10 px-6 pb-24 pt-2 sm:px-12 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <motion.span
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={0}
              className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
            >
              <Sparkles className="size-3.5" /> AI-powered event discovery
            </motion.span>
            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="show"
              custom={1}
              className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl"
            >
              Experience events
              <br />
              <span className="text-primary">before you arrive</span>
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2} className="mt-5 max-w-md text-muted">
              Discover concerts, meetups and festivals near you. Walk through the venue in 360°, pick your seats
              and get your QR ticket in under a minute.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/register">Get started, it&apos;s free</LinkButton>
              <LinkButton href="/events" variant="outline">
                Explore events
              </LinkButton>
            </motion.div>
          </div>

          <motion.dl
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={4}
            className="flex flex-wrap gap-x-7 gap-y-4 lg:flex-nowrap lg:justify-end"
          >
            {stats.map((s) => (
              <div key={s.label.join()} className="flex items-center gap-2">
                <dt className="sr-only">{s.label.join(" ")}</dt>
                <dd className="text-3xl font-extrabold tracking-tight">
                  <CountUp to={s.value} suffix={s.suffix} />
                </dd>
                <span className="text-xs leading-tight text-muted" aria-hidden>
                  {s.label[0]}
                  <br />
                  {s.label[1]}
                </span>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-10 max-w-4xl px-2">
        <HeroSearch />
      </div>
    </section>
  );
}

function LiveActivityCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % activity.length), 3500);
    return () => clearInterval(t);
  }, []);
  useLayoutEffect(() => () => setI(0), []);
  const a = activity[i];

  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5, duration: 0.6 }}
      className="absolute left-4 top-[42%] sm:left-10"
    >
      <div className="relative w-72 animate-float rounded-2xl bg-surface p-3 pr-5 shadow-xl sm:w-80" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex items-center gap-3"
          >
            <Avatar src={a.avatar} alt="" size={38} />
            <div className="min-w-0">
              <p className="text-sm font-semibold">New booking</p>
              <p className="truncate text-xs text-muted">
                {a.name} {a.text}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
        <span className="absolute -bottom-2 -right-2 grid size-6 place-items-center rounded-full bg-primary text-primary-fg shadow">
          <Plus className="size-3.5" />
        </span>
      </div>
    </motion.div>
  );
}
