import { cn } from "@/lib/cn";

/**
 * The ticket shape shared by every card on the site: a top part (photo or icon band),
 * half-circle notches on both sides with a dashed tear line, then the body.
 * `topHeight` must match the top part's height in px so the notches line up with it.
 */
export function TicketFrame({
  top,
  topHeight,
  children,
  className,
  bodyClassName,
}: {
  top: React.ReactNode;
  topHeight: number;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    // drop-shadow follows the notched shape; a box-shadow would be cut off by the mask
    <div className={cn("h-full drop-shadow-[0_10px_18px_rgba(0,30,90,0.18)]", className)}>
      <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-surface text-fg ticket-v" style={{ "--cut": `${topHeight}px` } as React.CSSProperties}>
        <div className="relative shrink-0" style={{ height: topHeight }}>
          {top}
        </div>
        <div className="mx-5 border-t-2 border-dashed border-line" aria-hidden />
        <div className={cn("flex flex-1 flex-col p-5 pt-4", bodyClassName)}>{children}</div>
      </div>
    </div>
  );
}
