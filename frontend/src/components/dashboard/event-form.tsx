"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ImagePlus, Sparkles } from "lucide-react";
import { eventFormSchema, type OrganizerEventDetail } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { Field, fieldErrors } from "@/components/auth/field";
import { CATEGORIES, CITIES } from "@/lib/data";
import { api, fieldErrorsFrom } from "@/lib/api";

const MAX_IMAGE_MB = 8;

/** ISO time → the "YYYY-MM-DDTHH:mm" local value a datetime-local input expects. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Creates an event, or edits one when `initial` is given. */
export function EventForm({ initial }: { initial?: OrganizerEventDetail }) {
  const router = useRouter();
  const editing = !!initial;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [poster, setPoster] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => { if (poster) URL.revokeObjectURL(poster); }, [poster]);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>, kind: "poster") {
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
    setPoster(URL.createObjectURL(f));
    setPosterFile(f);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>, publish: boolean) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const num = (k: string) => (fd.get(k) === "" ? NaN : Number(fd.get(k)));
    const parsed = eventFormSchema.safeParse({
      title: fd.get("title"),
      description: fd.get("description"),
      category: fd.get("category"),
      startsAt: fd.get("startsAt"),
      endsAt: fd.get("endsAt"),
      venue: fd.get("venue"),
      city: fd.get("city"),
      minAge: num("minAge"),
      requirements: fd.get("requirements") || undefined,
      price: num("price"),
      currency: fd.get("currency"),
      capacity: num("capacity"),
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // datetime-local has no time zone; send ISO times so the API stores the moment the organizer meant
    const body = new FormData();
    for (const [k, v] of Object.entries(parsed.data)) if (v !== undefined) body.set(k, String(v));
    body.set("startsAt", new Date(parsed.data.startsAt).toISOString());
    body.set("endsAt", new Date(parsed.data.endsAt).toISOString());
    if (!editing) body.set("intent", publish ? "publish" : "draft");
    if (posterFile) body.set("poster", posterFile);
    setSaving(true);
    try {
      if (initial) await api(`/organizer/events/${encodeURIComponent(initial.id)}`, { method: "PATCH", body });
      else await api("/organizer/events", { method: "POST", body });
      router.push("/dashboard");
    } catch (err) {
      setSaving(false);
      setErrors(fieldErrorsFrom(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const select = "h-12 w-full rounded-2xl border border-transparent bg-surface-2 px-4 text-sm outline-none focus:border-primary";
  const label = "mb-1.5 block text-sm font-medium";

  return (
    <form
      onSubmit={(e) => onSubmit(e, (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish")}
      noValidate
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{editing ? "Edit event" : "Create event"}</h1>
        <p className="mt-1 text-sm text-muted">
          {initial
            ? `${initial.capacity - initial.seatsLeft} seats are sold or held. Existing bookings keep the price they were made at.`
            : "Fill in the details. You can save a draft and publish later."}
        </p>
        {errors.form && <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{errors.form}</p>}
      </div>

      <section className="grid gap-4 rounded-3xl bg-surface p-6 shadow-sm md:grid-cols-[220px_1fr]">
        <label className="group relative mx-auto grid aspect-[3/4] w-full max-w-[220px] cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-surface-2 text-center text-sm text-muted hover:border-primary">
          {poster || initial?.coverUrl ? (
            <Image src={poster ?? initial!.coverUrl} alt="Poster preview" fill sizes="220px" className="object-cover" unoptimized={!!poster} />
          ) : (
            <span className="flex flex-col items-center gap-2 p-4"><ImagePlus className="size-7" /> Upload poster or cover</span>
          )}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickImage(e, "poster")} />
        </label>
        <div className="space-y-3">
          {errors.poster && <p className="text-xs text-accent">{errors.poster}</p>}
          <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-sky/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Fill the form from your poster</p>
            <p className="mt-1 text-xs text-muted">AI reads the date, venue and price from the poster image. Coming in phase 5 (Gemini).</p>
            <Button type="button" size="sm" variant="outline" className="mt-3" disabled>Read poster</Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 rounded-3xl bg-surface p-6 shadow-sm sm:grid-cols-2">
        <Field label="Title" name="title" maxLength={120} className="sm:col-span-2" defaultValue={initial?.title} error={errors.title} />
        <div className="sm:col-span-2">
          <label htmlFor="description" className={label}>Description</label>
          <textarea id="description" name="description" rows={4} maxLength={4000} defaultValue={initial?.description} className="w-full rounded-2xl border border-transparent bg-surface-2 p-4 text-sm outline-none focus:border-primary" />
          {errors.description && <p className="mt-1 text-xs text-accent">{errors.description}</p>}
        </div>
        <div>
          <label htmlFor="category" className={label}>Category</label>
          <select id="category" name="category" className={select} defaultValue={initial?.category ?? "music"}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <Field label="Minimum age (0 = all ages)" name="minAge" type="number" min={0} max={99} defaultValue={initial?.minAge ?? 0} error={errors.minAge} />
        <Field label="Starts" name="startsAt" type="datetime-local" defaultValue={initial && toLocalInput(initial.startsAt)} error={errors.startsAt} />
        <Field label="Ends" name="endsAt" type="datetime-local" defaultValue={initial && toLocalInput(initial.endsAt)} error={errors.endsAt} />
        <Field label="Venue" name="venue" defaultValue={initial?.venue} error={errors.venue} />
        <div>
          <label htmlFor="city" className={label}>City</label>
          <select id="city" name="city" className={select} defaultValue={initial?.city}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <Field label="Requirements (optional)" name="requirements" placeholder="Valid ID, smart casual" className="sm:col-span-2" defaultValue={initial?.requirements.join(", ")} error={errors.requirements} />
      </section>

      <section className="grid gap-4 rounded-3xl bg-surface p-6 shadow-sm sm:grid-cols-3">
        <Field label="Price (0 = free)" name="price" type="number" min={0} step="1" defaultValue={initial?.price ?? 0} error={errors.price} />
        <div>
          <label htmlFor="currency" className={label}>Currency</label>
          <select id="currency" name="currency" className={select} defaultValue={initial?.currency}><option>ETB</option><option>USD</option></select>
        </div>
        <Field label="Capacity" name="capacity" type="number" min={1} defaultValue={initial?.capacity ?? 100} error={errors.capacity} />
      </section>

      <div className="flex justify-end gap-3">
        {editing ? (
          <>
            <Button type="button" variant="outline" onClick={() => router.push("/dashboard")}>Discard</Button>
            <Button type="submit" value="save" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </>
        ) : (
          <>
            <Button type="submit" value="draft" variant="outline" disabled={saving}>Save draft</Button>
            <Button type="submit" value="publish" disabled={saving}>{saving ? "Saving…" : "Publish event"}</Button>
          </>
        )}
      </div>
    </form>
  );
}
