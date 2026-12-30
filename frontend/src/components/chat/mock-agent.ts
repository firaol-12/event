// Local stand-in for the AI agent (phase 5 moves this to the API with Gemini + tools).
// It mirrors the planned tools: search_events, get_event_details, get_my_bookings, cancel_booking.
import type { EventItem } from "@eventsphere/shared";
import { upcomingEvents } from "@/lib/data";
import { filterEvents } from "@/lib/filter";
import type { DemoBooking } from "@/lib/store";

export type AgentReply =
  | { kind: "text"; text: string }
  | { kind: "events"; text: string; events: EventItem[] }
  | { kind: "bookings"; text: string; bookings: DemoBooking[] }
  | { kind: "confirm-cancel"; text: string; booking: DemoBooking }
  | { kind: "support"; text: string; ticketId: string };

const CATEGORY_WORDS: Record<string, string[]> = {
  music: ["music", "concert", "jazz", "band", "live"],
  tech: ["tech", "developer", "coding", "ai", "hackathon"],
  food: ["food", "coffee", "dinner", "eat", "chef"],
  art: ["art", "exhibition", "painting", "gallery"],
  sports: ["run", "running", "race", "cycling", "sport", "marathon"],
  business: ["business", "startup", "pitch", "networking"],
  culture: ["culture", "poetry", "traditional", "krar"],
  nightlife: ["party", "dj", "night", "club", "rooftop"],
};
const CITIES = ["addis ababa", "addis", "adama", "hawassa", "bahir dar"];

export function respond(input: string, ctx: { signedIn: boolean; bookings: DemoBooking[] }): AgentReply {
  const q = input.toLowerCase();

  if (/\b(cancel)\b/.test(q)) {
    if (!ctx.signedIn) return { kind: "text", text: "Please sign in first so I can see your bookings." };
    const active = ctx.bookings.filter((b) => b.status === "confirmed");
    if (!active.length) return { kind: "text", text: "You don't have any confirmed bookings to cancel." };
    // Cancelling always needs an explicit confirmation from the user
    return { kind: "confirm-cancel", text: "This is your most recent booking. Do you want me to cancel it?", booking: active[0] };
  }

  if (/\b(my (tickets|bookings)|booked|my booking)\b/.test(q)) {
    if (!ctx.signedIn) return { kind: "text", text: "Sign in and I can list your bookings." };
    const list = ctx.bookings.filter((b) => b.status === "confirmed" || b.status === "held");
    return list.length
      ? { kind: "bookings", text: `You have ${list.length} active booking${list.length > 1 ? "s" : ""}:`, bookings: list }
      : { kind: "text", text: "You have no active bookings yet. Want me to suggest something?" };
  }

  if (/\b(refund|payment failed|charged twice|lost ticket)\b/.test(q)) {
    return support();
  }

  const category = Object.entries(CATEGORY_WORDS).find(([, words]) => words.some((w) => new RegExp(`\\b${w}\\b`).test(q)))?.[0];
  const cityHit = CITIES.find((c) => q.includes(c));
  const city = cityHit ? (cityHit === "addis" ? "Addis Ababa" : cityHit.replace(/\b\w/g, (m) => m.toUpperCase())) : undefined;
  const free = /\bfree\b/.test(q);
  const kids = /\b(kids|family|children|all ages)\b/.test(q);

  if (category || city || free || kids || /\b(event|events|recommend|suggest|weekend|what's on|whats on|find)\b/.test(q)) {
    const results = filterEvents(upcomingEvents(), { category, city, price: free ? "free" : undefined, allAges: kids }).slice(0, 3);
    if (!results.length) return { kind: "text", text: "I couldn't find events matching that. Try another city or category." };
    const bits = [free && "free", category, city && `in ${city}`].filter(Boolean).join(" ");
    return { kind: "events", text: `Here ${results.length === 1 ? "is" : "are"} ${results.length} ${bits || "upcoming"} event${results.length > 1 ? "s" : ""} you might like:`, events: results };
  }

  if (/\b(hi|hello|hey|selam|akkam)\b/.test(q)) {
    return { kind: "text", text: "Hi! I can find events, show your bookings or cancel one. What are you looking for?" };
  }

  return support();
}

function support(): AgentReply {
  const ticketId = `SR-${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    kind: "support",
    text: "I'm not sure about that, so I created a support request. Our team will reply by email.",
    ticketId,
  };
}
