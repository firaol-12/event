"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, User } from "lucide-react";
import { registerSchema } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, PasswordField, fieldErrors } from "./field";
import { HumanCheck } from "./human-check";
import { GoogleButton, OrDivider, googleError } from "./google-button";
import { api, fieldErrorsFrom } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

export function RegisterForm() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const initialType = params.get("type") === "organizer" ? "organizer" : "customer";
  const fromGoogle = googleError(params.get("error"));
  const [orgName, setOrgName] = useState("");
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
      // The API sends the verification email (Gmail SMTP). In development without email it returns the link.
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
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label="Account type">
        {([
          ["customer", User, t("reg.attend")],
          ["organizer", Building2, t("reg.organize")],
        ] as const).map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={type === id}
            onClick={() => setType(id)}
            className={cn("relative flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold sm:text-sm", type === id ? "text-fg" : "text-muted")}
          >
            {type === id && <motion.span layoutId="acct-type" className="absolute inset-0 rounded-lg bg-surface shadow" />}
            <Icon className="relative size-4" /> <span className="relative">{label}</span>
          </button>
        ))}
      </div>
      {fromGoogle && <p className="mb-4 rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">{fromGoogle}</p>}
      <form onSubmit={onSubmit} className="space-y-2.5" noValidate>
        <AnimatePresence initial={false}>
          {type === "organizer" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <Field hideLabel label={t("reg.org")} name="organizationName" placeholder={t("reg.org")} error={errors.organizationName} value={orgName} onChange={(e) => setOrgName(e.target.value)} />
              <p className="mt-1 px-1 text-[11px] text-muted">{t("reg.orgNote")}</p>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="grid grid-cols-2 gap-2.5">
          <Field hideLabel label={t("reg.name")} name="name" autoComplete="name" placeholder={t("reg.name")} error={errors.name} />
          <Field hideLabel label={t("auth.email")} name="email" type="email" autoComplete="email" placeholder={t("auth.email")} error={errors.email} />
        </div>
        <PasswordField hideLabel label={t("auth.password")} name="password" autoComplete="new-password" placeholder={t("reg.passwordHint")} error={errors.password} />
        <div>
          <HumanCheck key={widget} onToken={setToken} />
          {errors.turnstileToken && <p className="text-xs text-accent">{errors.turnstileToken}</p>}
        </div>
        {errors.form && <p className="rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>}
        <Button type="submit" className="h-11 w-full rounded-xl" disabled={loading}>
          {loading ? t("reg.submitting") : t("reg.submit")}
        </Button>
      </form>
      <OrDivider label={t("auth.orUp")} />
      <GoogleButton
        label="Google"
        query={{ type, org: type === "organizer" ? orgName.trim() : undefined }}
        onBeforeGo={() => {
          // Google gives us the name and email, but an organizer also needs an organization name
          if (type === "organizer" && orgName.trim().length < 2) {
            setErrors({ organizationName: "Enter your organization name first" });
            return false;
          }
          return true;
        }}
      />
      <p className="mt-4 text-center text-sm text-muted">
        {t("reg.have")} <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">{t("nav.signIn")}</Link>
      </p>
    </>
  );
}
