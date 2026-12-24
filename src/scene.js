// ---------------------------------------------------------------------------
// The header's scene: a living room seen by a radar on its wall, someone walking and someone still on the sofa,
// both, or nobody
// ---------------------------------------------------------------------------
import { GRADIENTS, GROUND_TILE, OBJECTS, SITTER, WALKER, WALL_TILE } from "./scene-art.js";

// Drawn by day in a 520 × 90 box, whose right half holds the scene and whose 10 px ground is at its bottom. What never
// moves (scene-art.js) ships as images set in the style sheet: the wall and the ground repeat over any width, the
// objects are anchored to the right edge. What moves or tells the state is drawn over them in a light inline SVG, without
// ids: several cards share a page safely. Every animation lasts a divisor of 6 s, so that a 6 s recording loops.
export const SCENE_W = 520;

// A colour by night: the wall (`back`) and the skies go deep blue, the objects are only dimmed, their whites a bit more.
export const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back = false) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);

// The text and line settings every drawing shares.
const PEN = 'stroke-linecap="round" stroke-linejoin="round" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle"';
const image = (width, height, body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g ${PEN}>${body}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}")`;
};
const tile = ({ width, back, front }, height, night) => `${image(width, height, tone(back, night, true) + tone(front, night))} right 0 top 0 / ${width}px ${height}px repeat-x`;

const sheets = new Map();
// The style rules of the images, set apart from the header: they are long and change only with the state and the night.
export const sceneStyle = (state, night) => {
  const key = `${state} ${night}`;
  if (!sheets.has(key)) {
    const objects = `<defs>${GRADIENTS}</defs>${OBJECTS.join("")}`;
    sheets.set(
      key,
      `  .banner { background: ${tile(WALL_TILE, 80, night)}; }
  .scene-art { background: ${image(SCENE_W, 80, tone(objects, night))} 0 0 / ${SCENE_W}px 80px no-repeat; }
  .strip { background: ${tile(GROUND_TILE, 10, night)}; }`,
    );
  }
  return sheets.get(key);
};

// A label over someone's head: how far, or for how long.
const tag = (x, text, fill) => {
  const w = Math.max(24, 5 * text.length + 12);
  return `<rect x="${x - w / 2}" y="4.5" width="${w}" height="13" rx="6.5" fill="#ffffff" stroke="#b9c4d2" stroke-width=".6"/><text x="${x}" y="14" font-size="8.6" fill="${fill}">${text}</text>`;
};
const ring = (x, stroke) => `<ellipse class="spot" cx="${x}" cy="79" rx="23" ry="4" fill="none" stroke="${stroke}" stroke-width="2.2"/>`;
// The waves of the radar.
const WAVES = [["M294.9 40.3A13 13 0 0 1 287.9 53.6", 0.95], ["M304.8 39A23 23 0 0 1 292.4 62.5", 0.75], ["M349.3 33.2A68 68 0 0 1 339.7 78", 0.4]];

// `state`: "both", "move", "still", "empty" or "off"; `move` and `still`: the labels over them.
export const sceneSvg = (state, night, { move = "", still = "" } = {}) => {
  const blue = night ? "#7cc4ff" : "#1e88e5";
  const walks = state === "both" || state === "move";
  const sits = state === "both" || state === "still";
  const people = `${sits ? SITTER : ""}${walks ? `<g class="walk">${WALKER}</g>` : ""}`;
  const waves = state === "off" ? "" : WAVES.map(([d, o], i) => `<g class="wave w${i}"><path d="${d}" fill="none" stroke="${blue}" stroke-width="2.3" opacity="${o}"/></g>`).join("");
  const moon = night ? '<circle cx="455" cy="16" r="4.4" fill="#f1ecd2"/><circle cx="453.5" cy="15" r="1.1" fill="#cfc8a6"/>' : "";
  const body = `${moon}${tone(people, night)}<circle class="led" cx="282" cy="42" r="2.1" fill="${state === "off" ? "#e53935" : "#4cd964"}"/>${waves}
    ${sits ? ring(434, "#8e44ad") : ""}${walks ? ring(334, "#43a047") : ""}${walks && move ? tag(330, move, "#1f6b30") : ""}${sits && still ? tag(424, still, "#6a2d85") : ""}`;
  return `<svg class="scene" viewBox="0 0 ${SCENE_W} 80" aria-hidden="true" focusable="false"><g ${PEN}>${body}</g></svg>`;
};
