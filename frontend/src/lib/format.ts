import type { EventItem } from "@eventsphere/shared";

// A fixed time zone keeps server and browser output identical (no hydration mismatch).
const TZ = "Africa/Addis_Ababa";

const dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
const longDateFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const monthFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short" });
const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, day: "2-digit" });
const yearFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, year: "numeric" });
const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const monthYearFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatLongDate = (iso: string) => longDateFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatMonth = (iso: string) => monthFmt.format(new Date(iso));
export const formatDay = (iso: string) => dayFmt.format(new Date(iso));
export const formatYear = (iso: string) => yearFmt.format(new Date(iso));
/** Calendar day in Addis Ababa time, as "YYYY-MM-DD". */
export const dayKey = (iso: string) => keyFmt.format(new Date(iso));
/** "January 2027" for a month given as year and 0-based month. */
export const formatMonthYear = (year: number, month: number) => monthYearFmt.format(new Date(Date.UTC(year, month, 1)));

export function formatPrice(amount: number, currency: EventItem["currency"]) {
  if (amount === 0) return "Free";
  return `${amount.toLocaleString("en-US")} ${currency}`;
}

export function compactNumber(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function seatsLabel(e: Pick<EventItem, "seatsLeft" | "status">) {
  if (e.status === "completed") return "Ended";
  if (e.seatsLeft === 0) return "Sold out";
  if (e.seatsLeft <= 10) return `Only ${e.seatsLeft} left`;
  return `${e.seatsLeft} seats left`;
}
