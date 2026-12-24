// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

export const COMMON_STYLE = `
  :host([hide-title]) .titles .name, :host([hide-subtitle]) .titles > .stats { display: none; }
  :host { --cc-ok: var(--success-color, #43a047); --cc-warn: var(--warning-color, #ffa600); --cc-alert: var(--error-color, #db4437);
          --cc-info: var(--info-color, #1e88e5); --cc-sleep: #8e44ad; --cc-idle: var(--disabled-color, #9e9e9e);
          --cc-tile: var(--secondary-background-color, #f1f1f1); --cc-line: color-mix(in srgb, var(--divider-color, rgba(127,127,127,.2)) 80%, transparent);
          display: block; min-width: 0; }
  ha-card { overflow: hidden; position: relative; container-type: inline-size; }
  /* A size container has no width of its own content: in a parent sized by its content the card would fall to a
     few pixels. This empty grid gives it a natural width of 400 px without any minimum. */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 400px); height: 0; }
  .icon { width: 20px; height: 20px; fill: currentColor; flex: none; display: block; }
  ha-icon { --mdc-icon-size: 20px; flex: none; }
  button { all: unset; box-sizing: border-box; cursor: pointer; }
  button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  /* --c is a state's colour, --ct the same made readable as a text. */
  .s-ok { --c: var(--cc-ok); } .s-warn { --c: var(--cc-warn); } .s-alert { --c: var(--cc-alert); } .s-info { --c: var(--cc-info); }
  .s-sleep { --c: var(--cc-sleep); } .s-na { --c: var(--cc-idle); }
  .s-ok, .s-warn, .s-alert, .s-info, .s-sleep, .s-na { --ct: color-mix(in srgb, var(--c) 55%, var(--primary-text-color, #212121)); }
  .ctx { color: var(--ct); }
  .warning { padding: 16px; --c: var(--cc-warn); color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
`;

// The width of an element's whole text in its own font, in fractional pixels (scrollWidth is rounded).
export let textCtx;
export const textWidth = (el) => {
  const cs = getComputedStyle(el);
  textCtx ??= document.createElement("canvas").getContext?.("2d");
  if (!textCtx) return el.scrollWidth;
  textCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
  return Math.max(el.scrollWidth, textCtx.measureText(el.textContent.trim()).width + pad);
};

// The status pill (a dot and its label), beside the title or under the subtitle (see _fitPill).
export const PILL_STYLE = `
  .bst { flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500;
         line-height: 16px; white-space: nowrap; box-sizing: border-box; max-width: 100%; overflow: hidden;
         background: color-mix(in srgb, var(--c) 15%, transparent); color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
  .banner .bst { background: rgba(255,255,255,.82); color: #10273b; }
  .banner.night .bst { background: rgba(8,18,38,.6); color: #ffffff; }
  .bst .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
  .bst .txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  @container (max-width: 200px) { .bst { padding: 4px; } .bst .txt { display: none; } }
`;

// The illustrated header, the same on both cards: 90 px, the title on the wall at its left, the scene at its right down to
// a 10 px ground edge to edge. The scene is anchored to the right edge: a narrower card shows less of it.
export const BANNER_STYLE = `
  .banner { position: relative; height: 90px; overflow: hidden; --strip-h: 10px; --scene-w: 256px; --shift: 0px;
            --sky-text: #10273b; --sky-muted: #33495c; }
  .banner.night { --sky-text: #ffffff; --sky-muted: #d5dde6; }
  .banner .scene-box { position: absolute; right: 0; top: 0; height: 80px; width: var(--scene-w); overflow: hidden;
                       -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 0px)); mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 0px)); }
  .banner .scene-art, .banner .scene { position: absolute; right: calc(-1 * var(--shift)); top: 0; width: 520px; height: 80px; }
  .strip { position: absolute; left: 0; right: 0; bottom: 0; height: var(--strip-h); }
  .head { position: absolute; z-index: 1; left: 0; top: 0; bottom: var(--strip-h); box-sizing: border-box; right: calc(var(--scene-w) + 2px);
          display: flex; align-items: center; gap: 10px; padding: 6px 0 6px 12px; min-width: 0; color: var(--sky-text); }
  .badge { width: 40px; height: 40px; flex: none; border-radius: 50%; display: grid; place-items: center; color: var(--c); background: rgba(255,255,255,.8); }
  .night .badge { background: rgba(8,18,38,.6); }
  .badge .icon { width: 24px; height: 24px; }
  .titles { flex: 1 1 0; min-width: 0; overflow: hidden; display: flex; flex-direction: column; }
  /* The title row: the name, then the status pill right after it, when the whole name and the pill's whole label
     fit there (measured, see _fitPill); otherwise the pill takes a line of its own under the subtitle, which keeps
     one line, and when that does not fit above the strip (or on the narrowest cards) only its dot stays. */
  .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .trow > .name { flex: 0 1 auto; min-width: 2ch; }
${PILL_STYLE}  .titles.below .trow { display: contents; }
  .titles.below .bst { order: 2; align-self: flex-start; margin-top: 2px; }
  .titles.below .stats { order: 1; max-height: 16px; }
  .titles.dot-only .bst { padding: 4px; } .titles.dot-only .bst .txt { display: none; }
  .name { font-size: 16px; font-weight: 500; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* The statistics on two lines at most: a part that does not fit goes to a third line, clipped away; the "·" that
     starts a line sits in the negative margin, clipped too. */
  .stats { display: flex; flex-wrap: wrap; max-height: 32px; overflow: hidden; margin-left: -10px; font-size: 12px; line-height: 16px; color: var(--sky-muted); }
  .stats span { box-sizing: border-box; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .stats span::before { content: "·"; display: inline-block; width: 10px; text-align: center; }
  /* The radar and the one who walks stay in sight, or the one who sits when nobody walks. */
  @container (max-width: 459px) { .banner { --scene-w: 196px; --shift: 54px; --fade: 8px; } }
  @container (max-width: 399px) { .banner { --scene-w: 134px; --shift: 118px; } .banner .still { --shift: 64px; } }
  @container (max-width: 339px) { .banner { --scene-w: 98px; --shift: 156px; } .banner .still { --shift: 72px; } }
  @container (max-width: 279px) { .banner .scene-box { display: none; } .banner { --scene-w: 0px; } .banner:has(> .t1) { --scene-w: 32px; } .banner:has(> .t2) { --scene-w: 64px; } }

  /* Two buttons stacked rather than a title of two letters. */
  @container (max-width: 209px) { .tools { flex-direction: column; } .banner:has(> .t2) { --scene-w: 32px; } }

  /* ── Animations (each one a divisor of 6 s) ── */
  .scene .wave { animation: cc-wave 2s ease-in-out infinite; } .scene .w1 { animation-delay: .3s; } .scene .w2 { animation-delay: .6s; }
  .scene .spot { animation: cc-ring 2s ease-in-out infinite; }
  .scene .walk { animation: cc-walk 1s ease-in-out infinite; }
  .scene .led { animation: cc-wave 3s ease-in-out infinite; }
  @keyframes cc-wave { 0%, 60%, 100% { opacity: 1; } 30% { opacity: .35; } }
  @keyframes cc-ring { 50% { opacity: .45; } }
  @keyframes cc-walk { 50% { transform: translateY(-1px); } }
  @media (prefers-reduced-motion: reduce) { .scene * { animation: none !important; } }

  /* ── Classic header (illustration: false) ── */
  .header { display: flex; align-items: center; gap: 10px; padding: 12px 14px 0; }
  .header .stats { color: var(--secondary-text-color); }
  .header .badge { background: color-mix(in srgb, var(--c) 16%, transparent); }

  /* ── Round buttons, at the header's top right corner, frosted over the scene ── */
  .tools { position: absolute; z-index: 2; top: 6px; right: 6px; display: flex; gap: 6px; }
  .tool { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; color: #33506b; background: rgba(255,255,255,.6);
          box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
  .tool:hover { background: rgba(255,255,255,.8); }
  .night .tool { color: #ffffff; background: rgba(8,18,38,.45); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .night .tool:hover { background: rgba(8,18,38,.65); }
  .tool .icon { width: 16px; height: 16px; }
  .header > .tools { position: static; align-self: flex-start; }
  .header .tool { color: var(--secondary-text-color); background: none; box-shadow: inset 0 0 0 1px var(--divider-color, rgba(127,127,127,.3)); backdrop-filter: none; }
`;

// Rows, tiles, buttons, folding sections and popups.
export const BASE_STYLE = `
  .row { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .row > .icon, .row > ha-icon { color: var(--ct); }
  .nm { flex: 1 1 auto; min-width: 0; font-size: 14px; font-weight: 500; line-height: 18px; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; }
  .sm { font-size: 12px; line-height: 16px; color: var(--secondary-text-color); }
  .big.ctx, .sm.ctx { color: var(--ct); }
  .right { flex: 0 1 auto; min-width: 0; text-align: right; font-variant-numeric: tabular-nums; }
  .bar { height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--primary-text-color, #212121) 16%, transparent); overflow: hidden; }
  .bar > b { display: block; height: 100%; border-radius: 3px; background: var(--c); transition: width .4s; }
  .bar.wait > b { width: 34%; animation: cc-wait 2s ease-in-out infinite alternate; }
  @keyframes cc-wait { to { transform: translateX(194%); } }
  @media (prefers-reduced-motion: reduce) { .bar.wait > b { width: 100%; opacity: .5; animation: none; } }
  .content { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .one { box-sizing: border-box; padding: 10px 12px; }
  .tile { display: flex; flex-direction: column; min-width: 0; width: 100%; box-sizing: border-box; padding: 12px; border-radius: 10px; background: var(--cc-tile); }
  button.tile:hover { background: color-mix(in srgb, var(--c) 10%, var(--cc-tile)); }
  /* What matters now is outlined. */
  .tile.hot { box-shadow: inset 0 0 0 1.5px var(--c); background: color-mix(in srgb, var(--c) 9%, var(--cc-tile)); }
  .ci { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--ct); background: color-mix(in srgb, var(--c) 17%, transparent); }
  .col { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
  .col .nm { flex: none; overflow-wrap: anywhere; }
  .big { font-size: 22px; font-weight: 700; line-height: 26px; font-variant-numeric: tabular-nums; }
  .grow { flex: 1 1 auto; }
  .fold { border-top: 1px solid var(--cc-line); padding: 10px 4px 2px; }
  .foldhd { display: flex; align-items: center; gap: 8px; width: 100%; }
  .foldhd .nm { flex: 1 0 auto; } .foldhd .sm { min-width: 0; text-align: right; }
  .foldhd .icon { color: var(--secondary-text-color); transition: transform .2s ease; }
  .foldhd[aria-expanded="false"] .icon { transform: rotate(-90deg); }
  .note { font-size: 12px; line-height: 1.35; color: var(--ct); overflow-wrap: anywhere; }

  /* ── Buttons: no filled button (ha-* charter) ── */
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .btn { flex: none; display: inline-flex; align-items: center; gap: 6px; border-radius: 18px; padding: 7px 13px; font-size: 13px; font-weight: 500; line-height: 16px;
         max-width: 100%; background: transparent; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); color: var(--primary-text-color); }
  .btn:hover { background: color-mix(in srgb, var(--c, var(--cc-info)) 8%, transparent); }
  .btn.primary { border-color: color-mix(in srgb, var(--c) 60%, transparent); color: var(--ct); }
  .btn .icon { width: 16px; height: 16px; }
  /* ── Popup, at the top of the card ── */
  .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.4); display: flex; align-items: flex-start; justify-content: center;
              padding-top: 10px; box-sizing: border-box; z-index: 9; border-radius: inherit; }
  .modal { background: var(--card-background-color, #fff); color: var(--primary-text-color); width: min(94%, 400px); max-height: calc(100% - 20px);
           overflow: auto; box-sizing: border-box; border-radius: 14px; padding: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.35);
           display: flex; flex-direction: column; gap: 12px; }
  /* A folded mini card or a card with little to show would cut the popup: it grows while the popup is open. */
  ha-card.pop { min-height: 440px; }
  .mhead { display: flex; align-items: center; gap: 12px; }
  .mhead > div { flex: 1 1 auto; min-width: 0; }
  .mhead h3 { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.3; overflow-wrap: anywhere; }
  .close { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; align-self: flex-start;
           color: var(--secondary-text-color); box-shadow: inset 0 0 0 1px var(--divider-color, rgba(127,127,127,.3)); }
  .close:hover { color: var(--primary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent); }
  .close .icon { width: 16px; height: 16px; }
`;

export const CARD_STYLE = `
  .plan { position: relative; box-sizing: border-box; width: 100%; max-width: 620px; margin: 0 auto; border-radius: 10px; overflow: hidden; background: var(--cc-tile); }
  .plan svg { display: block; width: 100%; aspect-ratio: 494 / 372; }
  .drawing svg { touch-action: pan-y; }
  .beam { fill: var(--cc-info); fill-opacity: .15; }
  .rings { fill: none; stroke: var(--cc-info); stroke-opacity: .35; stroke-dasharray: 3 4; }
  .mtr, .zname { position: absolute; font-size: 11px; line-height: 14px; white-space: nowrap; pointer-events: none; }
  .mtr { transform: translate(-50%, -50%); color: var(--secondary-text-color); }
  .zname { transform: translateY(-50%); max-width: 45%; box-sizing: border-box; padding: 1px 7px; border-radius: 8px; overflow: hidden; text-overflow: ellipsis; font-weight: 500;
           color: #ffffff; background: color-mix(in srgb, var(--c) 82%, #000000); }
  .thing { fill: var(--card-background-color, #ffffff); stroke: var(--secondary-text-color); stroke-opacity: .45; }
  .thing .leaf { fill: var(--cc-ok); fill-opacity: .55; stroke: none; }
  .zone { fill: var(--c); fill-opacity: .1; stroke: var(--c); stroke-width: 1.5; stroke-dasharray: 5 4; }
  .zone.busy { fill-opacity: .24; }
  .zone.on { fill-opacity: .2; stroke-width: 2.5; stroke-dasharray: none; cursor: move; touch-action: none; outline: none; }
  .zone.on:focus-visible { stroke-width: 4; }
  .grip { fill: #ffffff; stroke: var(--c); stroke-width: 2.5; cursor: nwse-resize; touch-action: none; }
  .grip[data-grip="x2y1"], .grip[data-grip="x1y2"] { cursor: nesw-resize; }
  .who { transition: transform .9s linear; }
  .who .dot { fill: var(--c); stroke: #ffffff; stroke-width: 2.5; }
  .who .halo { fill: var(--c); opacity: .25; transform-box: fill-box; transform-origin: 50% 50%; animation: cc-halo 2s ease-in-out infinite; }
  .trail { fill: none; stroke: var(--c); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1 7; }
  @keyframes cc-halo { 50% { transform: scale(1.2); opacity: .12; } }
  .unit { fill: #1f5f46; } .chip { fill: #e2b53c; }
  .under { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .legs { display: flex; flex-wrap: wrap; gap: 6px 14px; min-width: 0; }
  .leg { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 16px; color: var(--ct); }
  .leg i { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
  .leg.s-na { color: var(--secondary-text-color); }
  .chipz { display: inline-flex; align-items: center; gap: 4px; max-width: 100%; box-sizing: border-box; padding: 5px 11px; border-radius: 14px; font-size: 12px; font-weight: 500; line-height: 16px;
           color: var(--secondary-text-color); box-shadow: inset 0 0 0 1px var(--cc-line); }
  .chipz[aria-pressed="true"] { color: var(--ct); background: color-mix(in srgb, var(--c) 17%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 45%, transparent); }
  .chipz .icon { width: 14px; height: 14px; } .chipz span { overflow: hidden; text-overflow: ellipsis; }
  .actions .grow { display: flex; }
  .btn[disabled] { opacity: .5; pointer-events: none; }
  .zrow { gap: 10px; }
  .zhead { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .zhead .right { flex: none; max-width: 50%; display: flex; flex-direction: column; }
  .tot { font-size: 17px; font-weight: 700; line-height: 21px; color: var(--ct); font-variant-numeric: tabular-nums; }
  .day { position: relative; display: block; height: 14px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color, #212121) 12%, transparent); }
  .day b { position: absolute; top: 0; bottom: 0; border-radius: 2px; background: var(--c); }
  .hours { display: flex; justify-content: space-between; padding: 0 12px; font-size: 11px; line-height: 14px; color: var(--secondary-text-color); }
  .ends { justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; } .ends .row { max-width: 100%; } .ends .leg { flex: none; } .ends .nm { overflow-wrap: anywhere; }
  @container (max-width: 299px) { .mtr { display: none; } .zhead { flex-wrap: wrap; } .zhead .col { flex-basis: 60%; } .zhead .right { max-width: 100%; box-sizing: border-box; padding-left: 52px; text-align: left; flex-direction: row; flex-wrap: wrap; gap: 0 6px; align-items: baseline; } }
  @container (max-width: 239px) { .hours span:nth-child(even) { display: none; } }
  @media (prefers-reduced-motion: reduce) { .who { transition: none; } .who .halo { animation: none; } }
`;
