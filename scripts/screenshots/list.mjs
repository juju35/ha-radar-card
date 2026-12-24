// Every capture of screenshots/: the stills (stills.mjs) and the GIFs (animations.mjs), each with its dark twin. The
// screenshots test reads it to flag a file of screenshots/ that no script produces any more.
// A light shot and its dark twin, both in English.
const pair = (file, extra = {}) => [
  { file, theme: "light", ...extra },
  { file: `${file}-dark`, theme: "dark", ...extra },
];

export const FULL = 480;
export const MINI = 400;
const HOME = {
  zone_1: "Sofa",
  zone_2: "Desk",
  zone_3: "Entrance",
  furniture: [
    { type: "sofa", x: 1.45, y: 3.6, width: 2.2, depth: 1 },
    { x: 1.4, y: 2.5, width: 1.2, depth: 0.5 },
    { x: -2.65, y: 2.4, width: 0.7, depth: 1.35 },
    { type: "round", x: -1.95, y: 2.4, width: 0.45 },
    { type: "door", x: -0.6, y: 5.75, width: 0.65 },
    { type: "plant", x: 3.6, y: 4.9, width: 0.55 },
  ],
};
export const SHOTS = [
  // The full card: someone walks, someone sits on the sofa.
  ...pair("card", { tag: "radar-card", config: HOME }),
  // The zones being drawn.
  ...pair("card-zones", { tag: "radar-card", config: HOME, clicks: ['[data-action="edit"]'] }),
  // Nobody in the room.
  ...pair("card-empty", { tag: "radar-card", config: HOME, hass: { state: "empty" } }),
  // Without the illustration nor the furniture.
  ...pair("card-classic", { tag: "radar-card", config: { zone_1: "Sofa", zone_2: "Desk", zone_3: "Entrance", illustration: false } }),
  // The mini card: people in the room, nobody, and unfolded by its detail button.
  ...pair("mini-card", { tag: "radar-mini-card", config: HOME, width: MINI }),
  ...pair("mini-card-empty", { tag: "radar-mini-card", config: HOME, hass: { state: "empty" }, width: MINI }),
  ...pair("mini-card-zoom", { tag: "radar-mini-card", config: HOME, clicks: ['[data-action="zoom"]'] }),
];

export const GIFS = [
  // Someone walks, someone sits on the sofa.
  { name: "banner", tag: "radar-card", width: 480, banner: true, config: HOME },
  // Someone walks through an empty room.
  { name: "banner-moving", tag: "radar-card", width: 480, banner: true, config: HOME, hass: { state: "move" } },
  // Someone sits still.
  { name: "banner-still", tag: "radar-card", width: 480, banner: true, config: HOME, hass: { state: "still" } },
  // Nobody: the radar keeps watching.
  { name: "banner-empty", tag: "radar-card", width: 480, banner: true, config: HOME, hass: { state: "empty" } },
];
