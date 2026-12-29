import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight" aria-label="EventSphere home">
      <span className="relative grid size-9 place-items-center rounded-full bg-primary text-primary-fg">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="12" cy="12" r="8" />
          <ellipse cx="12" cy="12" rx="8" ry="3.2" />
          <path d="M12 4c2.4 2.2 2.4 13.8 0 16" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-surface bg-accent" />
      </span>
      <span className="text-lg">
        Event<span className="text-primary">Sphere</span>
      </span>
    </Link>
  );
}
