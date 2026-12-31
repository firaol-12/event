/** Placeholders shown while server data streams in. */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-28" aria-busy="true">
      <div className="h-80 animate-pulse rounded-[2rem] bg-surface" />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-3xl bg-surface" />
        ))}
      </div>
    </div>
  );
}

export function SectionSkeleton({ className = "h-96" }: { className?: string }) {
  return <div className={`mx-auto mt-24 max-w-6xl animate-pulse rounded-3xl bg-surface ${className}`} aria-busy="true" />;
}
