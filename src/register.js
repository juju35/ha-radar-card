// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { VERSION } from "./core.js";
import { RadarCard } from "./full-card.js";
import { RadarMiniCard } from "./mini-card.js";
import { RadarCardEditor, RadarMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("radar-card", RadarCard);
define("radar-mini-card", RadarMiniCard);
define("radar-card-editor", RadarCardEditor);
define("radar-mini-card-editor", RadarMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "radar-card",
    name: "Radar Card",
    description: "A room seen from above by a presence radar (LD2450): the people in it as they move, the detection zones drawn on the plan and the day of each zone.",
  },
  {
    type: "radar-mini-card",
    name: "Radar Mini Card",
    description: "How many people are in the room and where, on one line, with a detail button to the full card.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type))
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-radar-card" });
}

console.info(
  `%c RADAR-CARD %c v${VERSION} `,
  "color: white; background: #1e6fb8; font-weight: 700;",
  "color: #1e6fb8; background: white; font-weight: 700;",
);
