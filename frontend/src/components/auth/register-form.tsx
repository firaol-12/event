"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, User } from "lucide-react";
import { registerSchema } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, fieldErrors } from "./field";
import { HumanCheck } from "./human-check";
import { api, fieldErrorsFrom } from "@/lib/api";
import { cn } from "@/lib/cn";

export function RegisterForm() {
  const router = useRouter();
  const initialType = useSearchParams().get("type") === "organizer" ? "organizer" : "customer";
  const [type, setType] = useState<"customer" | "organizer">(initialType);
  const [token, setToken] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [widget, setWidget] = useState(0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = registerSchema.safeParse({
      name: fd.get("name"),
      email: fd.get("email"),
      password: fd.get("password"),
      accountType: type,
      organizationName: type === "organizer" ? fd.get("organizationName") : undefined,
      turnstileToken: token,
    });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setLoading(true);
    try {
      // The API sends the verification email (Brevo). In development without email it returns the link.
      const res = await api<{ email: string; devVerifyUrl?: string }>("/auth/register", { method: "POST", json: parsed.data });
      const q = new URLSearchParams({ email: res.email, type });
      if (res.devVerifyUrl) q.set("dev", res.devVerifyUrl);
      router.push(`/verify-email?${q}`);
    } catch (err) {
      setLoading(false);
      setToken("");
      setWidget((w) => w + 1);
      setErrors(fieldErrorsFrom(err));
    }
  }

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-surface-2 p-1" role="radiogroup" aria-label="Account type">
        {([
          ["customer", User, "I want to attend"],
          ["organizer", Building2, "I organize events"],
        ] as const).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={type === id}
            onClick={() => setType(id)}
            className={cn("relative flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold", type === id ? "text-fg" : "text-muted")}
          >
            {type === id && <motion.span layoutId="acct-type" className="absolute inset-0 rounded-xl bg-surface shadow" />}
            <Icon className="relative size-4" /> <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" name="name" autoComplete="name" placeholder="Hanna Tesfaye" error={errors.name} />
        <AnimatePresence initial={false}>
          {type === "organizer" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <Field label="Organization name" name="organizationName" placeholder="Addis Sound Collective" error={errors.organizationName} />
              <p className="mt-1 text-xs text-muted">Our team reviews new organizers before they can publish events.</p>
            </motion.div>
          )}
        </AnimatePresence>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters, with a number" error={errors.password} />
        <HumanCheck key={widget} onToken={setToken} />
        {errors.turnstileToken && <p className="text-xs text-accent">{errors.turnstileToken}</p>}
        {errors.form && <p className="rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-primary">Sign in</Link>
      </p>
    </>
  );
}
