// ---------------------------------------------------------------------------
// The radars: what their entities say, in metres, whatever their names and units
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { num, unavailableState } from "./helpers.js";

// The LD2450 of ESPHome, by the end of the entity ids its documentation gives (Target-1 X, Zone-1 X1, Zone-1 All Target
// Count…) and those of the boards sold with it.
const TARGET = /_target_?([1-3])_(x|y|speed|distance|direction)$/;
const CORNER = /_zone_?([1-3])_(x1|y1|x2|y2|begin_x|begin_y|end_x|end_y)$/;
const ZONE_COUNT = /_zone_?([1-3])_(?:(all|still|moving)_)?targets?_count$/;
const COUNT = /_(?:presence_)?target_count$/;
const ALIAS = { begin_x: "x1", begin_y: "y1", end_x: "x2", end_y: "y2" };
const METRES = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 };
const SPEEDS = { "mm/s": 0.001, "cm/s": 0.01, "m/s": 1, "km/h": 1 / 3.6, "in/s": 0.0254, "ft/s": 0.3048, mph: 0.44704 };

// How far the radar sees, in metres.
export const REACH = 6;
export const SIDE = 3;

// device id → the entities of each radar.
export const radarsOf = (hass) => {
  const radars = new Map();
  for (const e of Object.values(hass.entities || {})) {
    if (!e.device_id) continue;
    const id = e.entity_id;
    const at = id.indexOf(".");
    const domain = id.slice(0, at);
    const name = `_${id.slice(at + 1)}`;
    const put = (group, key, prop) => {
      if (!radars.has(e.device_id)) radars.set(e.device_id, { id: e.device_id, targets: {}, corners: {}, counts: {}, count: null });
      const r = radars.get(e.device_id);
      if (group) (r[group][key] ??= {})[prop] = id;
      else r.count = id;
    };
    if (domain === "sensor" || domain === "text_sensor") {
      const target = name.match(TARGET);
      const zone = name.match(ZONE_COUNT);
      if (target) put("targets", target[1], target[2]);
      else if (zone) put("counts", zone[1], zone[2] || "all");
      else if (COUNT.test(name) && !/_(still|moving)_target_count$/.test(name)) put(null);
    } else if (domain === "number") {
      const corner = name.match(CORNER);
      if (corner) put("corners", corner[1], ALIAS[corner[2]] || corner[2]);
    }
  }
  // A device is a radar when it gives the position of someone.
  for (const [id, r] of radars) if (!Object.values(r.targets).some((t) => t.x && t.y)) radars.delete(id);
  return radars;
};

export const idsOf = (r) => [r.count, ...[r.targets, r.corners, r.counts].flatMap((g) => Object.values(g).flatMap((x) => Object.values(x)))].filter(Boolean);

const read = (hass, id, units, fallback) => {
  const st = id && hass.states?.[id];
  const v = unavailableState(st) ? null : num(st.state);
  return v === null ? null : v * (units[st.attributes?.unit_of_measurement] ?? units[fallback]);
};

// The people seen: where they are, how fast they move. The radar leaves an empty slot at 0, 0.
export const peopleOf = (hass, r) =>
  Object.entries(r.targets).flatMap(([n, t]) => {
    const x = read(hass, t.x, METRES, "mm");
    const y = read(hass, t.y, METRES, "mm");
    if (x === null || y === null || (!x && !y)) return [];
    const v = read(hass, t.speed, SPEEDS, "mm/s");
    const way = String(hass.states?.[t.direction]?.state ?? "").toLowerCase();
    const speed = Math.abs(v ?? 0);
    const moving = v === null ? /approach|away|moving/.test(way) : speed >= 0.05;
    return [{ n, x, y, speed, moving, distance: read(hass, t.distance, METRES, "mm") || Math.hypot(x, y) }];
  });

// The picture of a zone, from its name in the languages of the card.
const WORDS = [
  ["sofa", /sofa|couch|canap|divan|kanap|pohov|sedačk|gauč|диван|καναπ|soffa|dīvān|bank$/],
  ["desk", /desk|bureau|schreibtisch|escritori|scrivania|biurk|birou|skrivbord|psac|pracovn|стол|бюро|γραφείο|íróasztal|galds|miza/],
  ["door", /door|entr|porte|tür|puerta|porta|deur|drzwi|ușă|dør|dörr|врата|двер|ajtó|dver|vrata|durv|πόρτα|είσοδ|вход/],
  ["bed", /\bbed|\blit\b|bett|cama|letto|łóżk|\bpat\b|\bseng|säng|легл|кроват|ліжк|ágy|poste|gulta|κρεβάτι|krevet/],
  ["tv", /\btv\b|télé|tele|fernseh/],
  ["stove", /kitchen|cuisin|stove|cook|küche|herd|cocina|cucina|keuken|kuchni|bucăt|køkken|kök|кухн|konyha|kuchyn|kuhinj|virtuv|κουζίνα/],
  ["shower", /shower|douche|dusch|ducha|doccia|pryszni|duș|bruser|душ|zuhany|sprch|tuš|duša|ντους/],
];
export const pictureOf = (name) => ICONS[WORDS.find(([, words]) => words.test(String(name).toLowerCase()))?.[0] ?? "zone"];

export const inside = (p, z) => p.x > z.x1 && p.x < z.x2 && p.y > z.y1 && p.y < z.y2;

// The zones of the radar, set or not: their rectangle (null at 0, 0, 0, 0), the people in it, the entity whose history
// tells the day.
export const zonesOf = (hass, r, config, people, nameOf) =>
  [...new Set([...Object.keys(r.corners), ...Object.keys(r.counts)])].sort().map((n) => {
    const ids = r.corners[n] || {};
    const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((k) => read(hass, ids[k], METRES, "mm"));
    const known = x1 !== null && y1 !== null && x2 !== null && y2 !== null;
    const rect = known && x1 !== x2 && y1 !== y2 ? { x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2) } : null;
    const counts = r.counts[n] || {};
    const id = counts.all || counts.still || counts.moving || null;
    const sum = counts.all ? read(hass, counts.all, { "": 1 }, "") : counts.still || counts.moving ? (read(hass, counts.still, { "": 1 }, "") ?? 0) + (read(hass, counts.moving, { "": 1 }, "") ?? 0) : null;
    const name = config[`zone_${n}`] || nameOf(n);
    const icon = config[`zone_${n}_icon`];
    return { n, ids, editable: ["x1", "y1", "x2", "y2"].every((k) => ids[k]), rect, id, count: sum ?? (rect ? people.filter((p) => inside(p, rect)).length : 0), name, icon: icon ? { mdi: icon } : pictureOf(name) };
  });

// A distance in metres written to a number entity, in its unit and its step, within its limits.
export const toEntity = (st, metres) => {
  const { unit_of_measurement: unit, step, min, max } = st?.attributes ?? {};
  const s = num(step) || 1;
  const v = Math.round(metres / (METRES[unit] ?? METRES.mm) / s) * s;
  return Number(Math.min(num(max) ?? Infinity, Math.max(num(min) ?? -Infinity, v)).toFixed(3));
};

// Midnight, in Home Assistant's time zone.
export const dayStart = (now, timeZone) => {
  const f = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23", ...(timeZone ? { timeZone } : {}) });
  const past = (ms) => {
    const p = {};
    for (const { type, value } of f.formatToParts(new Date(ms))) p[type] = Number(value);
    return (p.hour * 3600 + p.minute * 60 + p.second) * 1000 + (((ms % 1000) + 1000) % 1000);
  };
  // Twice: the day the clocks change, the first answer is an hour off.
  const start = now - past(now);
  const off = past(start);
  return off ? start - (off > 43200000 ? off - 86400000 : off) : start;
};

// When someone was in a zone since `from`: [from, to] pairs, absences under a minute left out. `rows`: the states of its
// count, `live` the present one.
const GAP = 60000;
export const staysOf = (rows, live, from, now) => {
  const all = rows.map((r) => [r.at, num(r.state) > 0]);
  if (live) all.push([Math.max(from, Date.parse(live.last_changed)), num(live.state) > 0]);
  all.sort((a, b) => a[0] - b[0]);
  const stays = [];
  let since = null;
  for (const [at, on] of [...all, [now, false]]) {
    if (on && since === null) since = Math.max(at, from);
    else if (!on && since !== null) {
      const last = stays.at(-1);
      if (last && since - last[1] < GAP) last[1] = at;
      else if (at > since) stays.push([since, at]);
      since = null;
    }
  }
  return stays;
};

// People only go through some zones (a door): short stays, told as passes rather than as a time.
export const isPassage = (stays) => {
  if (stays.length < 3) return false;
  const sorted = stays.map(([a, b]) => b - a).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] < 90000;
};
