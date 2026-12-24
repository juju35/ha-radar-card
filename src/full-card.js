// ---------------------------------------------------------------------------
// The full card: the room seen from above with the people in it, the zones and their day, the drawing of the zones
// ---------------------------------------------------------------------------
import { IllustratedCard } from "./base-card.js";
import { ICONS } from "./core.js";
import { esc, svgIcon } from "./helpers.js";
import { dayStart, idsOf, isPassage, peopleOf, REACH, radarsOf, SIDE, staysOf, toEntity, zonesOf } from "./radar-data.js";
import { ensureHistory, historyOf, store } from "./store.js";

// The colour of each zone.
const LEVELS = { 1: "sleep", 2: "info", 3: "warn" };
// The plan: 494 × 372, the radar in the middle of its top edge, 56 units a metre.
const PLAN = { w: 494, h: 372, x: 247, y: 16, unit: 56 };
const TRAIL = 14;
// The smallest zone that can be drawn, in metres.
const LEAST = 0.3;
const CORNERS = ["x1y1", "x2y1", "x1y2", "x2y2"];
const FEET = 0.3048;

export class RadarCard extends IllustratedCard {
  constructor() {
    super();
    // The zones being drawn: { n, rects }, or null; what is dragged; where each person went.
    this._edit = null;
    this._drag = null;
    this._trails = {};
    this._saving = false;
    this.shadowRoot.addEventListener("pointerdown", (ev) => this._grab(ev));
    this.shadowRoot.addEventListener("pointermove", (ev) => this._move(ev));
    for (const type of ["pointerup", "pointercancel"]) this.shadowRoot.addEventListener(type, () => this._release());
    this.shadowRoot.addEventListener("keydown", (ev) => this._nudge(ev));
  }

  static getConfigElement() {
    return document.createElement("radar-card-editor");
  }

  getCardSize() {
    return this._isFolded() ? 3 : 10 + 2 * (this._zones?.length ?? 3);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._edit = null;
    this._drag = null;
    this._trails = {};
  }

  _setZoom(zoomed) {
    if (!zoomed) this._edit = null;
    super._setZoom(zoomed);
  }

  _title() {
    const d = this._hass.devices?.[this._radar?.id];
    return this._hass.areas?.[d?.area_id]?.name || d?.name_by_user || d?.name || this._t("radar");
  }

  // The radar shown: the one of the options (a device), else the first by name.
  _find() {
    const radars = radarsOf(this._hass);
    if (this._config.device) return radars.get(this._config.device) ?? null;
    const name = (r) => this._hass.devices?.[r.id]?.name ?? "";
    return [...radars.values()].sort((a, b) => name(a).localeCompare(name(b)))[0] ?? null;
  }

  // What the render depends on: language, theme, the registries, the states of the radar, the minute.
  _signature() {
    const h = this._hass;
    if (h.entities !== this._entities || this._config !== this._from) {
      this._entities = h.entities;
      this._from = this._config;
      this._radar = this._find();
      this._ids = this._radar ? idsOf(this._radar) : [];
    }
    return [h.language, h.locale, h.themes?.darkMode, h.devices, h.areas, h.entities, store.rev, Math.floor(this._now() / 60000), ...this._ids.map((id) => h.states?.[id])];
  }

  _collect() {
    this._signature();
    const r = this._radar;
    if (!r) return;
    const states = this._ids.map((id) => this._hass.states?.[id]);
    this._gone = states.every((st) => !st || st.state === "unavailable");
    this._people = this._gone ? [] : peopleOf(this._hass, r);
    this._zones = zonesOf(this._hass, r, this._config, this._people, (n) => this._t("zone_n", { n: this._num(Number(n)) })).map((z) => ({ ...z, level: LEVELS[z.n] }));
    for (const n of Object.keys(this._trails)) if (!this._people.some((p) => p.n === n)) delete this._trails[n];
    for (const p of this._people) {
      const trail = (this._trails[p.n] ??= []);
      const last = trail.at(-1);
      if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.12) trail.push({ x: p.x, y: p.y });
      if (trail.length > TRAIL) trail.shift();
    }
    this._from0 = dayStart(this._now(), this._hass.config?.time_zone);
    for (const z of this._zones) {
      const rows = z.id ? historyOf(z.id, this._from0) : null;
      z.stays = rows && staysOf(rows, this._hass.states?.[z.id], this._from0, this._now());
      z.passage = !!z.stays && isPassage(z.stays);
      z.since = z.id ? Date.parse(this._hass.states?.[z.id]?.last_changed) : null;
      // Someone who sits down with someone else changes the count, not the stay.
      if (z.count && z.stays?.length) z.since = Math.min(z.since || Infinity, z.stays.at(-1)[0]);
    }
  }

  _loadData() {
    if (!this._zones || !this._onScreen() || this._isFolded() || this._config.show_zones === false) return;
    const ids = this._zones.map((z) => z.id).filter(Boolean);
    if (ids.length) ensureHistory(this._hass, ids, this._from0, this._now());
  }

  _emptyText() {
    return this._radar ? null : this._t("no_radar");
  }

  _level() {
    return this._gone ? "alert" : this._people.length ? "ok" : "na";
  }

  _pillText() {
    if (this._gone) return this._t("offline");
    return this._people.length ? this._p("people", this._people.length) : this._t("nobody");
  }

  _taken() {
    return this._zones.filter((z) => z.count > 0 && (z.rect || !z.editable));
  }

  _statsText() {
    if (this._gone) return [];
    const moving = this._people.filter((p) => p.moving).length;
    const still = this._people.length - moving;
    if (!this._people.length) {
      const st = this._hass.states?.[this._radar.count];
      const since = st && Number(st.state) === 0 ? Date.parse(st.last_changed) : null;
      return since ? [this._t("empty_for", { d: this._duration(this._now() - since) })] : [];
    }
    const taken = this._taken();
    return [moving && this._t("moving", { n: this._num(moving) }), still && this._t("still_n", { n: this._num(still) }), taken.length && this._t("occupied", { name: taken[0].name })].filter(Boolean);
  }

  _scene() {
    if (this._gone) return "off";
    const moving = this._people.some((p) => p.moving);
    const still = this._people.some((p) => !p.moving);
    return moving && still ? "both" : moving ? "move" : still ? "still" : "empty";
  }

  // Over the one who walks, how far; over the one who sits, for how long when a zone tells it.
  _sceneInfo() {
    const mover = this._people.find((p) => p.moving);
    const stay = this._taken().find((z) => !z.passage && z.since);
    return { move: mover ? this._length(mover.distance) : "", still: stay ? this._duration(this._now() - stay.since, true) : "" };
  }

  // "41 min", "3 h 12 min", "2 d"; `short` leaves the minutes out past an hour.
  _duration(ms, short = false) {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return this._t("dur_min", { n: this._num(m) });
    const h = Math.floor(m / 60);
    if (h < 24) return [this._t("dur_h", { n: this._num(h) }), !short && m % 60 ? this._t("dur_min", { n: this._num(m % 60) }) : ""].filter(Boolean).join(" ");
    return this._t("dur_d", { n: this._num(Math.floor(h / 24)) });
  }

  // Feet and miles where Home Assistant uses them.
  _feet() {
    return this._hass.config?.unit_system?.length === "mi";
  }

  _length(m) {
    const f = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    return this._feet() ? `${this._num(m / FEET, f)} ft` : `${this._num(m, f)} m`;
  }

  _speed(v) {
    const f = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    return this._feet() ? `${this._num(v / FEET, f)} ft/s` : `${this._num(v, f)} m/s`;
  }

  // ── The plan ──

  _side() {
    return this._config.mirror === true ? -1 : 1;
  }

  // Metres to the units of the plan.
  _px(x) {
    return PLAN.x + this._side() * x * PLAN.unit;
  }

  _py(y) {
    return PLAN.y + y * PLAN.unit;
  }

  _rectOf(z) {
    return this._edit ? this._edit.rects[z.n] : z.rect;
  }

  _frame(r) {
    const [a, b] = [this._px(r.x1), this._px(r.x2)].sort((p, q) => p - q);
    return { x: a, y: this._py(r.y1), w: b - a, h: (r.y2 - r.y1) * PLAN.unit };
  }

  _plan() {
    const f = (v) => v.toFixed(1);
    const { x, y, unit, w, h } = PLAN;
    const at = (r, deg) => `${f(x + r * Math.sin((deg * Math.PI) / 180))} ${f(y + r * Math.cos((deg * Math.PI) / 180))}`;
    const arc = (r) => `M${at(r, -60)}A${f(r)} ${f(r)} 0 0 0 ${at(r, 60)}`;
    const step = this._feet() ? 5 * FEET : 1;
    const rings = [];
    for (let m = step; m < REACH - 0.1; m += step) rings.push(m);
    const zones = this._zones
      .filter((z) => this._rectOf(z))
      .map((z) => {
        const b = this._frame(this._rectOf(z));
        const on = this._edit?.n === z.n;
        const box = `x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" rx="4"`;
        const grips = on
          ? CORNERS.map((c) => {
              const r = this._edit.rects[z.n];
              return `<circle class="grip" data-grip="${c}" cx="${f(this._px(r[c.slice(0, 2)]))}" cy="${f(this._py(r[c.slice(2)]))}" r="9"/>`;
            }).join("")
          : "";
        return `<g class="s-${z.level}" data-key="z${z.n}"><rect class="zone${on ? " on" : ""}${z.count && !this._edit ? " busy" : ""}" ${box}${on ? ` data-grip="all" tabindex="0" role="img" aria-label="${esc(z.name)}"` : ""}/>${grips}</g>`;
      })
      .join("");
    const people = this._people
      .map((p) => {
        const [px, py] = [this._px(p.x), this._py(p.y)];
        const trail = this._trails[p.n] ?? [];
        const path = p.moving && trail.length > 1 ? `<path class="trail" d="M${trail.map((q) => `${f(this._px(q.x))} ${f(this._py(q.y))}`).join("L")}"/>` : "";
        return `<g class="s-${p.moving ? "ok" : "sleep"}" data-key="p${p.n}">${path}<g class="who" style="transform:translate(${f(px)}px,${f(py)}px)"><circle class="halo" r="17"/><circle class="dot" r="10"/></g></g>`;
      })
      .join("");
    const names = this._zones
      .filter((z) => this._rectOf(z))
      .map((z) => {
        const b = this._frame(this._rectOf(z));
        return `<span class="zname s-${z.level}" data-key="n${z.n}" style="left:${f((Math.max(0, b.x + (this._edit?.n === z.n ? 14 : 0)) / w) * 100)}%;top:${f((b.y / h) * 100)}%">${esc(z.name)}</span>`;
      })
      .join("");
    const metres = rings.map((m) => `<span class="mtr" style="left:${f(((x + m * unit * 0.72) / w) * 100)}%;top:${f(((y + m * unit * 0.69) / h) * 100)}%">${esc(this._feet() ? `${this._num(Math.round(m / FEET))} ft` : `${this._num(m)} m`)}</span>`).join("");
    const label = [this._pillText(), ...this._statsText()].join(", ");
    return `<div class="plan${this._edit ? " drawing" : ""}">
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
        <path class="beam" d="M${x} ${y}L${at(REACH * unit, -60)}A${REACH * unit} ${REACH * unit} 0 0 0 ${at(REACH * unit, 60)}Z"/>
        <path class="rings" d="${rings.map((m) => arc(m * unit)).join("")}"/>${this._furniture()}${zones}${people}
        <rect class="unit" x="${x - 15}" y="4" width="30" height="12" rx="3"/><rect class="chip" x="${x - 10}" y="7" width="20" height="5" rx="1"/>
      </svg>${this._edit ? "" : metres}${names}</div>`;
  }

  // The furniture of the options, for the eye only: { type, x, y, width, depth }, x and y at its centre, in metres.
  _furniture() {
    const list = Array.isArray(this._config.furniture) ? this._config.furniture : [];
    const f = (v) => v.toFixed(1);
    return list
      .map((o) => {
        const [x, y, w, d] = [o?.x, o?.y, o?.width ?? 1, o?.depth ?? o?.width ?? 1].map(Number);
        if (![x, y, w, d].every(Number.isFinite) || w <= 0 || d <= 0) return "";
        const [W, D] = [w * PLAN.unit, d * PLAN.unit];
        const [L, T] = [this._px(x) - W / 2, this._py(y) - D / 2];
        const box = (a, b, c, e, r) => `<rect x="${f(a)}" y="${f(b)}" width="${f(c)}" height="${f(e)}" rx="${r}"/>`;
        if (o.type === "sofa") {
          const side = o.back === "top" ? T : T + D * 0.7;
          return `<g class="thing">${box(L, T, W, D, 8)}${box(L, side, W, D * 0.3, 6)}${box(L, T, W * 0.11, D, 6)}${box(L + W * 0.89, T, W * 0.11, D, 6)}</g>`;
        }
        if (o.type === "bed") return `<g class="thing">${box(L, T, W, D, 5)}${box(L + W * 0.08, T + D * 0.05, W * 0.38, D * 0.2, 4)}${box(L + W * 0.54, T + D * 0.05, W * 0.38, D * 0.2, 4)}${box(L, T + D * 0.32, W, D * 0.68, 5)}</g>`;
        if (o.type === "round") return `<g class="thing"><circle cx="${f(this._px(x))}" cy="${f(this._py(y))}" r="${f(W / 2)}"/></g>`;
        if (o.type === "door") return `<g class="thing"><path d="M${f(L)} ${f(T + W)}V${f(T)}A${f(W)} ${f(W)} 0 0 1 ${f(L + W)} ${f(T + W)}" fill="none"/></g>`;
        if (o.type === "plant") {
          const [cx, cy, r] = [this._px(x), this._py(y), W / 2];
const leaves = [[0, 0, 0.62], [-0.42, -0.38, 0.4], [0.42, 0.34, 0.4]].map(([a, b, k]) => `<circle class="leaf" cx="${f(cx + a * r)}" cy="${f(cy + b * r)}" r="${f(k * r)}"/>`).join("");
          return `<g class="thing"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>${leaves}</g>`;
        }
        return `<g class="thing">${box(L, T, W, D, 4)}</g>`;
      })
      .join("");
  }

  _body() {
    const plan = this._config.show_plan === false && !this._edit ? "" : this._plan();
    if (this._edit) return `${plan}${this._tools()}`;
    const legend = this._people.length
      ? this._people.map((p) => `<span class="leg s-${p.moving ? "ok" : "sleep"}"><i></i>${esc(`${p.moving ? this._speed(p.speed) : this._t("still")} · ${this._length(p.distance)}`)}</span>`).join("")
      : `<span class="leg s-na"><i></i>${esc(this._t(this._gone ? "offline" : "nobody"))}</span>`;
    const draw = this._config.edit_zones !== false && !this._gone && this._zones.some((z) => z.editable) ? this._button("edit", this._t("zones"), { icon: ICONS.edit }) : "";
    return `${plan}<div class="under"><div class="legs">${legend}</div>${draw}</div>${this._config.show_zones === false ? "" : this._days()}`;
  }

  // ── The zones and their day ──

  _days() {
    const zones = this._zones.filter((z) => z.rect || !z.editable);
    if (!zones.length) return "";
    const span = 86400000;
    const rows = zones.map((z) => {
      const busy = z.count > 0;
      const stays = z.stays;
      const last = stays?.at(-1);
      const line = busy
        ? [this._p("people", z.count), z.since ? this._duration(this._now() - z.since) : ""].filter(Boolean).join(" · ")
        : z.passage
          ? this._t("last_pass", { h: this._hour(last[1]) })
          : last
            ? this._t("free_for", { d: this._duration(this._now() - last[1]) })
            : this._t("free");
      const total = stays ? (z.passage ? this._p("passes", stays.length) : stays.length ? this._duration(stays.reduce((s, [a, b]) => s + b - a, 0)) : "") : "";
      const bars = (stays ?? []).map(([a, b]) => `<b style="left:${(((a - this._from0) / span) * 100).toFixed(2)}%;width:${Math.max(0.5, ((b - a) / span) * 100).toFixed(2)}%"></b>`).join("");
      return `<button class="tile zrow s-${z.level}${busy ? " hot" : ""}" data-key="d${z.n}" data-action="more" data-arg="${esc(z.id ?? "")}">
        <span class="zhead"><span class="ci">${this._icon(z.icon)}</span><span class="col"><span class="nm">${esc(z.name)}</span><span class="sm">${esc(line)}</span></span>${
          total ? `<span class="right"><span class="tot ctx">${esc(total)}</span><span class="sm">${esc(this._t("today"))}</span></span>` : ""
        }</span>${stays ? `<span class="day">${bars}</span>` : ""}</button>`;
    });
    const hours = zones.some((z) => z.stays) ? `<div class="hours">${[0, 6, 12, 18, 24].map((h) => `<span>${esc(this._t("dur_h", { n: this._num(h) }))}</span>`).join("")}</div>` : "";
    return `${rows.join("")}${hours}`;
  }

  // ── Drawing the zones ──

  _tools() {
    const { n, rects } = this._edit;
    const zones = this._zones.filter((z) => z.editable);
    const chips = zones
      .map((z) => `<button class="chipz s-${z.level}" data-action="pick" data-arg="${z.n}" aria-pressed="${z.n === n}">${rects[z.n] ? "" : svgIcon(ICONS.plus)}<span>${esc(z.name)}</span></button>`)
      .join("");
    const r = rects[n];
    const size = r ? `${this._length(r.x2 - r.x1)} × ${this._length(r.y2 - r.y1)}` : "";
    const off = this._saving ? " disabled" : "";
    return `<div class="under"><div class="legs">${chips}</div><span class="sm">${esc(size)}</span></div>
      <span class="sm">${esc(this._t("drag"))}</span>
      <div class="actions s-ok">${r ? `<span class="grow s-alert">${this._button("", this._t("remove"), { icon: ICONS.trash, primary: true, attr: `data-action="remove"${off}` })}</span>` : ""}${this._button("cancel", this._t("cancel"))}${this._button("", this._t("save"), { icon: ICONS.check, primary: true, attr: `data-action="save"${off}` })}</div>`;
  }

  _startEdit() {
    const zones = this._zones.filter((z) => z.editable);
    if (!zones.length) return;
    this._edit = { n: null, rects: Object.fromEntries(zones.map((z) => [z.n, z.rect && { ...z.rect }])) };
    this._error = null;
    this._pick((zones.find((z) => z.rect) ?? zones[0]).n);
  }

  // A zone not set yet starts as a square in front of the radar.
  _pick(n) {
    this._edit.n = n;
    this._edit.rects[n] ??= { x1: -0.6, y1: 2, x2: 0.6, y2: 3.2 };
  }

  async _save() {
    if (this._saving) return;
    this._saving = true;
    this._error = null;
    this._redraw();
    // Kept aside: the card may leave the page, and forget the drawing, before the last corner is written.
    const edit = this._edit;
    let ok = true;
    try {
      for (const z of this._zones.filter((q) => q.editable)) {
        const r = edit.rects[z.n] ?? { x1: 0, y1: 0, x2: 0, y2: 0 };
        for (const k of ["x1", "y1", "x2", "y2"]) {
          const st = this._hass.states?.[z.ids[k]];
          const value = toEntity(st, r[k]);
          if (!ok || !st || Number(st.state) === value) continue;
          ok = await this._call("number", "set_value", { entity_id: z.ids[k], value });
        }
      }
    } finally {
      this._saving = false;
    }
    if (ok && this._edit === edit) this._edit = null;
    this._redraw();
  }

  _action(action, arg) {
    if (action === "more") {
      if (arg) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: arg }, bubbles: true, composed: true }));
      return;
    }
    if (action === "edit") this._startEdit();
    else if (!this._edit) return;
    else if (action === "pick") this._pick(arg);
    else if (action === "remove") this._edit.rects[this._edit.n] = null;
    else if (action === "cancel") {
      this._edit = null;
      this._error = null;
    } else if (action === "save") {
      this._save();
      return;
    }
    this._redraw();
  }

  // Where a pointer is on the plan, in metres.
  _spot(ev) {
    const box = this.shadowRoot.querySelector(".plan svg").getBoundingClientRect();
    return { x: (this._side() * (((ev.clientX - box.left) / box.width) * PLAN.w - PLAN.x)) / PLAN.unit, y: (((ev.clientY - box.top) / box.height) * PLAN.h - PLAN.y) / PLAN.unit };
  }

  _grab(ev) {
    const grip = this._edit && !this._saving && ev.composedPath().find((n) => n.dataset?.grip);
    if (!grip) return;
    ev.preventDefault();
    this._drag = { grip: grip.dataset.grip, from: this._spot(ev), rect: { ...this._edit.rects[this._edit.n] } };
    grip.setPointerCapture?.(ev.pointerId);
  }

  _move(ev) {
    if (!this._drag || !this._edit) return;
    const at = this._spot(ev);
    this._resize(this._drag.grip, this._drag.rect, at.x - this._drag.from.x, at.y - this._drag.from.y);
  }

  _release() {
    this._drag = null;
  }

  // Moves a corner or the whole zone, within what the radar accepts, to the nearest 5 cm.
  _resize(grip, rect, dx, dy) {
    const snap = (v) => Math.round(v * 20) / 20;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const r = { ...rect };
    if (grip === "all") {
      const [mx, my] = [clamp(dx, -SIDE - r.x1, SIDE - r.x2), clamp(dy, -r.y1, REACH - r.y2)];
      const [w, h] = [r.x2 - r.x1, r.y2 - r.y1];
      r.x1 = clamp(snap(r.x1 + mx), -SIDE, SIDE - w);
      r.y1 = clamp(snap(r.y1 + my), 0, REACH - h);
      r.x2 = r.x1 + w;
      r.y2 = r.y1 + h;
    } else {
      if (grip.startsWith("x1")) r.x1 = clamp(snap(r.x1 + dx), -SIDE, r.x2 - LEAST);
      else r.x2 = clamp(snap(r.x2 + dx), r.x1 + LEAST, SIDE);
      if (grip.endsWith("y1")) r.y1 = clamp(snap(r.y1 + dy), 0, r.y2 - LEAST);
      else r.y2 = clamp(snap(r.y2 + dy), r.y1 + LEAST, REACH);
    }
    this._edit.rects[this._edit.n] = r;
    this._redraw();
  }

  // The keyboard: the arrows move the zone, with Shift they change its size.
  _nudge(ev) {
    const way = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[ev.key];
    if (!way || !this._edit || this._saving || !ev.composedPath().some((n) => n.dataset?.grip)) return;
    ev.preventDefault();
    const dx = way[0] * this._side();
    this._resize(ev.shiftKey ? "x2y2" : "all", this._edit.rects[this._edit.n], dx, way[1]);
  }
}
