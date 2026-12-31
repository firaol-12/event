// UI constants. Events, organizers and reviews come from the API (see server-data.ts).
export { CATEGORIES, CITIES } from "@eventsphere/shared";

export const img = (id: string, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const AVATARS = {
  a: img("1507003211169-0a1dd7228f2d", 200),
  b: img("1494790108377-be9c29b29330", 200),
  c: img("1438761681033-6461ffad8d80", 200),
  d: img("1500648767791-00dcc994a43e", 200),
  e: img("1534528741775-53994a69daeb", 200),
  f: img("1544005313-94ddf0286df2", 200),
  g: img("1506794778202-cad84cf45f1d", 200),
};

// Hero background, served from /public
export const HERO_IMAGE = "/hero/poster.jpg";
export const HERO_IMAGE_WIDE = "/hero/poster-wide.jpg";
