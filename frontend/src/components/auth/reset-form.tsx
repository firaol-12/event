"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { passwordSchema, resetPasswordSchema, type SessionUser } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { PasswordField, fieldErrors } from "./field";
import { api, ApiRequestError } from "@/lib/api";
import { session } from "@/lib/session";
const homeFor = { customer: "/events", organizer: "/dashboard", admin: "/admin" } as const;
export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  if (!token) {
    return (
      <p className="text-center text-sm text-muted">
        This page needs the link from the email. <Link href="/forgot-password" className="font-semibold text-primary hover:underline">Get a new link</Link>
      </p>
    );
  }
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") ?? "");
    if (password !== fd.get("confirm")) return setErrors({ confirm: "The passwords don't match" });
    const check = passwordSchema.safeParse(password);
    if (!check.success) return setErrors({ password: check.error.issues[0].message });
    const parsed = resetPasswordSchema.safeParse({ token, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    setLoading(true);
    try {
      const user = await api<SessionUser>("/auth/reset-password", { method: "POST", json: parsed.data });
      session.signedIn(user);
      router.replace(homeFor[user.role]);
    } catch (err) {
      setLoading(false);
      setErrors({ form: err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again." });
    }
  }
  return (
    <form onSubmit={onSubmit} className="space-y-2.5" noValidate>
      <PasswordField hideLabel label="New password" name="password" autoComplete="new-password" placeholder="New password" error={errors.password} />
      <PasswordField hideLabel label="Repeat the new password" name="confirm" autoComplete="new-password" placeholder="Repeat the new password" error={errors.confirm} />
      <p className="text-xs text-muted">At least 8 characters, with a letter and a number. You will be signed out on other devices.</p>
      {errors.form && (
        <p className="rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">
          {errors.form} <Link href="/forgot-password" className="font-semibold underline">Get a new link</Link>
        </p>
      )}
      <Button type="submit" className="h-11 w-full rounded-xl" disabled={loading}>
        {loading ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
