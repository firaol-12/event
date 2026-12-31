"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  /** Keep the label for screen readers only; the placeholder carries it visually. */
  hideLabel?: boolean;
};

const inputClass = (error?: string) =>
  cn(
    "h-11 w-full rounded-xl border bg-surface-2 px-4 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:bg-surface",
    error ? "border-accent" : "border-transparent",
  );

export function Field({ label, error, className, hideLabel, ...props }: FieldProps) {
  const id = props.id ?? props.name;
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium"}>{label}</label>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className={inputClass(error)} {...props} />
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-accent">{error}</p>}
    </div>
  );
}

/** Password input with a show / hide button. */
export function PasswordField({ label, error, className, hideLabel, ...props }: FieldProps) {
  const [show, setShow] = useState(false);
  const id = props.id ?? props.name;
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium"}>{label}</label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(inputClass(error), "pr-12")}
          {...props}
          type={show ? "text" : "password"}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-fg"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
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
