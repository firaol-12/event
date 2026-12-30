import { cn } from "@/lib/cn";

export function Field({
  label,
  error,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = props.id ?? props.name;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          "h-12 w-full rounded-2xl border bg-surface-2 px-4 text-sm outline-none transition focus:border-primary focus:bg-surface",
          error ? "border-accent" : "border-transparent",
        )}
        {...props}
      />
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-accent">{error}</p>}
    </div>
  );
}

export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}
