// ---------------------------------------------------------------------------
// The mini card: the header, and who is where on one line; its detail button unfolds the full card
// ---------------------------------------------------------------------------
import { RadarCard } from "./full-card.js";
import { esc } from "./helpers.js";

export class RadarMiniCard extends RadarCard {
  static get mini() {
    return true;
  }

  static getConfigElement() {
    return document.createElement("radar-mini-card-editor");
  }

  _miniLine() {
    const z = this._taken()[0];
    const moving = this._people.filter((p) => p.moving).length;
    if (!z && !moving) return "";
    const where = z ? `<span class="row s-${z.level}">${this._icon(z.icon)}<span class="nm ctx">${esc([z.name, z.since ? this._duration(this._now() - z.since) : ""].filter(Boolean).join(" · "))}</span></span>` : "<span></span>";
    return `<div class="row one ends">${where}${moving ? `<span class="leg s-ok"><i></i>${esc(this._t("moving", { n: this._num(moving) }))}</span>` : ""}</div>`;
  }
}
