"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, LifeBuoy, Mail, RotateCcw } from "lucide-react";
import type { SupportRequestItem } from "@eventsphere/shared";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
type Filter = "open" | "resolved" | "all";
/** Requests the chat assistant created when it couldn't answer. */
export function AdminSupport() {
  const [filter, setFilter] = useState<Filter>("open");
  const [items, setItems] = useState<SupportRequestItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api<SupportRequestItem[]>(`/admin/support?status=${filter}`, { cache: "no-store" })
      .then((d) => live && setItems(d))
      .catch((err) => live && setError(err instanceof ApiRequestError ? err.message : "Could not load support requests"));
    return () => {
      live = false;
    };
  }, [filter]);
  async function toggle(r: SupportRequestItem) {
    setError(null);
    try {
      await api(`/admin/support/${encodeURIComponent(r.id)}`, { method: "PATCH", json: { resolved: !r.resolved } });
      setItems((list) => (filter === "all" ? list?.map((x) => (x.id === r.id ? { ...x, resolved: !r.resolved } : x)) : list?.filter((x) => x.id !== r.id)) ?? null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Could not update the request");
    }
  }
  return (
    <section className="rounded-3xl bg-surface p-4 shadow-sm sm:p-6">
      <div className="flex rounded-full bg-surface-2 p-1 text-sm sm:w-fit" role="group" aria-label="Show">
        {(["open", "resolved", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => {
              setItems(null);
              setFilter(f);
            }}
            aria-pressed={filter === f}
            className={cn("flex-1 rounded-full px-4 py-1.5 font-medium capitalize", filter === f ? "bg-surface shadow" : "text-muted")}
          >
            {f}
          </button>
        ))}
      </div>
      {error && <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent" role="alert">{error}</p>}
      {!items && !error && <div className="mt-4 h-48 animate-pulse rounded-2xl bg-surface-2" />}
      {items?.length === 0 && (
        <p className="py-10 text-center text-sm text-muted">
          <LifeBuoy className="mx-auto mb-2 size-7" /> No {filter === "all" ? "" : filter} support requests.
        </p>
      )}
      <ul className="mt-2 divide-y divide-line">
        {items?.map((r) => (
          <li key={r.id} className="py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold">
                {r.user ? r.user.name : "Signed-out visitor"} <span className="font-mono text-xs font-normal text-muted">{r.id}</span>
              </p>
              <span className="text-xs text-muted">{formatDate(r.createdAt)}, {formatTime(r.createdAt)}</span>
            </div>
            <p className="mt-1 whitespace-pre-line text-sm text-muted">{r.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.user && (
                <a
                  href={`mailto:${r.user.email}?subject=${encodeURIComponent(`Re: support request ${r.id}`)}`}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-fg"
                >
                  <Mail className="size-3.5" /> Reply to {r.user.email}
                </a>
              )}
              <Button size="sm" variant="outline" onClick={() => toggle(r)}>
                {r.resolved ? <><RotateCcw className="size-4" /> Reopen</> : <><CheckCircle2 className="size-4" /> Mark resolved</>}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
