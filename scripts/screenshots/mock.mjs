// Mock radar for the screenshots and the tests: an LD2450 of ESPHome in a fictional living room, on a fixed clock (NOW),
// with the day of its zones from the history.
export const NOW = Date.parse("2026-06-23T18:38:00+02:00");
const DAY = Date.parse("2026-06-23T00:00:00+02:00");
const H = 3600000;

// [x1, y1, x2, y2] in millimetres, and the stays of the day in hours.
const ZONES = {
  1: { box: [100, 2850, 2800, 4400], stays: [[9.2, 10.2], [12.6, 13.6], [15.3, 17], [18, null]] },
  2: { box: [-2900, 1500, -1800, 3300], stays: [[8.3, 12.2], [14, 15], [16.62, 17.47]] },
  3: { box: [-1250, 4950, 900, 5900], stays: [7.4, 7.7, 8.1, 8.25, 9.15, 10.2, 12.25, 12.5, 13.6, 13.95, 15.2, 17, 17.95, 18.5].map((h) => [h, h + 0.013]) },
};
// Where the walker came from, seen before the last position.
export const PATH = [[-900, 5200], [-620, 4700], [-480, 4100]];
const LAST = [-420, 3400];

// `state`: "both" (one moving, one on the sofa), "still", "move", "empty" or "off"; `at`: the walker's position;
// `source`: "esphome", or "bare" (positions alone: no zone, no count).
export const mockHass = ({ dark = false, state = "both", at = LAST, source = "esphome", zones = ZONES, unit = "mm", calls = [] } = {}) => {
  const states = {};
  const entities = {};
  const rows = {};
  const add = (object, value, attributes = {}, since = NOW - 60000) => {
    const [domain, name] = object.split(".");
    const entity_id = `${domain}.living_radar_${name}`;
    states[entity_id] = { entity_id, state: state === "off" ? "unavailable" : String(value), attributes, last_changed: new Date(since).toISOString(), last_updated: new Date(since).toISOString() };
    entities[entity_id] = { entity_id, device_id: "radar1", platform: "esphome", labels: [] };
    return entity_id;
  };
  const walks = state === "both" || state === "move";
  const sits = state === "both" || state === "still";
  const k = unit === "in" ? 1 / 25.4 : 1;
  const people = [sits && { x: 1480, y: 3380, speed: 0 }, walks && { x: at[0], y: at[1], speed: -780 }].filter(Boolean);
  for (const n of [1, 2, 3]) {
    const p = people[n - 1] ?? { x: 0, y: 0, speed: 0 };
    add(`sensor.target_${n}_x`, p.x * k, { unit_of_measurement: unit });
    add(`sensor.target_${n}_y`, p.y * k, { unit_of_measurement: unit });
    if (source === "bare") continue;
    add(`sensor.target_${n}_speed`, p.speed, { unit_of_measurement: "mm/s" });
    add(`sensor.target_${n}_distance`, Math.round(Math.hypot(p.x, p.y)) * k, { unit_of_measurement: unit });
  }
  if (source === "esphome") {
    const empty = NOW - 42 * 60000;
    add("sensor.presence_target_count", people.length, {}, people.length ? NOW - 60000 : empty);
    add("sensor.still_target_count", sits ? 1 : 0);
    add("sensor.moving_target_count", walks ? 1 : 0);
    for (const [n, z] of Object.entries(zones)) {
      ["x1", "y1", "x2", "y2"].forEach((c, i) => {
        add(`number.zone_${n}_${c}`, z.box[i] * k, { unit_of_measurement: unit, min: (c[0] === "x" ? -3000 : 0) * k, max: (c[0] === "x" ? 3000 : 6000) * k, step: 1 });
      });
      const stays = z.stays.map(([a, b]) => [a, b ?? (sits ? null : 18.3)]);
      const inside = stays.at(-1)?.[1] === null;
      const last = stays.at(-1)?.at(inside ? 0 : 1);
      const id = add(`sensor.zone_${n}_all_target_count`, inside ? 1 : 0, {}, last ? DAY + last * H : DAY - H);
      add(`sensor.zone_${n}_still_target_count`, inside ? 1 : 0);
      rows[id] = [{ s: "0", lu: (DAY - H) / 1000 }, ...stays.flatMap(([a, b]) => [{ s: "1", lu: (DAY + a * H) / 1000 }, ...(b === null ? [] : [{ s: "0", lu: (DAY + b * H) / 1000 }])])];
    }
  }
  return {
    language: "en",
    locale: { language: "en", number_format: "language", time_format: "24" },
    themes: { darkMode: dark },
    user: { is_admin: true, name: "Admin" },
    config: { components: ["esphome"], time_zone: "Europe/Paris", unit_system: { length: unit === "in" ? "mi" : "km" } },
    areas: { living: { area_id: "living", name: "Living room" } },
    states,
    entities,
    devices: { radar1: { id: "radar1", name: "Living radar", area_id: "living" } },
    calls,
    callService: async (...args) => {
      calls.push(args);
    },
    callWS: async (msg) => {
      if (msg.type === "history/history_during_period") return Object.fromEntries(msg.entity_ids.filter((id) => rows[id]).map((id) => [id, rows[id]]));
      throw { code: "unknown_command", message: `${msg.type} unknown` };
    },
  };
};
