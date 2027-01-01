import type { EventCategory } from "./types.js";

export const CATEGORIES: { id: EventCategory; label: string; emoji: string }[] = [
  { id: "music", label: "Music", emoji: "🎵" },
  { id: "tech", label: "Tech", emoji: "💻" },
  { id: "food", label: "Food & Drink", emoji: "🍲" },
  { id: "art", label: "Art", emoji: "🎨" },
  { id: "sports", label: "Sports", emoji: "🏃" },
  { id: "business", label: "Business", emoji: "📈" },
  { id: "culture", label: "Culture", emoji: "🪘" },
  { id: "nightlife", label: "Nightlife", emoji: "🌙" },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [EventCategory, ...EventCategory[]];

export const CITIES = ["Addis Ababa", "Adama", "Hawassa", "Bahir Dar"] as const;
export type City = (typeof CITIES)[number];

/** Map centre for each city, used when an organizer creates an event without coordinates. */
export const CITY_COORDS: Record<City, [number, number]> = {
  "Addis Ababa": [9.0108, 38.7613],
  Adama: [8.54, 39.27],
  Hawassa: [7.0621, 38.4764],
  "Bahir Dar": [11.5936, 37.3908],
};
