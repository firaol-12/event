"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEMO_ACCOUNTS, actions } from "@/lib/store";

export function VerifyEmail() {
  const params = useSearchParams();
  const router = useRouter();
  const email = params.get("email") ?? "your inbox";
  const organizer = params.get("type") === "organizer";
  const [wait, setWait] = useState(30);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  return (
    <div className="mx-auto mt-32 max-w-md px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] bg-surface p-10 text-center shadow-sm">
        <motion.span
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", delay: 0.15 }}
          className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary"
        >
          <MailCheck className="size-8" />
        </motion.span>
        <h1 className="mt-5 text-2xl font-bold">Check your email</h1>
        <p className="mt-2 text-sm text-muted">
          We sent a verification link to <b className="text-fg">{email}</b>. Click it to activate your account.
        </p>
        {organizer && <p className="mt-3 rounded-2xl bg-amber-400/15 p-3 text-xs text-amber-700 dark:text-amber-300">After verifying, your organizer account waits for admin approval.</p>}
        <Button variant="outline" className="mt-6 w-full" disabled={wait > 0} onClick={() => setWait(30)}>
          {wait > 0 ? `Resend in ${wait}s` : "Resend email"}
        </Button>
        <button
          className="mt-4 text-xs text-muted underline"
          onClick={() => {
            const base = organizer ? DEMO_ACCOUNTS.organizer : DEMO_ACCOUNTS.customer;
            actions.signIn({ ...base, email, name: email.split("@")[0] });
            router.push(organizer ? "/dashboard" : "/events");
          }}
        >
          Demo: skip verification
        </button>
      </motion.div>
    </div>
  );
}
