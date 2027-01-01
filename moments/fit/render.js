// FIT 1.2 renderer for Life in Shapes, ported call for call from fit_art_v12.py (the approved PROCESS renderer plus FIT 1.2).
// Input: moment type, date, quantised scores, master seed, the words (for your own moment) and the features.
import { SplitMix64, DIMS, TYPE_CODES, markMatrix, MARK_N, seasonOfDate, pyRound } from "./core.js";
import { mix, rgb, WHITE, BLACK, close, Canvas, Mask, makeCanvas, blurInto, inkBox, css, mul } from "./gfx.js";
import { MOTIFS, COUNTED, customLayout, drawAccents, countPoints, twoStrong } from "./motifs.js";
import { thingsOf, emblemOf, emblemTint, sideEmblem, drawSetting, remembrance, holidayScene, mainPicture } from "./things.js";

const PI = Math.PI, cos = Math.cos, sin = Math.sin, int = Math.trunc;
const PALETTES = {
  "Terracotta": ["warm", "#f3ece0", "#1f2430", ["#c4532d", "#e2a73b", "#8f2f3a", "#e8cfa5"]],
  "Rose ochre": ["warm", "#f5eee4", "#22252e", ["#cf7462", "#d9a441", "#6d2e46", "#efd9c3"]],
  "Late sun": ["warm", "#f6efe3", "#2a2420", ["#dd5c36", "#efb240", "#a8323e", "#f2d6b3"]],
  "Lisbon": ["warm", "#f4ede1", "#1d2433", ["#d6653d", "#e8b24a", "#2f6f8f", "#f1dcc0"]],
  "Slate": ["cool", "#eceeef", "#151a24", ["#2f4b6e", "#5f8fa8", "#a9bfcb", "#b84a3a"]],
  "Nocturne": ["cool", "#e9ebee", "#11151f", ["#26324a", "#4a6fa5", "#7a6aa8", "#c9a04a"]],
  "Glacier": ["cool", "#edf0f0", "#1a2026", ["#2c5f6e", "#6e9aa6", "#bcd0d2", "#c4533a"]],
  "Bauhaus": ["mixed", "#f1ebdf", "#1b1e26", ["#c8442f", "#2f5d8a", "#e3b23c", "#d9d2c3"]],
  "Garden": ["mixed", "#f0ece2", "#1e2421", ["#5b7f5e", "#d08a3c", "#8a4f6b", "#dcd3bf"]],
  "Harbour": ["mixed", "#f2eee6", "#1d2433", ["#2f5d8a", "#d9822b", "#8fb3c4", "#e8d6b5"]],
  "Marigold": ["warm", "#f6efdf", "#23211f", ["#e08a1e", "#c2452d", "#7a3b2e", "#f1d9a6"]],
  "Coral": ["warm", "#f7efe8", "#262330", ["#e0725f", "#f0b45c", "#5e3a5c", "#f3d7c8"]],
  "Brick": ["warm", "#f2ebe1", "#1f1d22", ["#a9442f", "#d99a4e", "#4f2a2a", "#e6cdb0"]],
  "Fjord": ["cool", "#ebeff0", "#141b22", ["#1f4e5f", "#4f8a8b", "#9cc2c4", "#d08b2f"]],
  "Heather": ["cool", "#eeecf0", "#1a1822", ["#4b3f72", "#8a79b0", "#c3b9d6", "#c9853a"]],
  "Ink blue": ["cool", "#eceef1", "#10141c", ["#1b3a63", "#3f6e9e", "#a8b9cc", "#b7443a"]],
  "Olive": ["mixed", "#f0ede0", "#1e211b", ["#6b7a3a", "#c98b3a", "#3f5f7a", "#ddd5bb"]],
  "Kiln": ["mixed", "#f2ece2", "#1d1f26", ["#b3562f", "#3e6d78", "#d9b45a", "#dcd0bd"]],
  "Tidewater": ["mixed", "#eff0ea", "#1a2028", ["#2d6b74", "#cc6b4a", "#e0b85a", "#d6d6c6"]],
};
const DARK = {
  "Terracotta": ["#1d1013", "#e6dccb", ["#cf5a33", "#e2a73b", "#9c2f41", "#d8bd96"]], "Rose ochre": ["#20111a", "#e8dccd", ["#c9677a", "#d9a441", "#7a2c4c", "#d9c1a8"]],
  "Late sun": ["#1c1311", "#e8dccb", ["#dd5c36", "#efb240", "#a8323e", "#d8bd96"]], "Lisbon": ["#101822", "#e6dccb", ["#d6653d", "#e8b24a", "#3a7fa6", "#d8c3a0"]],
  "Slate": ["#141925", "#e2e0da", ["#2e5688", "#5b88a8", "#b9c6cf", "#9e2f3b"]], "Nocturne": ["#0e111b", "#e2dfd8", ["#34568f", "#6e5f9e", "#c9a04a", "#8a2840"]],
  "Glacier": ["#181c20", "#e4e2dc", ["#2f7488", "#6f9ea8", "#c9d6d6", "#a8392f"]], "Bauhaus": ["#14161c", "#e6dccb", ["#c8442f", "#3f6fa6", "#e3b23c", "#cfc6b4"]],
  "Garden": ["#111813", "#e4dfcf", ["#5f8a63", "#d08a3c", "#94506f", "#cbc2aa"]], "Harbour": ["#0f1822", "#e6dfd0", ["#3a6ea6", "#d9822b", "#7fa6bc", "#d6c4a2"]],
  "Marigold": ["#1c140c", "#e8dcc8", ["#e08a1e", "#c2452d", "#8a4334", "#d8bd8e"]], "Coral": ["#1e1418", "#e8dcd2", ["#e0725f", "#f0b45c", "#6e4470", "#d8bfb0"]],
  "Brick": ["#1a1210", "#e6dccb", ["#b04a33", "#d99a4e", "#6a3434", "#cdb595"]], "Fjord": ["#0f181c", "#e2e2dc", ["#2a6478", "#5f9a9b", "#a8c8c9", "#d08b2f"]],
  "Heather": ["#15121c", "#e4e0e6", ["#5a4c88", "#9583bb", "#c3b9d6", "#c9853a"]], "Ink blue": ["#0c111a", "#e2e2de", ["#2a4f82", "#4f7fb0", "#a8b9cc", "#b7443a"]],
  "Olive": ["#14160f", "#e4e0cc", ["#7d8c45", "#c98b3a", "#4a6f8c", "#cfc6a8"]], "Kiln": ["#16141a", "#e6dccb", ["#bf5d33", "#4a7f8b", "#d9b45a", "#cdbfa8"]],
  "Tidewater": ["#0e171b", "#e2e2d8", ["#347b85", "#cc6b4a", "#e0b85a", "#c9c9b6"]],
};
const SEASON_TINT = { winter: "#d9e2ec", spring: "#e3ecd5", summer: "#f8e6c0", autumn: "#f0d3b4" };
const LIGHT = { dawn: [1.0, 0.55, "#f6dcc0", 0.12], day: [1.0, 1.0, null, 0.0], evening: [-1.0, 0.6, "#f2c79a", 0.14], night: [1.0, 1.0, "#9fb0cc", 0.10] };
const GOLD = "#b8913b", MOOD_STRENGTH = 1.0;
const clamp01 = x => Math.max(0, Math.min(1, x));
function darkness(s) { const a = clamp01((s.tension - 0.50) / 0.25), b = clamp01((0.45 - s.warmth) / 0.15); const x = 1 - (1 - a) * (1 - b); return x * x * (3 - 2 * x); }
export const MOTIF_NAMES = { argument: "Fracture", reconciliation: "Convergence", holiday: "Open horizon", anniversary: "Rings of years", wedding: "Linked rings",
  new_baby: "Nest", loss: "Empty place", new_job: "Ascent", moving_home: "Threshold", graduation: "Rise", milestone: "Closing arc", custom: "Moment form",
  pet: "Companion" };

const L = (pos, scale, field, linescheme, motion, o = {}) => ({ pos, scale, field, linescheme, motion, kinds: "mixed", strata: 1, lines: 1, clutter: 1, checker: false, arcs: 1, rings: false, sharp: 0, ...o });
const LAYOUT = {
  argument: L([[0.5, 0.5]], 1.30, "diagonal", "cross", "shatter", { strata: 0, lines: 1.2, clutter: 0.7, arcs: 0.5, sharp: 0.35 }),
  reconciliation: L([[0.5, 0.52]], 1.05, "converge", "level", "flank", { kinds: "bar", strata: 0.4, lines: 0.6, clutter: 0.6, arcs: 0.5 }),
  holiday: L([[0.36, 0.40], [0.64, 0.40]], 1.10, "horizon", "level", "drift", { strata: 0, lines: 0.4, clutter: 0.5, checker: true, arcs: 0.5 }),
  anniversary: L([[0.36, 0.5], [0.64, 0.5]], 1.15, "concentric", "radial", "orbit", { strata: 0.3, lines: 0.4, clutter: 0.6, arcs: 0, rings: false }),
  wedding: L([[0.5, 0.50]], 1.25, "arch", "vertical", "orbit", { strata: 0, lines: 0.6, clutter: 0.45, arcs: 0.5 }),
  new_baby: L([[1 / 3, 0.5], [2 / 3, 0.5]], 1.10, "halo", "level", "orbit", { strata: 0.6, lines: 0.5, clutter: 0.6, arcs: 0.7, rings: true }),
  loss: L([[0.40, 0.48], [0.60, 0.48]], 1.05, "void", "level", "fall", { kinds: "square", strata: 0.3, lines: 0.5, clutter: 0.55, arcs: 0.3 }),
  new_job: L([[0.42, 0.52], [0.58, 0.52]], 1.10, "steps", "diag", "rise", { strata: 0.3, lines: 0.7, clutter: 0.7, checker: true, arcs: 0.6 }),
  moving_home: L([[0.40, 0.48], [0.60, 0.48]], 1.10, "doorway", "vertical", "scatter", { kinds: "square", strata: 0, lines: 0.6, clutter: 0.6, arcs: 0.5 }),
  graduation: L([[0.5, 0.56]], 1.15, "burst", "radial", "rise", { strata: 0, lines: 0.5, clutter: 0.8, arcs: 0.5 }),
  milestone: L([[0.36, 0.5], [0.64, 0.5]], 1.15, "radial", "radial", "orbit", { strata: 0.4, lines: 0.4, clutter: 0.8, checker: true, arcs: 0.5 }),
  custom_sea: L([[1 / 3, 0.5], [2 / 3, 0.5]], 1.15, "free", "level", "scatter", { strata: 1, lines: 0.8, clutter: 0.8, checker: true, arcs: 1, rings: true }),
  custom_room: L([[0.38, 0.56], [0.62, 0.56]], 1.05, "room", "vertical", "fall", { kinds: "bar", strata: 0.3, lines: 0.6, clutter: 0.5, arcs: 0.5 }),
  custom_weight: L([[0.45, 0.52], [0.55, 0.52]], 1.05, "rise", "level", "rise", { strata: 0.3, lines: 0.6, clutter: 0.55, arcs: 0.5 }),
  custom_free: L([[0.42, 0.5], [0.58, 0.5]], 1.15, "free", "cross", "scatter", { strata: 0.6, lines: 0.8, clutter: 0.7, checker: true, arcs: 0.8 }),
  // FIT 1.3 Paw in Time: drawn inside the paw window, so the composition sits central and low (the main pad).
  pet: L([[0.5, 0.58]], 1.0, "halo", "level", "orbit", { strata: 0.3, lines: 0.5, clutter: 0.55, arcs: 0.6, rings: false }),
};

// ---------------- FIT 1.3: the paw window (Paw in Time) ----------------
// One paw: four toes and the main pad, as subpaths of a single path (nonzero fill unions them).
// Drawn in a 320 x 300 design space, mapped to a box of size `s` centred on (cx, cy).
function pawPath(g, cx, cy, s) {
  const k = s / 320, ox = cx - 160 * k, oy = cy - 150 * k;
  const E = (ex, ey, rx, ry, deg) => g.ellipse(ox + ex * k, oy + ey * k, rx * k, ry * k, deg * Math.PI / 180, 0, 2 * Math.PI);
  g.beginPath();
  E(88, 78, 30, 40, -16); E(146, 52, 30, 42, 0); E(205, 60, 29, 40, 12); E(253, 105, 26, 34, 26);
  g.moveTo(ox + 160 * k, oy + 118 * k);
  g.bezierCurveTo(ox + 110 * k, oy + 118 * k, ox + 70 * k, oy + 158 * k, ox + 70 * k, oy + 205 * k);
  g.bezierCurveTo(ox + 70 * k, oy + 254 * k, ox + 112 * k, oy + 284 * k, ox + 160 * k, oy + 284 * k);
  g.bezierCurveTo(ox + 208 * k, oy + 284 * k, ox + 250 * k, oy + 254 * k, ox + 250 * k, oy + 205 * k);
  g.bezierCurveTo(ox + 250 * k, oy + 158 * k, ox + 210 * k, oy + 118 * k, ox + 160 * k, oy + 118 * k);
  g.closePath();
}

let PAPER = null;
function paperTile(n = 384) {   // fixed constant: the same paper for every artwork
  if (!PAPER) { const r = new SplitMix64(0x5EED1E55n); PAPER = new Float32Array(n * n); for (let i = 0; i < n * n; i++) PAPER[i] = r.u(); }
  return PAPER;
}
// tex: 0.86 + 0.14 * smooth noise, as an alpha canvas (consumes gw*gh draws from rng, as in Python)
function noiseTex(rng, C, gw = 64) {
  const gh = Math.max(2, int(gw * C.h / C.w)); const small = makeCanvas(gw, gh), sg = small.getContext("2d"), id = sg.createImageData(gw, gh);
  for (let i = 0; i < gw * gh; i++) { const v = Math.round(rng.u() * 255); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  sg.putImageData(id, 0, 0);
  const up = makeCanvas(C.pw, C.ph), ug = up.getContext("2d"); ug.imageSmoothingEnabled = true; ug.imageSmoothingQuality = "high"; ug.drawImage(small, 0, 0, C.pw, C.ph);
  const bl = makeCanvas(C.pw, C.ph); blurInto(bl, up, (C.w / gw / 2) * C.k);
  const bg = bl.getContext("2d", { willReadFrequently: true }), d = bg.getImageData(0, 0, C.pw, C.ph);
  for (let i = 0; i < C.pw * C.ph; i++) { const n = d.data[i * 4] / 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = Math.round((0.86 + 0.14 * n) * 255); }
  bg.putImageData(d, 0, 0); return bl;
}

// The PROCESS contour and modelled light, painted straight after each solid shape (as _paint in Python)
function makeContour(C, ground, ink, dk, ew) {
  const k = C.k, ewp = Math.max(1, Math.round(ew * k)), area = k * k;
  return (mk, col, alpha) => {
    // where the shape is: a 1/16 copy first, then only that part (reading the whole picture for every shape was most of the wait)
    const W = C.pw, H = C.ph, ib = inkBox(mk.cv); if (!ib) return;
    const [mx, my, mw, mh] = ib, md = mk.g.getImageData(mx, my, mw, mh).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < mh; y++) { const row = y * mw; for (let x = 0; x < mw; x++) if (md[(row + x) * 4 + 3]) { if (x + mx < x0) x0 = x + mx; if (x + mx > x1) x1 = x + mx; if (y + my < y0) y0 = y + my; if (y + my > y1) y1 = y + my; } }
    if (x1 < 0) return;
    const p = ewp + 3, rx0 = Math.max(0, x0 - p), ry0 = Math.max(0, y0 - p), rx1 = Math.min(W, x1 + 1 + p), ry1 = Math.min(H, y1 + 1 + p), rw = rx1 - rx0, rh = ry1 - ry0;
    const reg = C.g.getImageData(rx0, ry0, rw, rh), rd = reg.data;
    const a = new Float32Array(rw * rh); for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const u = x + rx0 - mx, v = y + ry0 - my; if (u >= 0 && v >= 0 && u < mw && v < mh) a[y * rw + x] = md[(v * mw + u) * 4 + 3]; }
    // modelled light across the form, lit from the upper left
    if (!close(col, ground)) {
      const bw = x1 + 1 - x0, bh = y1 + 1 - y0;
      if (bh > 6 * k && bw > 6 * k) {
        const am = Math.min(1, alpha);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const m = a[(y - ry0) * rw + (x - rx0)] / 255 * am; if (!m) continue;
          const g = (x - x0) / Math.max(1, bw - 1) + (y - y0) / Math.max(1, bh - 1) - 1, f = 1 - 0.11 * g, i = ((y - ry0) * rw + (x - rx0)) * 4;
          for (let c = 0; c < 3; c++) { const v = rd[i + c]; rd[i + c] = v * (1 - m) + Math.min(255, v * f) * m; }
        }
      }
    }
    let nz = 0, full = 0; for (const v of a) { if (v > 8) nz++; if (v >= 250) full++; }
    if (nz < 60 * area || full < 0.6 * nz) { C.g.putImageData(reg, rx0, ry0); return; }
    // erosion by a (2ew+1) square, separable min filter
    const t = new Float32Array(rw * rh), er = new Float32Array(rw * rh);
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { let m = 255; for (let d = -ewp; d <= ewp; d++) { const xx = x + d; const v = xx < 0 || xx >= rw ? 0 : a[y * rw + xx]; if (v < m) m = v; } t[y * rw + x] = m; }
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { let m = 255; for (let d = -ewp; d <= ewp; d++) { const yy = y + d; const v = yy < 0 || yy >= rh ? 0 : t[yy * rw + x]; if (v < m) m = v; } er[y * rw + x] = m; }
    let core = 0; for (const v of er) if (v > 128) core++;
    if (core < 0.3 * nz) { C.g.putImageData(reg, rx0, ry0); return; }
    const ea = 0.80 * (1 - 0.3 * dk), ic = ink.map(v => v * 255);
    for (let i = 0; i < rw * rh; i++) { const e = Math.max(0, a[i] - er[i]) / 255 * ea; if (!e) continue; for (let c = 0; c < 3; c++) rd[i * 4 + c] = rd[i * 4 + c] * (1 - e) + ic[c] * e; }
    C.g.putImageData(reg, rx0, ry0);
  };
}

/**
 * Draw a picture. Returns { canvas, code, palette, motif, mirrored, hidden }.
 * scale: output pixels per "size" unit (1 gives 1600 x 900; 4 gives 6400 x 3600 for print).
 */
export async function renderFromSeed({ mtype, date, q, master, words = null, feat = null, size = [1600, 900], ss = 2, scale = 1, cornerMark = true, mood = true, caption = null, onStep = null }) {
  const step = async (n) => { if (onStep) await onStep(n); };
  const s = Object.fromEntries(DIMS.map(d => [d, q[d] / 100]));
  feat = feat || { accents: [], count: 0, season: seasonOfDate(date), light: "day" };
  const cv = new SplitMix64(BigInt("0x" + master.slice(32, 48)) ^ 0xC0FFEEn);
  const rng = new SplitMix64(BigInt("0x" + master.slice(0, 16)));
  const code = `FIT-${TYPE_CODES[mtype]}-${master.slice(0, 4).toUpperCase()}-${master.slice(4, 8).toUpperCase()}-${master.slice(8, 12).toUpperCase()}`;
  const FW = size[0] * ss, FH = size[1] * ss, FU = Math.min(FW, FH), k = scale / ss;
  const wx0 = int(0.045 * FU), wy0 = int(0.045 * FU), wx1 = FW - wx0, wy1 = FH - int(0.115 * FU);
  const W = wx1 - wx0, H = wy1 - wy0, U = Math.min(W, H);
  const fam = s.warmth >= 0.6 ? "warm" : s.warmth < 0.4 ? "cool" : "mixed";
  const names = Object.keys(PALETTES).filter(n => PALETTES[n][0] === fam).sort();
  const pname = rng.pick(names); const [, gHex, inkHex, colsHex] = PALETTES[pname];
  const dk = darkness(s) * 1.0;
  let ground = rgb(gHex), ink = rgb(inkHex), cols, shadowInk = null;
  const order = rng.shuffled([0, 1, 2, 3]);
  if (dk > 0 && mood) {
    const [dg, , dcols] = DARK[pname], mm = dk * MOOD_STRENGTH;
    const pale = order.map(i => rgb(colsHex[i])), dark = order.map(i => rgb(dcols[i]));
    const tint = mix(rgb(dcols[0]), rgb(dg), 0.25);
    ground = mix(ground, tint, 0.36 * mm); shadowInk = mix(ink, BLACK, 0.8 * mm);
    cols = pale.map((a, i) => mix(mix(a, dark[i], 0.85 * mm), ground, (1 - s.intensity) * 0.15));
    ink = mix(ink, BLACK, 0.5 * mm);
  } else cols = order.map(i => mix(rgb(colsHex[i]), ground, (1 - s.intensity) * 0.30));
  const gold = rgb(GOLD);
  ground = mix(ground, rgb(SEASON_TINT[feat.season]), 0.22 * (1 - 0.6 * dk));
  cols = cols.map(c => mix(c, rgb(SEASON_TINT[feat.season]), 0.06));
  const C = new Canvas(W, H, ground, k);
  const [lx, ly, lwash, lwa] = LIGHT[feat.light]; C.lx = lx; C.ly = ly;
  if (dk > 0) C.sink = shadowInk;
  const mdk = mood ? dk : 0;
  const tex = noiseTex(rng, C, 64);
  const LAY = mtype !== "custom" ? LAYOUT[mtype] : LAYOUT[customLayout(words)];
  await step(1);

  // 1 depth: soft colour washes
  for (let i = 0; i < 3; i++) {
    const x = rng.r(0, W), y = rng.r(0, H), rx = rng.r(0.35, 0.7) * U, ry = rng.r(0.25, 0.5) * U;
    C.paint(C.mask().ellipse([x - rx, y - ry, x + rx, y + ry]).blur(0.18 * U), cols[i % 4], 0.5 * (0.14 + 0.06 * s.span) + 0.22 * mdk);
  }
  if (lwash) {   // FIT 1.2 light: a soft wash from where the light comes from
    const m = C.mask(), row = makeCanvas(C.pw, 1), rg = row.getContext("2d"), id = rg.createImageData(C.pw, 1);
    for (let x = 0; x < C.pw; x++) { const t = C.pw > 1 ? x / (C.pw - 1) : 0; let g = lx > 0 ? 1 - t : t; if (feat.light === "night") g = 0.8; id.data[x * 4] = id.data[x * 4 + 1] = id.data[x * 4 + 2] = 255; id.data[x * 4 + 3] = Math.round(Math.pow(g, 1.6) * 255); }
    rg.putImageData(id, 0, 0); m.g.save(); m.g.setTransform(1, 0, 0, 1, 0, 0); m.g.drawImage(row, 0, 0, C.pw, C.ph); m.g.restore();
    C.paint(m, rgb(lwash), lwa);
  }
  // 2 span: horizontal strata
  const nb = pyRound(s.span * 5 * LAY.strata);
  if (nb) {
    const ys = [...Array(nb)].map(() => rng.r(0.15, 0.95) * H).sort((a, b) => a - b);
    for (const y of ys) { const hh = rng.r(0.01, 0.04) * H; const m = C.mask().rectangle([0, y, W, y + hh]); C.paint(m, cols[int(rng.u() * 4)], 0.08 + 0.08 * s.span, "normal", tex); }
  }
  // 3 composition
  const [tx, ty] = rng.pick(LAY.pos), jit = (1 - s.resolution) * 0.04;
  let fx = (tx + rng.r(-jit, jit)) * W, fy = (ty + rng.r(-jit, jit)) * H;
  const cwx = W - fx + rng.r(-0.05, 0.05) * W, cwy = H - fy + rng.r(-0.1, 0.1) * H;
  const horizon = mtype !== "holiday" ? fy + rng.r(0.05, 0.18) * H : fy + 0.04 * H;
  let R = U * (0.17 + 0.10 * s.intensity) * LAY.scale * 1.24;
  fx += cv.r(-0.045, 0.045) * W; fy += cv.r(-0.03, 0.03) * H; R *= cv.r(0.92, 1.08);
  // FIT 1.6: its own stream, so the settings and things never disturb the older choices
  const vr = new SplitMix64(BigInt("0x" + master.slice(40, 56)) ^ 0xF17016n), things = mtype === "pet" || mtype === "argument" ? [] : thingsOf(words, mtype);
  if (mtype !== "pet") { fx += vr.r(-0.07, 0.07) * W; R *= vr.r(0.84, 1.06); }
  const mirror = cv.u() < 0.5 && !["new_job", "graduation", "pet"].includes(mtype)   /* a flipped paw put the toe art outside the toes (fixed 1 Jan 2027) */;

  // 3b the field
  const field = LAY.field, qa = 0.30 + 0.20 * mdk;
  const plane = (mk, col, a = qa, shade = true) => { if (shade) C.shadow(mk, ink, 0.05, 0.03 * U, 0.01 * U, 0.014 * U); C.paint(mk, mix(col, ground, 0.45 * (1 - mdk)), a, "normal", tex); };
  const hair = (pts, a = 0.35, w = 1.2) => C.paint(C.mask().line(pts, Math.max(1, int(w * ss))), ink, a * (1 - 0.3 * dk));
  if (field === "diagonal") {
    const ang = rng.r(0.9, 1.25) * (rng.u() < 0.5 ? 1 : -1), ca = cos(ang), sa = sin(ang), Lg = 2 * Math.max(W, H), gp = 0.02 * U;
    for (const [sg, col] of [[1, cols[0]], [-1, cols[2]]])
      C.paint(C.mask().polygon([[fx - Lg * ca + sg * gp * sa, fy - Lg * sa - sg * gp * ca], [fx + Lg * ca + sg * gp * sa, fy + Lg * sa - sg * gp * ca], [fx + Lg * ca + sg * Lg * sa, fy + Lg * sa - sg * Lg * ca], [fx - Lg * ca + sg * Lg * sa, fy - Lg * sa - sg * Lg * ca]]), mix(col, ground, 0.55), 0.22);
  } else if (field === "converge") {
    for (const [sg, col] of [[-1, cols[0]], [1, cols[1]]]) { const xo = sg < 0 ? 0 : W, xi = fx + sg * 0.04 * W; plane(C.mask().polygon([[xo, fy - 0.32 * H], [xi, fy - 0.12 * H], [xi, fy + 0.12 * H], [xo, fy + 0.32 * H]]), col, 0.22, false); }
  } else if (field === "horizon") plane(C.mask().rectangle([0, horizon, W, H]), cols[2], 0.20, false);
  else if (field === "concentric") {
    for (let kk = 1; kk < 6; kk++) { const rr = R * (1.55 + 0.42 * kk); C.paint(C.mask().ellipse([fx - rr, fy - rr, fx + rr, fy + rr], { outline: 255, width: Math.max(1, int((1.0 + 0.4 * (kk % 2)) * ss)) }), ink, 0.22); }
    plane(C.mask().ellipse([fx - R * 2.2, fy - R * 2.2, fx + R * 2.2, fy + R * 2.2]), cols[3], 0.25, false);
  } else if (field === "arch") {
    const aw = R * 2.1, m = C.mask().rectangle([fx - aw, fy - R * 0.2, fx + aw, H]).pieslice([fx - aw, fy - R * 0.2 - aw, fx + aw, fy - R * 0.2 + aw], 180, 360);
    plane(m, cols[3], 0.22); for (const sg of [-1, 1]) hair([[fx + sg * aw * 1.25, 0.08 * H], [fx + sg * aw * 1.25, H]], 0.35);
  } else if (field === "halo") {
    C.paint(C.mask().ellipse([fx - R * 2.3, fy - R * 2.3, fx + R * 2.3, fy + R * 2.3]).blur(R * 0.7), mix(cols[1], gold, 0.45), 0.30);
    C.paint(C.mask().ellipse([fx - R * 1.9, fy - R * 1.9, fx + R * 1.9, fy + R * 1.9], { outline: 255, width: Math.max(1, int(1.1 * ss)) }), ink, 0.22);
  } else if (field === "void") {
    plane(C.mask().rectangle([0, fy + R * 1.42, W, H]), mix(cols[2], ink, 0.15), 0.30, false);
    const vx = W - fx; plane(C.mask().rectangle([vx - 0.07 * W, 0.12 * H, vx + 0.07 * W, fy + R * 1.42]), cols[3], 0.22, false);
  } else if (field === "steps") {
    const sgn = fx >= W / 2 ? 1 : -1;
    for (let kk = 0; kk < 4; kk++) { const x0 = fx - sgn * R * (2.6 - 0.75 * kk), y0 = fy + R * (1.3 - 0.65 * kk); plane(C.mask().rectangle([Math.min(x0, x0 + sgn * R * 0.9), y0, Math.max(x0, x0 + sgn * R * 0.9), H]), cols[kk % 4], 0.18, false); }
  } else if (field === "doorway") {
    [-1, 1].forEach((sg, kk) => { const x = fx + sg * R * 1.9; plane(C.mask().rectangle([x - R * 0.35, 0.06 * H, x + R * 0.35, fy + R * 1.2]), cols[kk + 2], 0.28); });
    hair([[0, fy + R * 1.2], [W, fy + R * 1.2]], 0.45);
  } else if (field === "burst") {
    const bx = fx, by = fy + R * 1.6;
    for (let kk = 0; kk < 15; kk++) { const a = -PI / 2 + (kk - 7) * 0.13, Ll = R * rng.r(2.6, 3.6); C.paint(C.mask().line([[bx, by], [bx + Ll * cos(a), by + Ll * sin(a)]], Math.max(1, int(1.1 * ss))), kk % 3 === 0 ? gold : ink, 0.30); }
    plane(C.mask().polygon([[bx - R * 1.9, by], [bx + R * 1.9, by], [bx, fy - R * 1.8]]), cols[3], 0.20, false);
  } else if (field === "radial") {
    for (let kk = 0; kk < 24; kk++) { const a = kk * PI / 12, r0 = R * 1.55, r1 = R * (1.85 + 0.25 * (kk % 2)); C.paint(C.mask().line([[fx + r0 * cos(a), fy + r0 * sin(a)], [fx + r1 * cos(a), fy + r1 * sin(a)]], Math.max(1, int(1.3 * ss))), ink, 0.35); }
    plane(C.mask().ellipse([fx - R * 2.05, fy - R * 2.05, fx + R * 2.05, fy + R * 2.05]), cols[3], 0.20, false);
  } else if (field === "room") plane(C.mask().rectangle([cwx - R * 1.1, cwy - R * 0.9, cwx + R * 1.1, cwy + R * 0.9]), cols[3], 0.28);
  else if (field === "rise") { const sgn = fx < W / 2 ? 1 : -1; plane(C.mask().polygon([[fx - sgn * R * 2.2, H], [fx + sgn * R * 0.4, H], [fx + sgn * R * 3.2, 0], [fx + sgn * R * 1.6, 0]]), cols[3], 0.18, false); }
  else {
    for (let kk = 0; kk < 2; kk++) {
      const px = (kk === 0 ? fx : cwx) + rng.r(-0.12, 0.12) * W, py = (kk === 0 ? fy : cwy) + rng.r(-0.12, 0.12) * H, pw = rng.r(0.12, 0.24) * U, ph = rng.r(0.12, 0.24) * U;
      const m = C.mask(); if (rng.u() < 0.5) m.rectangle([px - pw, py - ph, px + pw, py + ph]); else { const r = Math.max(pw, ph); m.ellipse([px - r, py - r, px + r, py + r]); }
      plane(m, cols[3], 0.38 + 0.25 * mdk);
    }
  }
  // 3c the stage circle behind the moment, and a quiet counter-form
  if (mtype !== "pet") drawSetting(C, vr, fx, fy, R, W, H, U, cols, ink, ground, gold, ss, dk);
  else {
    C.paint(C.mask().ellipse([fx - R * 2.2, fy - R * 2.2, fx + R * 2.2, fy + R * 2.2]).blur(0.002 * U), mix(ground, WHITE, 0.55), 0.55);
    C.paint(C.mask().ellipse([fx - R * 2.2, fy - R * 2.2, fx + R * 2.2, fy + R * 2.2], { outline: 255, width: Math.max(1, int(1.1 * ss)) }), ink, 0.30 * (1 - 0.3 * dk));
  }
  { const cr = R * rng.r(0.55, 0.85), m = C.mask(); if (rng.u() < 0.5) m.ellipse([cwx - cr, cwy - cr, cwx + cr, cwy + cr]); else m.rectangle([cwx - cr, cwy - cr * 0.7, cwx + cr, cwy + cr * 0.7]);
    C.shadow(m, ink, 0.06, 0.02 * U, 0.008 * U, 0.012 * U); C.paint(m, mix(cols[1], ground, 0.55), 0.30, "normal", tex); }
  await step(2);

  // from here every solid shape gets its crisp ink contour and modelled light
  C.contour = makeContour(C, ground, ink, dk, Math.max(2, int(0.0028 * U))); C.outline = true;
  // 4 thin structural lines
  const nl = 1 + int((1 + s.tension * 4) * LAY.lines);
  for (let i = 0; i < nl; i++) {
    const m = C.mask(), sch = LAY.linescheme, w = Math.max(1, int(rng.r(1.4, 2.6) * ss)), Ll = rng.r(0.16, 0.32) * W;
    if (sch === "cross" || rng.u() < s.tension * 0.35) { const ang = rng.r(-1.2, 1.2), px = fx + rng.r(-0.3, 0.3) * W, py = fy + rng.r(-0.3, 0.3) * H; m.line([px - Ll * cos(ang), py - Ll * sin(ang), px + Ll * cos(ang), py + Ll * sin(ang)], w); }
    else if (sch === "level") { const y = rng.r(0.1, 0.9) * H, x0 = rng.r(0.04, 0.55) * W; m.line([x0, y, x0 + rng.r(0.18, 0.40) * W, y], w); }
    else if (sch === "vertical") { const x = rng.r(0.05, 0.95) * W, y0 = rng.r(0.05, 0.5) * H; m.line([x, y0, x, y0 + rng.r(0.3, 0.5) * H], w); }
    else if (sch === "diag") { const sgn = fx >= W / 2 ? 1 : -1, ang = -sgn * rng.r(0.45, 0.7), px = rng.r(0, W), py = rng.r(0, H); m.line([px - Ll * cos(ang), py + Ll * sin(ang) * sgn * -1, px + Ll * cos(ang), py - Ll * sin(ang) * sgn * -1], w); }
    else { const ang = rng.r(0, PI); m.line([fx - Ll * cos(ang), fy - Ll * sin(ang), fx + Ll * cos(ang), fy + Ll * sin(ang)], w); }
    C.paint(m, ink, rng.r(0.20, 0.45) * (1 - 0.45 * dk));
  }
  if (["level", "cross"].includes(LAY.linescheme)) C.paint(C.mask().line([0, horizon, W, horizon], Math.max(1, int(1.2 * ss))), ink, 0.40 * (1 - 0.45 * dk));
  // 5 secondary forms
  const n2 = int((4 + s.energy * 8) * LAY.clutter * (things.length ? 0.45 : 1)), motion = LAY.motion, sharp = Math.min(0.95, s.tension * 0.7 + (LAY.sharp || 0));
  for (let i = 0; i < n2; i++) {
    const t = (i + 1) / (n2 + 1); let x, y;
    if (motion === "orbit") { const a = rng.r(0, 6.283), rr = R * rng.r(1.65, 2.3); x = fx + rr * cos(a); y = fy + rr * sin(a); }
    else if (motion === "fall") { x = cwx + rng.r(-0.10, 0.10) * W; y = 0.12 * H + t * 0.7 * H; }
    else if (motion === "rise") { x = fx + rng.r(-1.6, 1.6) * R * (0.4 + t); y = fy - R * 1.4 - t * 0.35 * H + rng.r(-0.03, 0.03) * H; }
    else if (motion === "drift") { x = rng.r(0.04, 0.96) * W; y = horizon - rng.r(0.04, 0.30) * H; }
    else if (motion === "flank") { const a = rng.r(0.03, 0.25), b = rng.r(0.75, 0.97); x = rng.pick([a, b]) * W; y = fy + rng.r(-0.22, 0.22) * H; }
    else if (motion === "shatter") { const a = rng.r(0, 6.283), rr = R * rng.r(1.5, 3.2); x = fx + rr * cos(a); y = fy + rr * sin(a); }
    else { const near = rng.u() < 0.55; x = (near ? cwx : rng.r(0.05, 0.95) * W) + (near ? rng.r(-0.22, 0.22) * W : 0); y = (near ? cwy : rng.r(0.08, 0.92) * H) + (near ? rng.r(-0.25, 0.25) * H : 0); }
    if (Math.hypot(x - fx, y - fy) < 1.45 * R) x += 1.5 * R * (x >= fx ? 1 : -1);
    const r = U * (0.012 + Math.pow(rng.u(), 1.8) * (0.030 + 0.040 * s.intensity)) * (["fall", "rise"].includes(motion) ? 1 - 0.5 * t : 1);
    let col; if (rng.u() < 0.15) col = ink; else { const ci = rng.pick([1, 2, 3]); col = mix(cols[ci], ground, rng.r(0.0, 0.35) + (motion === "fall" ? 0.25 * t : 0)); }
    const m = C.mask(), kind = rng.u(), kinds = LAY.kinds;
    if (kind < sharp) { const a0 = rng.r(0, 6.283); const pts = []; for (let kk = 0; kk < 3; kk++) { const a1 = rng.r(1.6, 2.6), a2 = rng.r(1.6, 2.6); pts.push([x + r * 1.8 * cos(a0 + kk * a1), y + r * 1.8 * sin(a0 + kk * a2)]); } m.polygon(pts); }
    else if (kinds === "square") { const a0 = rng.r(0, 1.57), cq = cos(a0) * r, sq = sin(a0) * r; m.polygon([[x + cq, y + sq], [x - sq, y + cq], [x - cq, y - sq], [x + sq, y - cq]]); }
    else if (kinds === "bar" && kind < 0.8) m.rectangle([x - r * 3.2, y - r * 0.4, x + r * 3.2, y + r * 0.4]);
    else if (kind < 0.78) m.ellipse([x - r, y - r, x + r, y + r]);
    else if (kind < 0.9) { const a0 = rng.pick([0, 90, 180, 270]); m.pieslice([x - r, y - r, x + r, y + r], a0, a0 + 180); }
    else { const [bw, bh] = rng.u() < 0.5 ? [r * 3.2, r * 0.5] : [r * 0.5, r * 3.2]; m.rectangle([x - bw, y - bh, x + bw, y + bh]); }
    if (r > 0.016 * U) C.shadow(m, ink, 0.12, 0.010 * U, 0.004 * U, 0.006 * U);
    C.paint(m, col, rng.r(0.75, 0.95) * (motion === "fall" ? 1 - 0.2 * t : 1), "normal", tex);
    if (rng.u() < s.resolution * 0.5 && r > 0.02 * U && kinds !== "square") C.paint(C.mask().ellipse([x - r * 0.45, y - r * 0.45, x + r * 0.45, y + r * 0.45]), ground, 0.9);
  }
  // 6 checker cluster
  if (LAY.checker) {
    const cn = 2 + int(s.energy * 3), cs = U * rng.r(0.016, 0.024); let ox = rng.r(0.08, 0.8) * W; const oy = rng.r(0.62, 0.85) * H;
    if (Math.hypot(ox - fx, oy - fy) < 1.6 * R) ox = W - ox;
    for (let i = 0; i < cn; i++) for (let j = 0; j < cn; j++) if ((i + j) % 2 === 0) C.paint(C.mask().rectangle([ox + i * cs, oy + j * cs, ox + (i + 1) * cs, oy + (j + 1) * cs]), rng.u() < 0.5 ? ink : cols[0], 0.85);
  }
  // 7 arcs
  const na = pyRound((1 + int(s.energy * 1.5)) * LAY.arcs);
  for (let i = 0; i < na; i++) {
    const r = U * rng.r(0.12, 0.42), x = rng.r(0, W), y = rng.r(0, H), st = rng.r(0, 360), ext = 90 + 250 * s.resolution;
    const m = C.mask().arc([x - r, y - r, x + r, y + r], st, st + ext, Math.max(1, int((1 + 2 * s.intensity) * ss)));
    C.paint(m, rng.u() < 0.4 ? gold : ink, 0.65);
  }
  C.outline = false;
  // 9 the gold signal line
  { const amp = H * (0.02 + 0.06 * s.intensity), freq = 1.2 + 5 * s.energy, ph = rng.r(0, 6.283), baseY = fy + rng.r(-0.25, 0.25) * R, drift = (1 - s.resolution) * rng.pick([-1, 1]) * H * 0.15;
    const pts = []; for (let kk = 0; kk < 600; kk++) { const t = kk / 599, sm = sin(2 * PI * freq * t + ph), tri = 2 / PI * Math.asin(sm), v = (1 - s.tension) * sm + s.tension * tri, env = Math.pow(sin(PI * t), 0.3 + s.resolution); pts.push([t * W, baseY + amp * v * env + drift * t]); }
    C.paint(C.mask().line(pts, int(0.0075 * U), "curve"), ground, 0.85); C.paint(C.mask().line(pts, int(0.0032 * U), "curve"), gold, 1.0); }
  C.outline = true;
  await step(3);
  // 7b FIT 1.2 accents from the words
  drawAccents(C, feat, mtype === "custom" ? customLayout(words) : mtype, cv, fx, fy, R, W, H, U, ss, cols, ink, ground, gold, dk, tex);
  // 8 the focal motif, shaped by the strongest score
  const dims5 = DIMS.slice(0, 5); let dom = dims5[0]; for (const d of dims5) if (s[d] > s[dom]) dom = d;
  if (dom === "intensity") R *= 1.08;
  if (dom === "warmth" && field !== "halo") C.paint(C.mask().ellipse([fx - R * 1.9, fy - R * 1.9, fx + R * 1.9, fy + R * 1.9]).blur(R * 0.5), mix(cols[1], gold, 0.4), 0.28);
  const shadowK = dom === "intensity" ? 0.22 : 0.14;
  const solid = (mk, col, a = 0.95) => { C.shadow(mk, ink, shadowK, 0.02 * U, 0.008 * U, 0.012 * U); C.paint(mk, col, a, "normal", tex); };
  if (mtype === "argument") {
    const ang = rng.r(-0.6, 0.6) + PI / 2, gap = R * (0.06 + 0.22 * s.tension), nx = cos(ang - PI / 2), ny = sin(ang - PI / 2); const crack = [], steps = 9;
    for (let kk = 0; kk <= steps; kk++) { const t = -1.4 + 2.8 * kk / steps, off = kk > 0 && kk < steps ? rng.r(-1, 1) * R * 0.18 * s.tension : 0; crack.push([fx + t * R * cos(ang) + off * nx, fy + t * R * sin(ang) + off * ny]); }
    for (const [sign, col] of [[1, cols[0]], [-1, cols[2]]]) {
      const dx = sign * gap * nx, dy = sign * gap * ny;
      const halfP = crack.concat([[fx + sign * nx * 3 * R + 1.4 * R * cos(ang), fy + sign * ny * 3 * R + 1.4 * R * sin(ang)], [fx + sign * nx * 3 * R - 1.4 * R * cos(ang), fy + sign * ny * 3 * R - 1.4 * R * sin(ang)]]);
      const md = C.mask();
      if (sign > 0) md.ellipse([fx + dx - R, fy + dy - R, fx + dx + R, fy + dy + R]);
      else md.polygon([ang + PI + 0.2, ang - 0.2, ang + PI / 2].map(a => [fx + dx + R * 1.15 * cos(a), fy + dy + R * 1.15 * sin(a)]));
      const mp = C.mask().polygon(halfP.map(([px, py]) => [px + dx, py + dy]));
      solid(mul(md, mp), col);
    }
    C.paint(C.mask().line(crack, int(0.007 * U)), ink, 0.9);
    const nsh = 5 + int(8 * s.tension);
    for (let kk = 0; kk < nsh; kk++) {
      const t = rng.r(-1, 1), bx = fx + t * R * cos(ang), by = fy + t * R * sin(ang), sd = rng.pick([1, -1]), dist = R * rng.r(1.05, 1.9), cx = bx + sd * nx * dist, cy = by + sd * ny * dist, rr = R * rng.r(0.05, 0.14), a0 = rng.r(0, 6.283);
      const m = C.mask().polygon([[cx + rr * 1.8 * cos(a0), cy + rr * 1.8 * sin(a0)], [cx + rr * 0.5 * cos(a0 + 2.2), cy + rr * 0.5 * sin(a0 + 2.2)], [cx + rr * 0.9 * cos(a0 + 3.9), cy + rr * 0.9 * sin(a0 + 3.9)]]);
      C.paint(m, rng.pick([cols[0], cols[2], ink]), 0.9);
    }
  } else {
    const er = new SplitMix64(BigInt("0x" + master.slice(16, 32)) ^ 0xE117E5n);
    const arg = { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid, tex, s, words, horizon, mdk, feat, vr, mirror, two: twoStrong(cols), tint: mtype === "pet" ? null : emblemTint(words, mtype) };
    let shown = 0;   // a thing already drawn large is not drawn small as well
    if (mtype === "loss") shown = remembrance(arg, MOTIFS.loss, things); else if (mtype === "holiday") holidayScene(arg, MOTIFS.holiday); else if (mtype === "pet") MOTIFS.pet(arg);
    else shown = mainPicture(arg, mtype, things, MOTIFS[mtype] || MOTIFS.custom, customLayout(words) === "custom_free");
    const em = emblemOf(words, mtype);   // C (1 Jan 2027): one emblem at most, woven in; nothing scattered
    if (em && shown !== em) sideEmblem({ ...arg, solid }, em);
  }
  if (dom === "tension" && mtype !== "argument") for (let kk = 0; kk < 6; kk++) {
    const a0 = rng.r(0, 6.283), dist = R * rng.r(1.5, 2.0), cx = fx + dist * cos(a0), cy = fy + dist * sin(a0), rr = R * rng.r(0.05, 0.12);
    C.paint(C.mask().polygon([[cx + rr * 2 * cos(a0), cy + rr * 2 * sin(a0)], [cx + rr * cos(a0 + 2), cy + rr * sin(a0 + 2)], [cx + rr * cos(a0 - 2), cy + rr * sin(a0 - 2)]]), ink, 0.85);
  }
  if (dom === "resolution") {
    if (LAY.rings) for (let kk = 1; kk < 3; kk++) { const rr = R * (1.6 + 0.2 * kk); C.paint(C.mask().ellipse([fx - rr, fy - rr, fx + rr, fy + rr], { outline: 255, width: Math.max(1, int(1.2 * ss)) }), ink, 0.28); }
    else for (let kk = 0; kk < 2; kk++) { const y = fy + R * (1.62 + 0.06 * kk); C.paint(C.mask().line([fx - R * 0.6, y, fx + R * 0.6, y], Math.max(1, int(1.6 * ss))), gold, 0.9); }
  }
  if (dom === "energy") for (let kk = 0; kk < 12; kk++) { const a0 = -PI + kk * PI / 11 + rng.r(-0.05, 0.05), rr = R * 1.75, x = fx + rr * cos(a0), y = fy + rr * sin(a0); C.paint(C.mask().ellipse([x - R * 0.03, y - R * 0.03, x + R * 0.03, y + R * 0.03]), ink, 0.8); }
  C.outline = false; C.contour = null;
  await step(4);

  if (mirror) { C.mirror(); fx = W - fx; }
  if (feat.count >= 2 && feat.count <= 12 && !COUNTED.has(mtype) && mtype !== "pet") countPoints(C, feat.count, W, H, U, gold, ink);
  // 11 hidden Moment Mark. NOT on pet pictures (FIT 1.3): the paw stays clean; the corner mark does the work.
  const m = await markMatrix(code);
  let hidden = null;
  if (mtype !== "pet") {
    const hs = U * rng.r(0.040, 0.060), rot = rng.pick([0, 1, 2, 3]); let hx, hy;
    for (let a = 0; a < 40; a++) { hx = rng.r(0.08, 0.92) * W; hy = rng.r(0.10, 0.80) * H; if (Math.hypot(hx - fx, hy - fy) > R * 1.3 && !(hx > W * 0.8 && hy > H * 0.78)) break; }
    let mh = m; for (let r = 0; r < rot; r++) mh = mh[0].map((_, j) => mh.map(row => row[row.length - 1 - j]));   // np.rot90, counter-clockwise
    const cell = hs / MARK_N, local = C.pixel(Math.min(W - 1, hx), Math.min(H - 1, hy));
    { const mk = C.mask(); for (let r = 0; r < MARK_N; r++) for (let c = 0; c < MARK_N; c++) if (mh[r][c]) mk.rectangle([hx - hs / 2 + c * cell, hy - hs / 2 + r * cell, hx - hs / 2 + (c + 1) * cell - 1, hy - hs / 2 + (r + 1) * cell - 1]);
      C.paint(mk, mix(local, ink, 0.38), 0.8); }
    hidden = { x: (hx + wx0) / ss, y: (hy + wy0) / ss, size: hs / ss };
  }

  // 12 paper grain and vignette, then 12b the gallery mount
  const tile = paperTile(), pw = C.pw, ph = C.ph, img = C.g.getImageData(0, 0, pw, ph), d = img.data;
  for (let y = 0; y < ph; y++) {
    const vy = y / k, tyy = int(vy) % 384, yy = ((vy - H / 2) / (H / 2)) ** 2;
    for (let x = 0; x < pw; x++) {
      const vx = x / k, g = 0.965 + 0.05 * tile[tyy * 384 + (int(vx) % 384)], vig = 1 - 0.07 * (((vx - W / 2) / (W / 2)) ** 2 + yy), f = g * vig, i = (y * pw + x) * 4;
      d[i] = d[i] * f; d[i + 1] = d[i + 1] * f; d[i + 2] = d[i + 2] * f;
    }
  }
  C.g.putImageData(img, 0, 0);
  const OW = Math.round(size[0] * scale), OH = Math.round(size[1] * scale), out = makeCanvas(OW, OH), og = out.getContext("2d", { willReadFrequently: true });
  const kk = OW / FW;
  // mount paper with grain, and the soft bevel just outside the window
  // the window: a rectangle for every moment, the paw itself for Paw in Time (FIT 1.3)
  const pawS = Math.min(W, H * 320 / 300) * 0.98, pawCx = (wx0 + W / 2) * kk, pawCy = (wy0 + H / 2) * kk;
  const win = makeCanvas(OW, OH), wg = win.getContext("2d"); wg.fillStyle = "#fff";
  if (mtype === "pet") { pawPath(wg, pawCx, pawCy, pawS * kk); wg.fill(); }
  else wg.fillRect(wx0 * kk, wy0 * kk, (wx1 - wx0) * kk, (wy1 - wy0) * kk);
  const bev = makeCanvas(OW, OH); blurInto(bev, win, 0.006 * FU * kk);
  const bd = bev.getContext("2d").getImageData(0, 0, OW, OH).data, mountCol = rgb("#f5f2eb"), od = og.createImageData(OW, OH), o = od.data;
  for (let y = 0; y < OH; y++) {
    const vy = y / kk, inY = vy >= wy0 && vy < wy1, tyy = int(vy) % 384;
    for (let x = 0; x < OW; x++) {
      const vx = x / kk, i = (y * OW + x) * 4, inW = inY && vx >= wx0 && vx < wx1;
      const g = 0.975 + 0.03 * tile[tyy * 384 + (int(vx) % 384)], b = inW ? 0 : bd[i + 3] / 255, f = g * (1 - 0.20 * b);
      o[i] = mountCol[0] * 255 * f; o[i + 1] = mountCol[1] * 255 * f; o[i + 2] = mountCol[2] * 255 * f; o[i + 3] = 255;
    }
  }
  og.putImageData(od, 0, 0);
  const kl = Math.max(1, int(0.0012 * FU)) * kk, kc = ink.map(v => v * 0.9 + 0.1);
  if (mtype === "pet") {
    og.save(); pawPath(og, pawCx, pawCy, pawS * kk); og.clip();
    og.drawImage(C.cv, 0, 0, pw, ph, wx0 * kk, wy0 * kk, W * kk, H * kk);
    og.restore();
    // keyline around the paw
    og.strokeStyle = css(kc); og.lineWidth = Math.max(1.5, 2.2 * kl);
    pawPath(og, pawCx, pawCy, pawS * kk); og.stroke();
  } else {
    og.drawImage(C.cv, 0, 0, pw, ph, wx0 * kk, wy0 * kk, W * kk, H * kk);
    // keyline around the window
    og.fillStyle = css(kc);
    og.fillRect(wx0 * kk, wy0 * kk, W * kk, kl); og.fillRect(wx0 * kk, wy1 * kk - kl, W * kk, kl); og.fillRect(wx0 * kk, wy0 * kk, kl, H * kk); og.fillRect(wx1 * kk - kl, wy0 * kk, kl, H * kk);
  }
  // 10 date bars on the mount (the hidden date)
  og.fillStyle = css(mix(ink, mountCol, 0.25));
  [...date.replace(/-/g, "")].forEach((ch, i) => {
    const x0 = 0.035 * FW + i * 0.0085 * FU, hb = (0.008 + 0.004 * +ch) * FU, y1 = int(FH - 0.035 * FU), y0 = int(FH - 0.035 * FU - hb);
    og.fillRect(int(x0) * kk, y0 * kk, (int(x0 + 0.0042 * FU) - int(x0)) * kk, (y1 - y0) * kk);
  });
  // 13 corner Moment Mark and signature (drawn at the output size, as in Python after the resize)
  if (cornerMark) {
    const S = scale, mn = Math.min(size[0], size[1]), ms = int(mn * 0.055), cl = ms / MARK_N, mx0 = size[0] - int(mn * 0.035) - ms, my0 = size[1] - int(mn * 0.035) - ms;
    og.fillStyle = "#000";
    for (let r = 0; r < MARK_N; r++) for (let c = 0; c < MARK_N; c++) if (m[r][c]) og.fillRect((mx0 + c * cl) * S, (my0 + r * cl) * S, (cl - 0.6) * S, (cl - 0.6) * S);
    const fs = Math.max(9, int(mn * 0.0135)) * S; og.font = `${fs}px "DejaVu Sans", Verdana, Arial, sans-serif`; og.fillStyle = css(ink); og.textBaseline = "top";
    // FIT 1.4: a pet picture signs itself Paw in Time, which is what the owner bought and what they will call it.
    const txt = `${mtype === "pet" ? "Paw in Time" : "Life in Shapes"}  |  ${code}`, tw = og.measureText(txt).width;
    og.fillText(txt, (mx0 - 0.012 * mn) * S - tw, (my0 + ms) * S - fs * 1.1);
    // FIT 1.3: the gallery label (Paw in Time) - the pet's name and the day, bottom left, like a museum plate.
    // Drawn on the mount only, never in the art; the caller passes it already composed (e.g. "BARNEY · 14 NOV 2026").
    if (caption) {
      og.fillStyle = css(mix(ink, rgb("#f5f2eb"), 0.2));
      og.fillText(String(caption).slice(0, 60), (0.035 * size[0] + 0.085 * mn) * S, (size[1] - int(mn * 0.035)) * S - fs * 1.1);
    }
  }
  return { canvas: out, code, palette: pname, motif: MOTIF_NAMES[mtype], mirrored: mirror, dominant: dom, hidden, focal: [(wx0 + fx) / FW, (wy0 + fy) / FH] };
}
