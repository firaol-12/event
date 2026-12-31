"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2, Mail, Trash2, UserRound } from "lucide-react";
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  profileSchema,
  type SessionUser,
} from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { TicketFrame } from "@/components/ui/ticket-frame";
import { Field, PasswordField, fieldErrors } from "@/components/auth/field";
import { api, ApiRequestError } from "@/lib/api";
import { session, useSession } from "@/lib/session";
import { cn } from "@/lib/cn";
type Errors = Record<string, string>;
const message = (err: unknown) => (err instanceof ApiRequestError ? err.message : "Could not reach the server. Try again.");
/** Runs a form submit with shared busy / error / done state. */
function useForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  async function run(work: () => Promise<string | void>) {
    setErrors({});
    setDone(null);
    setBusy(true);
    try {
      const note = await work();
      if (note) setDone(note);
    } catch (err) {
      setErrors({ form: message(err) });
    } finally {
      setBusy(false);
    }
  }
  return { errors, setErrors, busy, done, run };
}
export function AccountSettings() {
  const { user } = useSession();
  if (!user) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-28 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Account settings</h1>
      <p className="mt-1 text-muted">Signed in as {user.email}</p>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6">
        <ProfileCard user={user} />
        <PasswordCard user={user} />
        <EmailCard user={user} />
        {user.role !== "admin" && <DeleteCard user={user} />}
      </div>
    </div>
  );
}
function Card({ icon: Icon, title, text, tone = "primary", children }: { icon: React.ElementType; title: string; text: string; tone?: "primary" | "accent"; children: React.ReactNode }) {
  return (
    <TicketFrame
      topHeight={76}
      top={
        <div className={cn("flex h-full items-center gap-3 px-6", tone === "accent" ? "bg-accent/10" : "bg-primary/10")}>
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tone === "accent" ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary")}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-bold">{title}</h2>
            <p className="line-clamp-2 text-xs text-muted">{text}</p>
          </div>
        </div>
      }
      bodyClassName="p-6 pt-5"
    >
      {children}
    </TicketFrame>
  );
}
function Status({ errors, done }: { errors: Errors; done: string | null }) {
  if (errors.form) return <p className="rounded-xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>;
  if (done) return <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400" role="status">{done}</p>;
  return null;
}
function ProfileCard({ user }: { user: SessionUser }) {
  const f = useForm();
  return (
    <Card icon={UserRound} title="Profile" text="The name shown on your tickets and reviews">
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = profileSchema.safeParse({ name: new FormData(e.currentTarget).get("name") });
          if (!parsed.success) return f.setErrors(fieldErrors(parsed.error.issues));
          void f.run(async () => {
            session.signedIn(await api<SessionUser>("/account", { method: "PATCH", json: parsed.data }));
            return "Saved.";
          });
        }}
      >
        <Field label="Name" name="name" defaultValue={user.name} autoComplete="name" error={f.errors.name} />
        <Status errors={f.errors} done={f.done} />
        <Button type="submit" disabled={f.busy}>{f.busy && <Loader2 className="size-4 animate-spin" />} Save name</Button>
      </form>
    </Card>
  );
}
function PasswordCard({ user }: { user: SessionUser }) {
  const f = useForm();
  return (
    <Card icon={KeyRound} title="Password" text={user.hasPassword ? "Other devices are signed out after a change" : "You sign in with Google. Add a password to sign in with email too."}>
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fd = new FormData(form);
          if (fd.get("newPassword") !== fd.get("repeat")) return f.setErrors({ repeat: "The passwords don't match" });
          const parsed = changePasswordSchema.safeParse({ currentPassword: fd.get("currentPassword") || undefined, newPassword: fd.get("newPassword") });
          if (!parsed.success) return f.setErrors(fieldErrors(parsed.error.issues));
          void f.run(async () => {
            session.signedIn(await api<SessionUser>("/account/password", { method: "POST", json: parsed.data }));
            form.reset();
            return "Password changed. Other devices were signed out.";
          });
        }}
      >
        {user.hasPassword && <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" error={f.errors.currentPassword} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <PasswordField label="New password" name="newPassword" autoComplete="new-password" error={f.errors.newPassword} />
          <PasswordField label="Repeat new password" name="repeat" autoComplete="new-password" error={f.errors.repeat} />
        </div>
        <p className="text-xs text-muted">
          At least 8 characters, with a letter and a number.{" "}
          {user.hasPassword && <Link href="/forgot-password" className="font-semibold text-primary hover:underline">Forgot it?</Link>}
        </p>
        <Status errors={f.errors} done={f.done} />
        <Button type="submit" disabled={f.busy}>{f.busy && <Loader2 className="size-4 animate-spin" />} {user.hasPassword ? "Change password" : "Add password"}</Button>
      </form>
    </Card>
  );
}
function EmailCard({ user }: { user: SessionUser }) {
  const f = useForm();
  const [devLink, setDevLink] = useState<string | null>(null);
  return (
    <Card icon={Mail} title="Email" text="We send a link to the new address. It changes once you open it.">
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const parsed = changeEmailSchema.safeParse({ newEmail: fd.get("newEmail"), currentPassword: fd.get("currentPassword") || undefined });
          if (!parsed.success) return f.setErrors(fieldErrors(parsed.error.issues));
          void f.run(async () => {
            const res = await api<{ newEmail: string; devConfirmUrl?: string }>("/account/email", { method: "POST", json: parsed.data });
            setDevLink(res.devConfirmUrl ? new URL(res.devConfirmUrl).pathname + new URL(res.devConfirmUrl).search : null);
            return `If ${res.newEmail} isn't used by another account, a confirmation link is on its way. Your email stays ${user.email} until you open it.`;
          });
        }}
      >
        <div className={cn("grid gap-3", user.hasPassword && "sm:grid-cols-2")}>
          <Field label="New email" name="newEmail" type="email" autoComplete="email" error={f.errors.newEmail} />
          {user.hasPassword && <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" error={f.errors.currentPassword} />}
        </div>
        <Status errors={f.errors} done={f.done} />
        {devLink && <Link href={devLink} className="block text-xs text-muted underline">Development: email is off, open the confirmation link</Link>}
        <Button type="submit" variant="outline" disabled={f.busy}>{f.busy && <Loader2 className="size-4 animate-spin" />} Send confirmation link</Button>
      </form>
    </Card>
  );
}
function DeleteCard({ user }: { user: SessionUser }) {
  const router = useRouter();
  const f = useForm();
  return (
    <Card icon={Trash2} tone="accent" title="Delete account" text="Removes your name, email and sign-in. This can't be undone.">
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const parsed = deleteAccountSchema.safeParse({ confirm: fd.get("confirm"), currentPassword: fd.get("currentPassword") || undefined });
          if (!parsed.success) return f.setErrors(fieldErrors(parsed.error.issues));
          void f.run(async () => {
            await api("/account/delete", { method: "POST", json: parsed.data });
            session.signedOut();
            router.replace("/");
          });
        }}
      >
        <p className="text-sm text-muted">Cancel your upcoming tickets{user.organizerId ? " and events" : ""} first. Past bookings stay in the organizers&apos; records without your name.</p>
        <div className={cn("grid gap-3", user.hasPassword && "sm:grid-cols-2")}>
          <Field label="Type DELETE to confirm" name="confirm" autoComplete="off" error={f.errors.confirm} />
          {user.hasPassword && <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" error={f.errors.currentPassword} />}
        </div>
        <Status errors={f.errors} done={f.done} />
        <Button type="submit" variant="accent" disabled={f.busy}>{f.busy && <Loader2 className="size-4 animate-spin" />} Delete my account</Button>
      </form>
    </Card>
  );
}
