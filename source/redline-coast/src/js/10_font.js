/* ==========================================================================
   Type: Barlow Condensed for the interface and Racing Sans One, a slanted racing face,
   for titles. Sizes are in world units, so text stays sharp at any resolution.
   ========================================================================== */

const FONT_UI = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", "Helvetica Neue", sans-serif';
const FONT_DISPLAY = '"Racing Sans One", "Barlow Condensed", Impact, "Arial Narrow", sans-serif';
const MEASURE = makeCanvas(4, 4).getContext('2d');

function fontSpec(scale, opts) {
  const s = 8.4 * (scale || 1);
  if (opts && opts.display) return '400 ' + s + 'px ' + FONT_DISPLAY;
  return (opts && opts.weight || 600) + ' ' + s + 'px ' + FONT_UI;
}

function textWidth(str, scale, opts) {
  MEASURE.font = fontSpec(scale, opts);
  return MEASURE.measureText(opts && opts.raw ? String(str) : String(str).toUpperCase()).width;
}

/** Draw text with its top at y. opts: { scale, align, shadow, display, weight, raw, stroke, strokeW } */
function drawText(g, str, x, y, color, opts) {
  str = String(str);
  if (!(opts && opts.raw)) str = str.toUpperCase();
  let s = (opts && opts.scale) || 1;
  if (opts && opts.max) { const w = textWidth(str, s, opts); if (w > opts.max) s *= opts.max / w; }
  g.font = fontSpec(s, opts);
  g.textBaseline = 'top';
  g.textAlign = (opts && opts.align) || 'left';
  if (opts && opts.stroke) { g.lineJoin = 'round'; g.lineWidth = opts.strokeW || 1.6 * s; g.strokeStyle = opts.stroke; g.strokeText(str, x, y); }
  const shadow = opts && opts.shadow;
  if (shadow) { g.fillStyle = shadow; g.fillText(str, x + 0.5 * s, y + 0.6 * s); }
  g.fillStyle = color;
  g.fillText(str, x, y);
  const w = g.measureText(str).width;
  g.textAlign = 'left';
  return w;
}

/** Ask the browser for the web fonts early; text uses fallbacks until they arrive. */
function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  for (const f of ['600 12px "Barlow Condensed"', '700 12px "Barlow Condensed"', '400 12px "Racing Sans One"']) document.fonts.load(f).catch(() => {});
}
