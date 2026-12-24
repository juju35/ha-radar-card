import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { mockHass, NOW, PATH } from "../scripts/screenshots/mock.mjs";
import { load } from "./load.mjs";

const mc = load(["radarsOf", "peopleOf", "zonesOf", "pictureOf", "toEntity", "dayStart", "staysOf", "isPassage", "ensureHistory", "store", "STRINGS", "ICONS", "sceneSvg", "sceneStyle", "nightColour", "RadarCard", "RadarMiniCard", "RadarMiniCardEditor"]);
const TZ = "Europe/Paris";
const H = 3600000;
const plain = (x) => JSON.parse(JSON.stringify(x));
beforeEach(() => mc.store.data.clear());

const NAMES = { zone_1: "Sofa", zone_2: "Desk", zone_3: "Entrance" };
const card = (Cls, config = {}, hass = mockHass()) => {
  const el = new Cls();
  el._now = () => NOW;
  el._config = { type: "custom:x", ...config };
  el._hass = hass;
  el._update = () => {};
  return el;
};
const render = (el) => {
  el._collect();
  return el._render();
};
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const click = (el, action, arg = "") => el._click({ composedPath: () => [{ dataset: { action, arg } }], detail: 1 });
const withDay = async (hass) => {
  await mc.ensureHistory(hass, [1, 2, 3].map((n) => `sensor.living_radar_zone_${n}_all_target_count`), mc.dayStart(NOW, TZ), NOW);
  return hass;
};

test("a radar is a device that gives positions, whatever else ESPHome runs", () => {
  const hass = mockHass();
  hass.entities["sensor.kitchen_target_temperature"] = { entity_id: "sensor.kitchen_target_temperature", device_id: "oven" };
  hass.entities["sensor.other_target_count"] = { entity_id: "sensor.other_target_count", device_id: "counter" };
  const radars = mc.radarsOf(hass);
  assert.deepEqual([...radars.keys()], ["radar1"]);
  const r = radars.get("radar1");
  assert.equal(r.count, "sensor.living_radar_presence_target_count");
  assert.deepEqual(Object.keys(r.counts), ["1", "2", "3"]);
});

test("the people: empty slots left out, metres whatever the unit", () => {
  for (const unit of ["mm", "in"]) {
    const hass = mockHass({ unit });
    const people = mc.peopleOf(hass, mc.radarsOf(hass).get("radar1"));
    assert.equal(people.length, 2);
    assert.ok(Math.abs(people[0].x - 1.48) < 0.001 && Math.abs(people[0].y - 3.38) < 0.001);
    assert.deepEqual(plain(people.map((p) => p.moving)), [false, true]);
    assert.ok(Math.abs(people[1].speed - 0.78) < 0.001);
  }
  const gone = mockHass({ state: "off" });
  assert.deepEqual(plain(mc.peopleOf(gone, mc.radarsOf(gone).get("radar1"))), []);
});

test("the zones: set or not, their name, their count or the people in them", () => {
  const hass = mockHass({ zones: { 1: { box: [100, 2850, 2800, 4400], stays: [] }, 2: { box: [0, 0, 0, 0], stays: [] } } });
  const r = mc.radarsOf(hass).get("radar1");
  const zones = mc.zonesOf(hass, r, { zone_1: "Canapé" }, mc.peopleOf(hass, r), (n) => `Zone ${n}`);
  assert.deepEqual(plain(zones.map((z) => [z.name, !!z.rect])), [["Canapé", true], ["Zone 2", false]]);
  assert.equal(zones[0].icon, mc.ICONS.sofa);
  assert.equal(zones[1].icon, mc.ICONS.zone);
  // Without a count from the radar, the people are counted in the rectangle.
  delete r.counts[1];
  assert.equal(mc.zonesOf(hass, r, {}, mc.peopleOf(hass, r), String)[0].count, 1);
});

test("a distance goes back in the unit, the step and the limits of the entity", () => {
  assert.equal(mc.toEntity({ attributes: { unit_of_measurement: "mm", step: 10, min: -3000, max: 3000 } }, 1.234), 1230);
  assert.equal(mc.toEntity({ attributes: { unit_of_measurement: "mm", min: -3000, max: 3000 } }, -4), -3000);
  assert.equal(mc.toEntity({ attributes: { unit_of_measurement: "in", step: 0.1 } }, 1), 39.4);
});

test("midnight in Home Assistant's time zone, the days the clocks change too", () => {
  assert.equal(mc.dayStart(NOW, TZ), Date.parse("2026-06-23T00:00:00+02:00"));
  assert.equal(mc.dayStart(Date.parse("2026-03-29T12:00:00+02:00"), TZ), Date.parse("2026-03-29T00:00:00+01:00"));
  assert.equal(mc.dayStart(Date.parse("2026-10-25T12:00:00+01:00"), TZ), Date.parse("2026-10-25T00:00:00+02:00"));
});

test("the stays: from midnight, short absences left out, up to now", () => {
  const from = mc.dayStart(NOW, TZ);
  const at = (h) => from + h * H;
  const rows = [{ at: at(-1), state: "1" }, { at: at(1), state: "0" }, { at: at(8), state: "1" }, { at: at(9), state: "0" }, { at: at(9) + 20000, state: "2" }, { at: at(10), state: "unavailable" }];
  const live = { state: "1", last_changed: new Date(at(18)).toISOString() };
  assert.deepEqual(plain(mc.staysOf(rows, live, from, NOW)), [[from, at(1)], [at(8), at(10)], [at(18), NOW]]);
  assert.deepEqual(plain(mc.staysOf([], null, from, NOW)), []);
  const pass = [1, 2, 3].map((h) => [at(h), at(h) + 30000]);
  assert.equal(mc.isPassage(pass), true);
  assert.equal(mc.isPassage(pass.slice(1)), false);
  assert.equal(mc.isPassage([...pass, [at(4), at(8)], [at(9), at(12)], [at(13), at(15)], [at(16), at(17)]]), false);
});

test("the history is asked once for several cards, again after five minutes; no recorder is no error", async () => {
  let calls = 0;
  const hass = { callWS: async () => ({ a: [{ s: "1", lu: 5 * ++calls }] }) };
  await Promise.all([mc.ensureHistory(hass, ["a"], 0, 1000), mc.ensureHistory(hass, ["a"], 0, 1000)]);
  assert.equal(calls, 1);
  assert.deepEqual(plain(mc.store.data.get("a").rows), [{ at: 5000, state: "1" }]);
  await mc.ensureHistory(hass, ["a"], 0, 1000 + 6 * 60000);
  assert.equal(calls, 2);
  await mc.ensureHistory({ callWS: async () => Promise.reject(new Error("no")) }, ["b"], 0, 0);
  assert.equal(mc.store.data.get("b").rows, null);
});

test("the full card: who is there, the day of each zone, passes at the door", async () => {
  const hass = await withDay(mockHass());
  const said = text(render(card(mc.RadarCard, NAMES, hass)));
  for (const s of ["Living room", "2 people", "1 moving", "1 still", "Sofa occupied", "Still · 3.7 m", "0.8 m/s · 3.4 m", "1 person · 38 min", "4 h 20 min", "Free for 1 h 10 min", "5 h 45 min", "14 passes", "Last pass at 18:30"]) assert.ok(said.includes(s), `${s} in ${said}`);
});

test("nobody, the radar offline, no radar at all", async () => {
  const empty = text(render(card(mc.RadarCard, NAMES, mockHass({ state: "empty" }))));
  assert.match(empty, /Nobody/);
  assert.match(empty, /Empty for 42 min/);
  const off = render(card(mc.RadarCard, NAMES, mockHass({ state: "off" })));
  assert.match(text(off), /Offline/);
  assert.doesNotMatch(off, /data-action="edit"/);
  const none = { ...mockHass(), entities: {} };
  assert.match(text(render(card(mc.RadarCard, {}, none))), /No radar found/);
  assert.match(text(render(card(mc.RadarCard, { device: "gone" }, mockHass()))), /No radar found/);
});

test("positions alone: the plan, no zone to draw", () => {
  const html = render(card(mc.RadarCard, {}, mockHass({ source: "bare" })));
  assert.match(html, /class="who"/);
  assert.doesNotMatch(html, /data-action="edit"|class="tile/);
});

test("feet where Home Assistant uses miles", () => {
  const said = text(render(card(mc.RadarCard, NAMES, mockHass({ unit: "in" }))));
  assert.match(said, /12\.1 ft/);
  assert.doesNotMatch(said, /\d m /);
});

test("the trail follows the walker and goes with them", () => {
  const el = card(mc.RadarCard);
  for (const at of [...PATH, [-420, 3400]]) {
    el._hass = mockHass({ at });
    el._collect();
  }
  assert.equal(el._trails[2].length, 4);
  assert.match(el._render(), /class="trail"/);
  el._hass = mockHass({ state: "still" });
  el._collect();
  assert.deepEqual(Object.keys(el._trails), ["1"]);
});

test("left and right can be swapped", () => {
  const x = (config) => Number(render(card(mc.RadarCard, config)).match(/class="who" style="transform:translate\(([\d.]+)px/)[1]);
  assert.ok(Math.abs(x({}) + x({ mirror: true }) - 494) < 0.2);
});

test("drawing: a corner moves within the reach of the radar, the zone keeps its size when it moves", () => {
  const el = card(mc.RadarCard, NAMES);
  render(el);
  click(el, "edit");
  assert.equal(el._edit.n, "1");
  const before = { ...el._edit.rects[1] };
  el._resize("x2y2", before, 5, 5);
  assert.deepEqual(plain(el._edit.rects[1]), { x1: 0.1, y1: 2.85, x2: 3, y2: 6 });
  el._resize("x1y1", before, 9, 9);
  assert.ok(el._edit.rects[1].x2 - el._edit.rects[1].x1 >= 0.299);
  el._resize("all", before, -9, 0);
  assert.equal(el._edit.rects[1].x1, -3);
  assert.ok(Math.abs(el._edit.rects[1].x2 - el._edit.rects[1].x1 - 2.7) < 1e-9);
  el._nudge({ key: "ArrowDown", shiftKey: false, preventDefault() {}, composedPath: () => [{ dataset: { grip: "all" } }] });
  assert.ok(Math.abs(el._edit.rects[1].y1 - 2.95) < 1e-9);
});

test("drawing: only what changed is written, a removed zone goes back to zero, cancelling writes nothing", async () => {
  const hass = mockHass();
  const el = card(mc.RadarCard, NAMES, hass);
  render(el);
  click(el, "edit");
  click(el, "cancel");
  assert.equal(el._edit, null);
  click(el, "edit");
  el._edit.rects[1] = { ...el._edit.rects[1], x1: 0.5 };
  click(el, "pick", "2");
  click(el, "remove");
  await el._save();
  assert.deepEqual(plain(hass.calls), [
    ["number", "set_value", { entity_id: "number.living_radar_zone_1_x1", value: 500 }],
    ...["x1", "y1", "x2", "y2"].map((k) => ["number", "set_value", { entity_id: `number.living_radar_zone_2_${k}`, value: 0 }]),
  ]);
  assert.equal(el._edit, null);
});

test("drawing: the zones are saved whole when the card leaves the page meanwhile", async () => {
  const hass = mockHass();
  const el = card(mc.RadarCard, NAMES, hass);
  render(el);
  click(el, "edit");
  el._edit.rects[1] = null;
  const saved = el._save();
  el.disconnectedCallback();
  await saved;
  assert.equal(hass.calls.length, 4);
  assert.equal(el._saving, false);
});

test("drawing: a refusal is told, and what was drawn stays", async () => {
  const hass = mockHass();
  hass.callService = async () => Promise.reject(new Error("read only"));
  const el = card(mc.RadarCard, NAMES, hass);
  render(el);
  click(el, "edit");
  el._edit.rects[1] = { ...el._edit.rects[1], x1: 0.5 };
  await el._save();
  assert.equal(el._edit.rects[1].x1, 0.5);
  assert.match(text(el._render()), /refused: read only/);
});

test("the mini card: who is where on one line, nothing when the room is empty", () => {
  assert.match(text(render(card(mc.RadarMiniCard, NAMES))), /Sofa · 38 min 1 moving/);
  assert.equal(card(mc.RadarMiniCard, NAMES, mockHass({ state: "empty" }))._isFolded(), true);
  assert.doesNotMatch(render(card(mc.RadarMiniCard, NAMES, mockHass({ state: "empty" }))), /class="row one/);
});

test("names are escaped, furniture that makes no sense is left out", () => {
  const html = render(card(mc.RadarCard, { zone_1: "<img src=x>", title: "<b>x", furniture: [{ type: "sofa", x: "a", y: 1 }, null, { x: 1, y: 1, width: -1 }, { type: "<script>", x: 1, y: 1 }] }));
  assert.doesNotMatch(html, /<img|<script>|<b>x|NaN/);
});

test("the scene: every state by day and by night, no id, only the labels it is given", () => {
  const states = ["both", "move", "still", "empty", "off"];
  const all = states.flatMap((s) => [mc.sceneSvg(s, false, { move: "3.4 m", still: "38 min" }), mc.sceneSvg(s, true)]);
  assert.equal(new Set(all).size, 10);
  for (const s of all) {
    assert.doesNotMatch(s, / id="|NaN|undefined/);
    assert.deepEqual([...s.matchAll(/<text[^>]*>([^<]+)/g)].map((m) => m[1]).filter((x) => !["3.4 m", "38 min"].includes(x)), []);
  }
  for (const night of [false, true]) {
    const images = [...mc.sceneStyle("both", night).matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((m) => decodeURIComponent(m[1]));
    assert.equal(images.length, 3);
    for (const svg of images) {
      const ids = new Set([...svg.matchAll(/ id='(\w+)'/g)].map((m) => m[1]));
      for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), id);
    }
  }
});

test("every language has every text, with the same placeholders", () => {
  const en = mc.STRINGS.en;
  const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");
  const vars = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  assert.equal(Object.keys(mc.STRINGS).length, 22);
  for (const [l, table] of Object.entries(mc.STRINGS)) {
    for (const k of Object.keys(en)) assert.ok(k in table, `${l}.${k}`);
    for (const [k, v] of Object.entries(table)) assert.equal(vars(v), vars(en[k] ?? en[`${base(k)}_other`]), `${l}.${k}`);
  }
});

test("the editor names every field", () => {
  const ed = new mc.RadarMiniCardEditor();
  ed.appendChild = () => {};
  ed._hass = mockHass();
  ed._config = { type: "custom:radar-mini-card", device: "radar1" };
  ed._render();
  const fields = ed._form.schema.flatMap((x) => x.schema ?? [x]);
  for (const name of ["zoom", "device", "zone_3_icon", "mirror"]) assert.ok(fields.some((s) => s.name === name), name);
  for (const s of fields) assert.notEqual(ed._form.computeLabel(s), s.name);
});
