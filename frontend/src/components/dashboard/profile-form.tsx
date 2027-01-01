"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Camera, ImagePlus, Loader2 } from "lucide-react";
import { CITIES, organizerProfileSchema, type Organizer, type OrganizerOverview } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { InitialAvatar } from "@/components/ui/avatar";
import { Field, fieldErrors } from "@/components/auth/field";
import { api, ApiRequestError, fieldErrorsFrom } from "@/lib/api";
import { refreshSession } from "@/lib/session";
const MAX_IMAGE_MB = 8;
type Kind = "avatar" | "cover";
export function OrganizerProfileForm() {
  const [org, setOrg] = useState<Organizer | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Partial<Record<Kind, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<Kind, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    api<OrganizerOverview>("/organizer/overview", { cache: "no-store" })
      .then((d) => setOrg(d.organizer))
      .catch((err) => setErrors({ form: err instanceof ApiRequestError ? err.message : "Could not load your profile" }));
  }, []);
  useEffect(() => () => Object.values(previews).forEach((u) => u && URL.revokeObjectURL(u)), [previews]);
  function pick(e: React.ChangeEvent<HTMLInputElement>, kind: Kind) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > MAX_IMAGE_MB * 1024 * 1024) {
      setErrors((x) => ({ ...x, [kind]: `Choose an image under ${MAX_IMAGE_MB} MB` }));
      return;
    }
    setErrors((x) => {
      const next = { ...x };
      delete next[kind];
      return next;
    });
    setFiles((x) => ({ ...x, [kind]: f }));
    setPreviews((x) => ({ ...x, [kind]: URL.createObjectURL(f) }));
  }
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = organizerProfileSchema.safeParse({ name: fd.get("name"), bio: fd.get("bio"), city: fd.get("city") });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    const body = new FormData();
    for (const [k, v] of Object.entries(parsed.data)) body.set(k, v);
    if (files.avatar) body.set("avatar", files.avatar);
    if (files.cover) body.set("cover", files.cover);
    setErrors({});
    setSaved(false);
    setSaving(true);
    try {
      setOrg(await api<Organizer>("/organizer/profile", { method: "PATCH", body }));
      setFiles({});
      setSaved(true);
      void refreshSession();
    } catch (err) {
      setErrors(fieldErrorsFrom(err));
    } finally {
      setSaving(false);
    }
  }
  if (!org) {
    return errors.form ? <p className="rounded-3xl bg-accent/10 p-6 text-sm text-accent" role="alert">{errors.form}</p> : <div className="h-96 animate-pulse rounded-3xl bg-surface" />;
  }
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Organizer profile</h1>
        <p className="mt-1 text-sm text-muted">This is what people see on your public organizer page.</p>
      </div>
      <section className="overflow-hidden rounded-3xl bg-surface shadow-sm">
        <label className="group relative block h-40 cursor-pointer sm:h-52">
          <Image src={previews.cover ?? org.coverUrl} alt="Cover" fill sizes="(max-width: 1024px) 100vw, 800px" className="object-cover" unoptimized={!!previews.cover} />
          <span className="absolute inset-0 grid place-items-center bg-black/30 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="flex items-center gap-2"><ImagePlus className="size-5" /> Change cover</span>
          </span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e, "cover")} aria-label="Cover image" />
        </label>
        <div className="flex items-end gap-4 px-6">
          <label className="group relative -mt-10 block size-24 shrink-0 cursor-pointer overflow-hidden rounded-full ring-4 ring-surface">
            {previews.avatar ?? org.avatarUrl ? (
              <Image src={(previews.avatar ?? org.avatarUrl)!} alt="Avatar" fill sizes="96px" className="object-cover" unoptimized={!!previews.avatar} />
            ) : (
              <InitialAvatar name={org.name} size={96} />
            )}
            <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              <Camera className="size-5" />
            </span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e, "avatar")} aria-label="Avatar image" />
          </label>
          <p className="pb-2 text-xs text-muted">Click the cover or the avatar to change them. JPEG, PNG or WebP, up to {MAX_IMAGE_MB} MB.</p>
        </div>
        {(errors.avatar || errors.cover) && <p className="px-6 pt-2 text-xs text-accent">{errors.avatar ?? errors.cover}</p>}
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <Field label="Organizer name" name="name" defaultValue={org.name} maxLength={120} error={errors.name} />
          <div>
            <label htmlFor="city" className="mb-1.5 block text-sm font-medium">City</label>
            <select id="city" name="city" defaultValue={org.city} className="h-12 w-full rounded-2xl border border-transparent bg-surface-2 px-4 text-sm outline-none focus:border-primary">
              {(CITIES as readonly string[]).includes(org.city) ? null : <option>{org.city}</option>}
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bio" className="mb-1.5 block text-sm font-medium">Bio</label>
            <textarea id="bio" name="bio" rows={4} maxLength={600} defaultValue={org.bio} className="w-full rounded-2xl border border-transparent bg-surface-2 p-4 text-sm outline-none focus:border-primary" />
            {errors.bio && <p className="mt-1 text-xs text-accent">{errors.bio}</p>}
          </div>
        </div>
      </section>
      {errors.form && <p className="rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>}
      {saved && <p className="rounded-2xl bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400" role="status">Profile saved.</p>}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />} Save profile</Button>
      </div>
    </form>
  );
}
