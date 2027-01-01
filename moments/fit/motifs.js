// The FIT 1.2 motifs, ported call for call from motifs_elite.py, motifs_v2.py, motifs_v3.py, motifs_final.py and motifs_v12.py.
// Every random draw happens in the same order as in Python, so each picture makes the same choices.
import { normText, keptWords } from "./core.js";
import { mix, rgb, WHITE, mul, sub, union, gradientFill, hh, shr, pmod } from "./gfx.js";

const PI = Math.PI, cos = Math.cos, sin = Math.sin, int = Math.trunc;
const rad = d => d * PI / 180, deg = r => r * 180 / PI;

// ---------------- shared helpers ----------------
export function stroke(m, cx, cy, rx, ry, a0, a1, w, { rot = 0, taper = 0, n = 220, caps = true } = {}) {
  const outer = [], inner = [], cr = cos(rot), sr = sin(rot), ends = [];
  const pt = (a, kx, ky) => { const x = kx * cos(a), y = ky * sin(a); return [cx + x * cr - y * sr, cy + x * sr + y * cr]; };
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = a0 + (a1 - a0) * t, ww = w * (1 - taper * (1 - Math.pow(sin(PI * t), 0.6)));
    outer.push(pt(a, rx + ww / 2, ry + ww / 2)); inner.push(pt(a, rx - ww / 2, ry - ww / 2));
    if (i === 0 || i === n) ends.push([pt(a, rx, ry), ww]);
  }
  m.polygon(outer.concat(inner.reverse()));
  if (caps) for (const [[ex, ey], ww] of ends) m.ellipse([ex - ww / 2, ey - ww / 2, ex + ww / 2, ey + ww / 2]);
  return m;
}
export function rotRect(m, cx, cy, hw, hh_, ang) {
  const c = cos(ang), s = sin(ang);
  return m.polygon([[-hw, -hh_], [hw, -hh_], [hw, hh_], [-hw, hh_]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]));
}
export function half(C, cx, cy, size, ang) {
  const ca = cos(ang), sa = sin(ang), L = size * 4;
  return C.mask().polygon([[cx - L * ca - L * sa, cy - L * sa + L * ca], [cx + L * ca - L * sa, cy + L * sa + L * ca], [cx + L * ca, cy + L * sa], [cx - L * ca, cy - L * sa]]);
}
const sat = c => Math.max(...c) - Math.min(...c);
export function twoStrong(cols) { const srt = [0, 1, 2, 3].sort((i, j) => sat(cols[j]) - sat(cols[i])); return [cols[srt[0]], cols[srt[1]], cols[srt[2]]]; }
const el = (m, x, y, r, ry = null, o = {}) => { ry = ry === null ? r : ry; return m.ellipse([x - r, y - ry, x + r, y + ry], o); };
function line(C, pts, col, w, a = 1) { const m = C.mask().line(pts, Math.max(1, int(w)), "curve"); C.paint(m, col, a); }

// words and concepts (motifs_v2.words_of, motifs_v3.concepts_of)
export const wordsOf = text => normText(text || "").match(/[a-z0-9']+/g) || [];
const CONCEPTS = {
  water: "sea ocean swim swimming swam lake river beach wave waves surf sail sailing harbour cruise cruising ship yacht ferry", rise: "sunrise dawn daybreak", set: "sunset dusk",
  sun: "sun sunny sunshine summer", rain: "rain raining rainy storm drizzle wet", snow: "snow snowing winter frost ice", window: "window windows",
  home: "home house room kitchen indoors bed", drink: "tea coffee cup mug cocoa",
  together: "sister brother friend friends together partner husband wife mum dad mother father son daughter family we us",
  love: "love loved heart kiss", voice: "said say saying told tell spoke speak talked talk voice shouted words admitted confessed",
  weight: "carrying carried carry weight heavy burden held holding secret", years: "years year decades long",
  release: "lighter light free freedom relief released release finally lifted breathe breathed",
  quiet: "quiet calm still nothing nowhere peace peaceful slow rest", journey: "walk walked road journey trip travel train drive path",
  joy: "laugh laughed laughing happy joy celebrate party dance danced", loss: "miss missed lost goodbye gone funeral grief",
  fear: "scared afraid anxious worry worried nervous fear",
};
const W2C = {}; for (const [k, ws] of Object.entries(CONCEPTS)) for (const w of ws.split(" ")) if (!(w in W2C)) W2C[w] = k;
export function conceptsOf(words) { const out = []; for (const w of keptWords(words).filter(Boolean)) { const k = W2C[w] || W2C[w.replace(/s+$/, "")]; if (k && !out.includes(k)) out.push(k); } return out; }
export function customLayout(text) {
  const cs = conceptsOf(wordsOf(text || ""));
  if (cs.includes("water") || cs.includes("rise") || cs.includes("set") || cs.includes("sun")) return "custom_sea";
  if (cs.includes("window") || cs.includes("home")) return "custom_room";
  if (["weight", "voice", "release", "loss", "fear"].some(k => cs.includes(k))) return "custom_weight";
  return "custom_free";
}

// ---------------- named moments ----------------
function nest(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c;
  const warm = mix(cols[1], gold, 0.4);
  C.paint(C.mask().ellipse([fx - R * 1.6, fy - R * 1.4, fx + R * 1.6, fy + R * 1.5]).blur(R * 0.5), warm, 0.34);
  const seq = [cols[2], cols[0], cols[1], cols[3], ink, cols[0], cols[2], cols[1], cols[3], ink];
  for (let k = 0; k < 14; k++) {
    const m = C.mask(); const rx = R * er.r(0.88, 1.20), ry = R * er.r(0.58, 1.00), a0 = er.r(-0.40, 0.05), a1 = PI + er.r(-0.05, 0.40);
    const cx = fx + R * er.r(-0.05, 0.05), cy = fy - R * 0.12 + R * er.r(-0.05, 0.05), w = R * er.r(0.04, 0.10), rot = er.r(-0.25, 0.25);
    stroke(m, cx, cy, rx, ry, a0, a1, w, { rot, taper: 0.65 });
    const col = seq[k % seq.length];
    C.shadow(m, ink, 0.07, 0.008 * U, 0.003 * U, 0.005 * U); C.paint(m, col, col !== ink ? 0.88 : 0.55);
  }
  const ex = fx, ey = fy - R * 0.30, erx = R * 0.37, ery = R * 0.49;
  const egg = C.mask().ellipse([ex - erx, ey - ery, ex + erx, ey + ery]);
  solid(egg, mix(ground, WHITE, 0.55), 1.0);
  const sh = C.mask().ellipse([ex - erx + R * 0.14, ey - ery + R * 0.10, ex + erx + R * 0.14, ey + ery + R * 0.10]);
  const lit = mul(egg, sh.inverted()), shade = sub(egg, lit);
  C.paint(shade.blur(R * 0.05), mix(cols[0], ground, 0.35), 0.40);
  C.paint(C.mask().ellipse([ex - erx, ey - ery, ex + erx, ey + ery], { outline: 255, width: Math.max(2, int(R * 0.012)) }), gold, 0.85);
  C.paint(C.mask().ellipse([ex - erx * 0.62, ey - ery * 0.62, ex - erx * 0.18, ey - ery * 0.18]).blur(R * 0.03), WHITE, 0.55);
  const fseq = [cols[0], cols[2], cols[1], cols[3], cols[0], cols[2], cols[1]];
  for (let k = 0; k < 7; k++) {
    const m = C.mask(); const rx = R * er.r(0.85, 1.15), ry = R * er.r(0.22, 0.46), a0 = er.r(-0.25, 0.05), a1 = PI + er.r(-0.05, 0.25);
    const cx = fx + R * er.r(-0.05, 0.05), cy = fy - R * 0.14 + R * er.r(-0.03, 0.03), w = R * er.r(0.06, 0.12), rot = er.r(-0.10, 0.10);
    stroke(m, cx, cy, rx, ry, a0, a1, w, { rot, taper: 0.6 });
    C.shadow(m, ink, 0.16, 0.012 * U, 0.004 * U, 0.008 * U); C.paint(m, fseq[k], 0.95);
  }
  for (let k = 0; k < 7; k++) {
    const a = PI * (0.08 + 0.84 * k / 6), x = fx + R * cos(a), y = fy - R * 0.14 + R * 0.40 * sin(a);
    C.paint(C.mask().ellipse([x - R * 0.018, y - R * 0.018, x + R * 0.018, y + R * 0.018]), gold, 0.9);
  }
}

function ascent2(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c;
  const n = 6, sw = R * 0.40, sh = R * 0.30, ox = R * 0.34, oy = R * 0.22, Wd = n * sw + ox, Hd = n * sh + oy;
  const xs = fx - Wd / 2 - R * 0.05, yb = fy + Hd / 2 + R * 0.28; const [hi, lo] = twoStrong(cols);
  const tx = xs + n * sw, ty = yb - n * sh - oy;
  C.paint(C.mask().ellipse([tx - R * 1.3, ty - R * 1.2, tx + R * 0.9, ty + R * 0.9]).blur(R * 0.5), mix(gold, hi, 0.25), 0.34);
  C.paint(C.mask().polygon([[xs, yb], [xs + n * sw, yb], [xs + n * sw + ox, yb - oy], [xs - R * 0.9, yb - oy * 0.2]]).blur(R * 0.08), ink, 0.12);
  const un = C.mask(); const faces = [];
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), front = mix(mix(lo, ground, 0.10), hi, t), x0 = xs + k * sw, x1 = xs + (k + 1) * sw, yt = yb - (k + 1) * sh;
    const fr = [[x0, yt], [x1, yt], [x1, yb], [x0, yb]], top = [[x0, yt], [x1, yt], [x1 + ox, yt - oy], [x0 + ox, yt - oy]];
    un.polygon(fr); un.polygon(top); faces.push([fr, top, front, x0, x1, yt]);
  }
  const side = [[xs + n * sw, yb - n * sh], [xs + n * sw + ox, yb - n * sh - oy], [xs + n * sw + ox, yb - oy], [xs + n * sw, yb]];
  un.polygon(side); C.shadow(un, ink, 0.22, 0.02 * U, 0.010 * U, 0.014 * U);
  for (const [fr, top, front, x0, x1, yt] of faces) {
    C.paint(C.mask().polygon(fr), front, 0.98, "normal", c.tex);
    C.paint(C.mask().rectangle([x0, yt + (yb - yt) * 0.62, x1, yb]), ink, 0.10);
    C.paint(C.mask().polygon(top), mix(front, WHITE, 0.58), 0.98);
    C.paint(C.mask().line([[x0, yt], [x1, yt]], Math.max(2, int(1.8 * ss))), WHITE, 0.6);
    C.paint(C.mask().line([[x1, yt], [x1, yb]], Math.max(1, int(1.2 * ss))), ink, 0.35);
  }
  C.paint(C.mask().polygon(side), mix(hi, ink, 0.38), 0.98);
  const railOff = R * 0.42;
  const p0 = [xs + sw * 0.5 + ox * 0.5, yb - sh - oy * 0.5 - railOff], p1 = [xs + (n - 0.5) * sw + ox * 0.5, yb - n * sh - oy * 0.5 - railOff];
  for (let k = 0; k < n; k++) {
    const px = xs + (k + 0.5) * sw + ox * 0.5, pyb = yb - (k + 1) * sh - oy * 0.5, pyt = pyb - railOff;
    C.paint(C.mask().line([[px, pyb], [px, pyt]], Math.max(1, int(1.4 * ss))), ink, 0.55);
  }
  C.paint(C.mask().line([[p0[0] - sw * 0.4, p0[1] + sh * 0.4], [p1[0] + sw * 0.35, p1[1] - sh * 0.35]], Math.max(3, int(R * 0.03))), gold, 0.95);
  const dx = xs + n * sw + ox * 0.1, dy = yb - n * sh - oy - R * 0.70, dr = R * 0.22;
  for (let k = 0; k < 12; k++) {
    const a = k * PI / 6 + er.r(-0.05, 0.05), f = k % 2 ? 1.75 : 1.6;
    C.paint(C.mask().line([[dx + dr * 1.35 * cos(a), dy + dr * 1.35 * sin(a)], [dx + dr * f * cos(a), dy + dr * f * sin(a)]], Math.max(2, int(1.8 * ss))), gold, 0.9);
  }
  const m = C.mask().ellipse([dx - dr, dy - dr, dx + dr, dy + dr]); solid(m, mix(gold, hi, 0.15), 1.0);
  C.paint(mul(m, half(C, dx, dy, dr, -0.6)), mix(gold, WHITE, 0.35), 0.75);
  C.paint(C.mask().line([[xs - R * 1.0, yb + 1], [xs + Wd + R * 0.4, yb + 1]], Math.max(2, int(2.0 * ss))), ink, 0.8);
}

function threshold(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c;
  const yb = fy + R * 1.0, dw = R * 0.52, top = fy - R * 1.12, cyarc = top + dw, ww = R * 1.55, wt = top - R * 0.38;
  const wall = C.mask().rectangle([fx - ww, wt, fx + ww, yb]);
  C.shadow(wall, ink, 0.10, 0.02 * U, 0.008 * U, 0.012 * U); C.paint(wall, mix(cols[3], ground, 0.35), 0.80, "normal", c.tex);
  const arch = (hw, ytop, ybot) => C.mask().rectangle([fx - hw, ytop + hw, fx + hw, ybot]).ellipse([fx - hw, ytop, fx + hw, ytop + 2 * hw]);
  const frameO = arch(dw * 1.22, top - dw * 0.22, yb), frameI = arch(dw, top, yb), frame = sub(frameO, frameI);
  solid(frameO, cols[0], 0.0 + 0.001);
  const lightTop = mix(gold, WHITE, 0.45), lightBot = mix(cols[1], cols[2], 0.35);
  gradientFill(C, frameI, lightTop, lightBot, top, yb, 0.97);
  const inner2 = arch(dw * 0.58, top + dw * 0.55, yb - R * 0.06);
  gradientFill(C, inner2, mix(lightTop, ground, 0.35), mix(lightBot, gold, 0.3), top, yb, 0.55);
  const leaf = C.mask().polygon([[fx - dw, top + dw * 0.9], [fx - dw * 0.50, top + dw * 1.12], [fx - dw * 0.50, yb - R * 0.12], [fx - dw, yb]]);
  C.shadow(leaf, ink, 0.20, 0.012 * U, 0.004 * U, 0.004 * U); C.paint(leaf, cols[2], 0.95);
  C.paint(C.mask().line([[fx - dw * 0.50, top + dw * 1.12], [fx - dw * 0.50, yb - R * 0.12]], Math.max(2, int(2 * ss))), gold, 0.9);
  C.paint(C.mask().ellipse([fx - dw * 0.62 - R * 0.025, fy + R * 0.12 - R * 0.025, fx - dw * 0.62 + R * 0.025, fy + R * 0.12 + R * 0.025]), gold, 1.0);
  C.shadow(frame, ink, 0.18, 0.012 * U, 0.004 * U, 0.006 * U); C.paint(frame, cols[0], 0.97);
  C.paint(stroke(C.mask(), fx, cyarc - dw * 0.22 + dw * 0.22, dw * 1.22, dw * 1.22, PI, 2 * PI, Math.max(2, 1.6 * ss), { caps: false }), ink, 0.0);
  const spill = C.mask().polygon([[fx - dw * 0.5, yb], [fx + dw, yb], [fx + dw * 1.9, yb + R * 0.55], [fx - dw * 1.2, yb + R * 0.55]]);
  gradientFill(C, spill.blur(R * 0.04), mix(gold, ground, 0.1), mix(gold, ground, 0.8), yb, yb + R * 0.55, 0.55);
  solid(C.mask().rectangle([fx - dw * 1.38, yb, fx + dw * 1.38, yb + R * 0.075]), ink, 0.92);
  C.paint(C.mask().line([[fx - ww * 1.25, yb + R * 0.075], [fx + ww * 1.25, yb + R * 0.075]], Math.max(1, int(1.4 * ss))), ink, 0.5);
  C.paint(C.mask().ellipse([fx - R * 0.05, top - dw * 0.22 - R * 0.17, fx + R * 0.05, top - dw * 0.22 - R * 0.07]), gold, 1.0);
}

function cap(C, solid, x, y, sz, ang, col, ink, gold, al, tassel = true) {
  const ca = cos(ang), sa = sin(ang), T = (px, py) => [x + (px * ca - py * sa) * sz, y + (px * sa + py * ca) * sz];
  C.paint(C.mask().polygon([T(-0.56, 0.16), T(0.56, 0.16), T(0.50, 0.60), T(0.25, 0.74), T(-0.25, 0.74), T(-0.50, 0.60)]), mix(col, ink, 0.45), al);
  const board = [T(-1.0, 0.0), T(0.0, -0.46), T(1.0, 0.0), T(0.0, 0.46)];
  solid(C.mask().polygon(board), col, al);
  C.paint(C.mask().polygon([T(-1.0, 0.0), T(0.0, 0.46), T(1.0, 0.0), T(0.0, 0.0)]), ink, 0.16 * al);
  C.paint(C.mask().polygon(board, { outline: 255, width: Math.max(1, int(sz * 0.012)) }), WHITE, 0.35);
  const [bx, by] = T(0, 0), r = sz * 0.07;
  C.paint(C.mask().ellipse([bx - r, by - r, bx + r, by + r]), gold, 1.0);
  if (tassel) {
    C.paint(C.mask().line([T(0, 0), T(0.72, 0.10), T(0.80, 0.50)], Math.max(2, int(sz * 0.035)), "curve"), gold, 1.0);
    C.paint(C.mask().polygon([T(0.75, 0.48), T(0.85, 0.48), T(0.88, 0.70), T(0.72, 0.70)]), gold, 1.0);
  }
}
function rise(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c;
  C.paint(C.mask().ellipse([fx - R * 1.6, fy - R * 1.5, fx + R * 1.6, fy + R * 1.3]).blur(R * 0.55), mix(cols[1], gold, 0.35), 0.32);
  const P = t => [fx - R * 1.15 + t * R * 2.3, fy + R * 0.85 - R * 1.9 * Math.pow(t, 0.72)];
  [-0.28, 0.0, 0.28].forEach((off, k) => {
    const pts = []; for (let i = 0; i <= 80; i++) { const p = P(i / 80); pts.push([p[0] + off * R * (i / 80), p[1]]); }
    C.paint(C.mask().line(pts, Math.max(1, int((k === 1 ? 1.6 : 1.0) * ss)), "curve"), ink, k === 1 ? 0.45 : 0.20);
  });
  const spec = [[0.10, 0.62, ink, 0.97, true], [0.34, 0.40, cols[0], 0.96, true], [0.55, 0.34, cols[2], 0.94, true], [0.76, 0.27, cols[1], 0.92, false], [0.94, 0.21, mix(gold, cols[1], 0.3), 0.92, false]];
  spec.forEach(([t, sz, col, al, tas], k) => { const [x, y] = P(t), ang = -0.35 + k * 0.30 + er.r(-0.08, 0.08); cap(C, solid, x, y, R * sz, ang, col, ink, gold, al, tas); });
  const [x, y] = P(1.04), r = R * 0.05;
  C.paint(C.mask().ellipse([x - r * 3, y - r * 3, x + r * 3, y + r * 3]).blur(r * 1.6), gold, 0.7);
  C.paint(C.mask().ellipse([x - r, y - r, x + r, y + r]), gold, 1.0);
}

function closingArcV12(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c;
  const start = er.r(-2.4, -1.4), cnt = c.feat.count, nt = cnt >= 10 ? cnt : 48, tick = cnt >= 10 ? 10 : 4;
  for (let k = 0; k < nt; k++) {
    const a = 2 * PI * k / nt + start, r0 = R * 1.34, r1 = R * (k % tick ? 1.44 : 1.52);
    C.paint(C.mask().line([[fx + r0 * cos(a), fy + r0 * sin(a)], [fx + r1 * cos(a), fy + r1 * sin(a)]], Math.max(1, int((k % tick === 0 ? 2.2 : 1.4) * ss))), ink, k % tick === 0 ? 0.55 : 0.35);
  }
  C.paint(C.mask().ellipse([fx - R * 1.28, fy - R * 1.28, fx + R * 1.28, fy + R * 1.28]).blur(R * 0.05), mix(ground, WHITE, 0.55), 0.55);
  for (const [rd, wd, col, al, turn] of [[1.00, 0.17, cols[0], 0.97, 0.97], [0.76, 0.14, cols[2], 0.93, 0.80], [0.54, 0.11, cols[1], 0.93, 0.60]])
    solid(stroke(C.mask(), fx, fy, R * rd, R * rd, start, start + 2 * PI * turn, R * wd, { taper: 0.35 }), col, al);
  solid(C.mask().ellipse([fx - R * 0.26, fy - R * 0.26, fx + R * 0.26, fy + R * 0.26]), mix(gold, cols[1], 0.25), 1.0);
  C.paint(C.mask().ellipse([fx - R * 0.26, fy - R * 0.26, fx + R * 0.26, fy + R * 0.26], { outline: 255, width: Math.max(2, int(1.6 * ss)) }), ground, 0.75);
  const gx = fx + R * cos(start), gy = fy + R * sin(start);
  C.paint(C.mask().ellipse([gx - R * 0.26, gy - R * 0.26, gx + R * 0.26, gy + R * 0.26]).blur(R * 0.08), gold, 0.45);
  C.paint(C.mask().ellipse([gx - R * 0.085, gy - R * 0.085, gx + R * 0.085, gy + R * 0.085]), gold, 1.0);
  C.paint(C.mask().ellipse([gx - R * 0.085, gy - R * 0.085, gx + R * 0.085, gy + R * 0.085], { outline: 255, width: Math.max(1, int(1.4 * ss)) }), ink, 0.6);
  const aEnd = start + 2 * PI * 0.97;
  C.paint(stroke(C.mask(), fx, fy, R, R, aEnd + 0.06, start + 2 * PI - 0.02, Math.max(1.5, 1.8 * ss), { caps: false }), ink, 0.6);
}

function convergence(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid, s } = c; const [A, B] = twoStrong(cols);
  const sep = R * (0.92 - 0.42 * s.resolution), ax = fx - sep, bx = fx + sep;
  for (const [side, x0, col] of [[-1, ax, A], [1, bx, B]]) for (let k = 0; k < 4; k++) {
    const Lb = R * (1.9 - 0.35 * k), y = fy + (k - 1.5) * R * 0.26, xs = x0 + side * R * 0.55, xe = xs + side * Lb;
    C.paint(C.mask().rectangle([Math.min(xs, xe), y - R * 0.035, Math.max(xs, xe), y + R * 0.035]), mix(col, ground, 0.15 + 0.17 * k), 0.85, "normal", c.tex);
  }
  const ma = el(C.mask(), ax, fy, R * 0.95), mb = rotRect(C.mask(), bx, fy, R * 0.80, R * 0.80, 0.785 * (1 - 0.7 * s.resolution));
  solid(ma, A, 0.95); solid(mb, B, 0.92);
  const lens = mul(ma, mb); C.paint(lens, mix(gold, A, 0.2), 0.97);
  C.paint(mul(lens, half(C, fx, fy, R, 0.4)), mix(gold, WHITE, 0.35), 0.5);
  line(C, [[fx, fy - R * 1.55], [fx, fy + R * 1.55]], ink, 1.2 * ss, 0.55);
  line(C, [[ax - R * 1.3, fy + R * 1.08], [bx + R * 1.3, fy + R * 1.08]], ink, 1.6 * ss, 0.7);
  C.paint(el(C.mask(), fx, fy - R * 1.25, R * 0.07), gold, 1.0);
}

function openHorizon(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, ss, solid } = c; const [A, B, D] = twoStrong(cols); const hz = c.horizon, W = C.w;
  C.paint(el(C.mask(), fx, hz, R * 2.4, R * 1.5).blur(R * 0.6), mix(gold, A, 0.3), 0.30);
  for (let k = 0; k < 6; k++) {
    const y0 = hz + R * (0.04 + 0.19 * k * (1 + 0.12 * k)), hb = R * (0.07 + 0.025 * k);
    C.paint(C.mask().rectangle([0, y0, W, y0 + hb]), mix([B, D, mix(B, ink, 0.2)][k % 3], ground, 0.15 + 0.06 * k), 0.75 - 0.06 * k, "normal", c.tex);
  }
  const sunR = R * 1.0;
  for (let k = 3; k > 0; k--) {
    const m = el(C.mask(), fx, hz, sunR * (1 + 0.25 * k)), up = C.mask().rectangle([0, 0, W, hz]);
    C.paint(mul(m, up), mix(mix(gold, A, 0.4), ground, 0.40 + 0.13 * k), 0.75);
  }
  const m = C.mask().pieslice([fx - sunR, hz - sunR, fx + sunR, hz + sunR], 180, 360); solid(m, A);
  C.paint(mul(m, half(C, fx, hz - sunR * 0.4, sunR, -2.5)), mix(A, gold, 0.5), 0.6);
  for (let k = 0; k < 9; k++) { const y = hz + R * 0.09 + k * R * 0.12, wv = sunR * (0.85 - 0.085 * k); C.paint(C.mask().rectangle([fx - wv, y, fx + wv, y + R * 0.032]), A, 0.75 - 0.06 * k); }
  const side = fx < W / 2 ? 1 : -1;
  [[1.9, 1.15], [2.45, 0.7]].forEach(([dx, hgt], k) => {
    const x = fx + side * dx * R;
    solid(C.mask().polygon([[x, hz - hgt * R], [x + side * 0.42 * hgt * R, hz - R * 0.02], [x - side * 0.05 * R, hz - R * 0.02]]), k === 0 ? mix(ink, B, 0.35) : mix(B, ground, 0.2), 0.95);
  });
  line(C, [[0, hz], [W, hz]], ink, 1.6 * ss, 0.75);
}

function ringsOfYearsV12(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid, s } = c; const [A, B] = twoStrong(cols);
  const cnt = c.feat.count, n = cnt >= 3 ? Math.max(3, Math.min(60, cnt)) : 8 + int(s.span * 5), drift = er.r(0, 6.283);
  const outer = el(C.mask(), fx, fy, R * 1.3); C.shadow(outer, ink, 0.16, 0.02 * U, 0.008 * U, 0.012 * U);
  const goldK = 2 + int(er.u() * (n - 4));
  for (let k = 0; k < n; k++) {
    const t = k / n, r = R * 1.3 * (1 - t * 0.92), cx = fx + cos(drift) * R * 0.55 * t, cy = fy + sin(drift) * R * 0.55 * t;
    C.paint(el(C.mask(), cx, cy, r), k < n - 1 ? mix(mix(A, ground, 0.12 + 0.30 * (k % 2)), mix(B, WHITE, 0.25), t * 0.8) : mix(A, ink, 0.35), 0.97, "normal", c.tex);
    const w = Math.max(k === goldK ? 2 : 1, int((k === goldK ? 3 : (n <= 20 ? 1.1 : 0.8)) * ss));
    C.paint(el(C.mask(), cx, cy, r, null, { outline: 255, width: w }), k === goldK ? gold : ink, k === goldK ? 0.95 : 0.45);
  }
  const a0 = deg(drift) + 150, ext = 26 + 30 * (1 - s.resolution);
  const wedge = C.mask().pieslice([fx - R * 1.32, fy - R * 1.32, fx + R * 1.32, fy + R * 1.32], a0, a0 + ext);
  C.paint(wedge, ground, 1.0);
  const am = rad(a0 + ext / 2), ox = cos(am) * R * 0.15, oy = sin(am) * R * 0.15;
  solid(mul(wedge, outer).shifted(int(ox), int(oy)), mix(gold, A, 0.25), 0.97);
  for (const a of [a0, a0 + ext]) { const r_ = rad(a); line(C, [[fx, fy], [fx + R * 1.32 * cos(r_), fy + R * 1.32 * sin(r_)]], ink, 1.3 * ss, 0.6); }
}

function linkedRings(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, ss, solid } = c; const [A, B] = twoStrong(cols);
  const ro = R * 0.86, w = R * 0.17, dx = R * 0.52;
  const ring = x => { const m = el(C.mask(), x, fy, ro); el(m, x, fy, ro - w, null, { fill: 0 }); return m; };
  const r1 = ring(fx - dx), r2 = ring(fx + dx); const c1 = A; let c2 = mix(gold, B, 0.15);
  if (Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]) < 0.35) c2 = mix(B, ink, 0.15);
  solid(r1, c1, 0.97); solid(r2, c2, 0.97);
  const over = C.mask().rectangle([0, 0, C.w, fy]);
  C.paint(mul(mul(r1, r2), over), c1, 1.0);
  C.paint(mul(r1, half(C, fx - dx, fy, ro, -0.8)), mix(c1, WHITE, 0.3), 0.35);
  C.paint(mul(r2, half(C, fx + dx, fy, ro, -0.8)), mix(c2, WHITE, 0.35), 0.45);
  line(C, [[fx - R * 2.1, fy + ro + R * 0.2], [fx + R * 2.1, fy + ro + R * 0.2]], ink, 1.8 * ss, 0.75);
  for (let k = 0; k < 7; k++) for (const side of [-1, 1]) {
    const t = (k + 1) / 7, x = fx + side * R * (0.25 + 1.5 * t), y = fy - ro - R * (0.12 + 0.38 * sin(PI * t)), r = R * (0.075 - 0.006 * k);
    const m = k % 3 === 1 ? rotRect(C.mask(), x, y, r * 0.8, r * 0.8, 0.6 * side) : el(C.mask(), x, y, r);
    C.paint(m, [A, gold, B][k % 3], 0.9);
  }
}

function emptyPlace(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid, s } = c; const [A, B] = twoStrong(cols);
  const cy = fy - R * 0.15, rw = R * 0.22, gy = fy + R * 1.42, side = er.u() < 0.5 ? 1 : -1;
  const gapC = side > 0 ? 60 : 120, gap = 46 + 30 * (1 - s.resolution);
  C.paint(el(C.mask(), fx, cy, R - rw), mix(ground, B, 0.16), 0.9);
  const ringc = mix(A, ground, 0.08);
  const m = stroke(C.mask(), fx, cy, R - rw / 2, R - rw / 2, rad(gapC + gap / 2), rad(gapC + 360 - gap / 2), rw, { caps: false });
  solid(m, ringc, 0.96); C.paint(mul(m, half(C, fx, cy, R, -0.6)), mix(ringc, WHITE, 0.25), 0.35);
  // the missing piece, rotated and set down on the ground line
  const piece = stroke(C.mask(), fx, cy, R - rw / 2, R - rw / 2, rad(gapC - gap / 2 + 3), rad(gapC + gap / 2 - 3), rw, { caps: false, n: 60 });
  const bb = alphaBox(piece);
  if (bb) {
    const k = C.k, [x0, y0, x1, y1] = bb, cw = x1 - x0, ch = y1 - y0, ang = side * 18 * PI / 180;
    const rw2 = Math.ceil(Math.abs(cw * cos(ang)) + Math.abs(ch * sin(ang))) + 2, rh2 = Math.ceil(Math.abs(cw * sin(ang)) + Math.abs(ch * cos(ang))) + 2;
    const rot = C.mask(); const rc = new (rot.cv.constructor)(rw2, rh2); const rg = rc.getContext("2d");
    rg.translate(rw2 / 2, rh2 / 2); rg.rotate(ang); rg.drawImage(piece.cv, x0, y0, cw, ch, -cw / 2, -ch / 2, cw, ch);
    const tb = alphaBoxCanvas(rc) || [0, 0, rw2, rh2];
    const tw = tb[2] - tb[0], th_ = tb[3] - tb[1];
    const px = int(fx + side * R * 0.95 - (tw / k) / 2), py = int(gy - th_ / k);
    const pm = C.mask(); pm.g.save(); pm.g.setTransform(1, 0, 0, 1, 0, 0); pm.g.drawImage(rc, tb[0], tb[1], tw, th_, Math.round(px * k), Math.round(py * k), tw, th_); pm.g.restore();
    solid(pm, mix(A, ink, 0.25), 0.97);
  }
  line(C, [[fx - R * 1.9, gy], [fx + R * 2.3, gy]], ink, 1.8 * ss, 0.8);
  const vx = fx - side * R * 1.45, vt = cy - R * 0.85;
  solid(C.mask().rectangle([vx - R * 0.06, vt, vx + R * 0.06, gy]), mix(ink, B, 0.45), 0.95);
  solid(el(C.mask(), vx, vt - R * 0.16, R * 0.12), gold, 1.0);
  for (let k = 1; k <= 2; k++) { const rr = R * (1 + 0.16 * k); C.paint(stroke(C.mask(), fx, cy, rr, rr, rad(gapC + gap), rad(gapC + 360 - gap * (1 + k * 0.5)), Math.max(1.5, 1.1 * ss), { caps: false }), ink, 0.32 / k); }
  for (let k = 0; k < 6; k++) {
    const t = (k + 1) / 6, a = rad(gapC), x = fx + cos(a) * R + side * R * 0.10 * sin(k * 1.7), y = cy + sin(a) * R + t * (gy - cy - sin(a) * R) * 0.82, r = R * (0.05 - 0.005 * k);
    C.paint(rotRect(C.mask(), x, y, r, r, k * 0.5), mix(A, ground, 0.15 + 0.1 * k), 0.85);
  }
}
function alphaBoxCanvas(cv) {
  const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
const alphaBox = m => alphaBoxCanvas(m.cv);

// ---------------- your own moment (custom) ----------------
function pal(c, th) { let [a, b, d] = twoStrong(c.cols); if (shr(th, 3) & 1) [a, b] = [b, a]; return [a, b, d]; }
function rainV3(c, clipm, th, cx, cy, halfw) {
  const { C, R, ink, ss } = c; const ang = 1.15 + pmod(shr(th, 29), 30) / 100, dx = cos(ang), dy = sin(ang);
  const m = C.mask(), sp = R * 0.075, L = halfw * 3;
  for (let k = -40; k <= 40; k++) { const ox = cx + k * sp * 1.6; m.line([[ox - dx * L, cy - dy * L], [ox + dx * L, cy + dy * L]], Math.max(1, int(1.1 * ss))); }
  C.paint(mul(m, clipm), ink, 0.13);
  const m2 = C.mask();
  for (let k = 0; k < 9; k++) {
    const x = cx + (pmod(shr(th, k + 3), 100) / 100 - 0.5) * halfw * 2.4, y = cy - halfw * (1.05 + 0.35 * pmod(shr(th, k + 11), 100) / 100);
    m2.line([[x, y], [x + dx * R * 0.12, y + dy * R * 0.12]], Math.max(1, int(1.3 * ss)));
  }
  C.paint(m2, ink, 0.45);
}
function baseHorizon(c, cs, words, th) {
  const { C, R, fx, fy, ink, ground, gold, U, ss, s } = c; const [A, B] = pal(c, th); const Rc = R * 1.05;
  const circ = C.mask().ellipse([fx - Rc, fy - Rc, fx + Rc, fy + Rc]); C.shadow(circ, ink, 0.16, 0.02 * U, 0.008 * U, 0.012 * U);
  const yh = fy + R * (0.02 + 0.10 * pmod(shr(th, 5), 5) / 4), setting = cs.includes("set");
  const skyT = mix(ground, B, 0.18), skyB = setting ? mix(mix(gold, A, 0.55), ground, 0.15) : mix(gold, WHITE, 0.35);
  gradientFill(C, circ, skyT, skyB, fy - Rc, yh, 0.97);
  const sx = fx + R * (pmod(shr(th, 9), 100) / 100 - 0.5) * 0.7;
  if (cs.includes("rise") || cs.includes("set") || cs.includes("sun")) {
    const sr = R * 0.36, sy = yh + (setting ? R * 0.12 : 0);
    for (let k = 0; k < 11; k++) {
      const a = PI + PI * (k + 0.5) / 11, f = k % 2 ? 1.55 : 1.4;
      C.paint(mul(C.mask().line([[sx + sr * 1.18 * cos(a), sy + sr * 1.18 * sin(a)], [sx + sr * f * cos(a), sy + sr * f * sin(a)]], Math.max(1, int(1.5 * ss))), circ), gold, 0.85);
    }
    const m = C.mask().ellipse([sx - sr, sy - sr, sx + sr, sy + sr]), up = C.mask().rectangle([0, 0, C.w, yh]);
    const sun = mul(mul(m, up), circ);
    C.paint(sun, setting ? mix(A, gold, 0.25) : mix(gold, A, 0.2), 0.98);
    C.paint(mul(sun, half(C, sx, sy, sr, -2.2 + pmod(shr(th, 13), 100) / 100)), mix(gold, WHITE, 0.3), 0.6);
  }
  const ph = pmod(shr(th, 17), 628) / 100, nb = 4 + int(s.energy * 2);
  const ramp = [mix(A, ground, 0.1), mix(A, B, 0.45), B, mix(B, ink, 0.2), mix(A, ink, 0.3), mix(B, ink, 0.35)];
  for (let k = 0; k < nb; k++) {
    const y0 = yh + k * (fy + Rc - yh) / nb, amp = R * (0.018 + 0.012 * k); const top = [];
    for (let i = 0; i <= 90; i++) top.push([fx - Rc + i * 2 * Rc / 90, y0 + amp * sin(ph + k * 1.1 + i / 90 * 2 * PI * (1.5 + 0.4 * k))]);
    C.paint(mul(C.mask().polygon(top.concat([[fx + Rc, fy + Rc + 4], [fx - Rc, fy + Rc + 4]])), circ), ramp[k % ramp.length], 0.97, "normal", c.tex);
    C.paint(mul(C.mask().line(top, Math.max(1, int(1.3 * ss)), "curve"), circ), WHITE, 0.45);
  }
  if (setting || cs.includes("sun") || cs.includes("rise"))
    for (let k = 0; k < 6; k++) { const yy = yh + R * 0.06 + k * R * 0.085, wv = R * 0.30 * (1 - k * 0.14); C.paint(mul(C.mask().rectangle([sx - wv, yy, sx + wv, yy + R * 0.025]), circ), gold, 0.75 - 0.08 * k); }
  C.paint(C.mask().line([[fx - Rc * 1.45, yh], [fx + Rc * 1.45, yh]], Math.max(1, int(1.6 * ss))), ink, 0.75);
  C.paint(C.mask().ellipse([fx - Rc, fy - Rc, fx + Rc, fy + Rc], { outline: 255, width: Math.max(2, int(1.6 * ss)) }), ink, 0.55);
  if (cs.includes("together") || cs.includes("love")) {
    const px = sx + R * (sx < fx ? 0.34 : -0.34), py = yh + R * 0.30, r = R * 0.13;
    const a = C.mask().ellipse([px - r * 1.55, py - r, px + r * 0.45, py + r]), b = C.mask().ellipse([px - r * 0.45, py - r * 0.92, px + r * 1.4, py + r * 0.92]);
    c.solid(a, mix(A, ink, 0.15), 0.97); c.solid(b, mix(gold, A, 0.2), 0.95); C.paint(mul(a, b), mix(A, ink, 0.45), 0.85);
    for (const k of [1, 2]) C.paint(mul(stroke(C.mask(), px, py + r * 0.6, r * (1.6 + 0.9 * k), r * (0.35 + 0.15 * k), 0.2, PI - 0.2, Math.max(1.5, 1.2 * ss), { caps: false }), circ), WHITE, 0.6);
  }
  if (cs.includes("rain")) rainV3(c, circ, th, fx, fy, Rc);
  return circ;
}

function panesFinal(c, cs, words, th) {
  const { C, R, fx, fy, cols, ink, ground, gold, U, ss, solid, s } = c; let [A, B, D] = twoStrong(cols); if (shr(th, 3) & 1) [A, B] = [B, A];
  const h = R * 0.92, g = R * 0.055;
  const bx0 = fx - h * 1.55, bx1 = fx + h * 1.15, by0 = fy - h * 1.75, by1 = fy + h;
  const back = C.mask().rectangle([bx0, by0, bx1, by1]);
  gradientFill(C, back, mix(B, ground, 0.72), mix(B, ground, 0.45), by0, by1, 0.85);
  C.paint(el(C.mask(), fx - h * 0.55, fy - h * 0.85, h * 1.45, null, { outline: 255, width: Math.max(2, int(1.4 * ss)) }), ink, 0.35);
  const sq = C.mask().rectangle([fx - h, fy - h, fx + h, fy + h]); C.shadow(sq, ink, 0.18, 0.02 * U, 0.008 * U, 0.012 * U);
  const tones = [[mix(gold, WHITE, 0.45), mix(B, ground, 0.2)], [mix(B, WHITE, 0.2), B], [A, mix(A, ink, 0.25)], [mix(A, B, 0.5), mix(B, ink, 0.3)]];
  const order = [0, 1, 2, 3].map(i => pmod(shr(th, 2 * i), 4)); const panes = [];
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
    const x0 = sx < 0 ? fx - h : fx + g / 2, x1 = sx < 0 ? fx - g / 2 : fx + h, y0 = sy < 0 ? fy - h : fy + g / 2, y1 = sy < 0 ? fy - g / 2 : fy + h;
    const m = C.mask().rectangle([x0, y0, x1, y1]);
    const [t0, t1] = sy < 0 ? tones[(i + order[0]) % 4] : tones[2 + (i + order[1]) % 2];
    gradientFill(C, m, t0, t1, y0, y1, 0.97); panes.push([m, x0, y0, x1, y1]);
  });
  { const [m, x0, y0, x1, y1] = panes[order[2]]; C.paint(mul(m, half(C, (x0 + x1) / 2, (y0 + y1) / 2, R, 0.6 + pmod(shr(th, 21), 100) / 100)), mix(D, gold, 0.3), 0.45); }
  const fr = C.mask().rectangle([fx - h, fy - h, fx + h, fy + h], { outline: 255, width: Math.max(3, int(R * 0.03)) });
  fr.rectangle([fx - g / 2, fy - h, fx + g / 2, fy + h]); fr.rectangle([fx - h, fy - g / 2, fx + h, fy + g / 2]);
  C.paint(fr, mix(ink, A, 0.25), 0.9);
  if (cs.includes("rain")) {
    const ang = 1.18 + pmod(shr(th, 29), 25) / 100, dx = cos(ang), dy = sin(ang), rm = C.mask(), sp = R * 0.085, L = h * 4;
    for (let k = -45; k <= 45; k++) { const ox = fx + k * sp; rm.line([[ox - dx * L, fy - dy * L], [ox + dx * L, fy + dy * L]], Math.max(1, int(1.1 * ss))); }
    C.paint(mul(rm, back), ink, 0.16);
    const drops = C.mask();
    for (let k = 0; k < 14; k++) {
      const hk = hh("D", String(k), String(th)), x = fx + (pmod(hk, 1000) / 1000 - 0.5) * 1.8 * h, y = fy + (pmod(shr(hk, 10), 1000) / 1000 - 0.5) * 1.8 * h;
      const r = R * (0.012 + 0.012 * pmod(shr(hk, 20), 3)); el(drops, x, y, r * 0.8, r);
    }
    C.paint(mul(drops, sq), WHITE, 0.75);
  }
  solid(C.mask().rectangle([fx - h * 1.35, fy + h, fx + h * 1.45, fy + h + R * 0.06]), mix(A, ink, 0.5), 0.95);
  if (cs.includes("drink")) {
    const bx = fx + h * (0.72 + 0.12 * (pmod(shr(th, 25), 100) / 100)), br = R * 0.50, by = fy + h;
    const bowl = C.mask().pieslice([bx - br, by - br, bx + br, by + br], 0, 180).shifted(0, -int(br * 0.98));
    solid(bowl, mix(mix(gold, A, 0.15), ink, 0.08), 1.0);
    C.paint(mul(bowl, half(C, bx, by - br * 0.5, br, -0.9)), mix(A, gold, 0.4), 0.7);
    line(C, [[bx - br * 1.05, by - br * 0.98], [bx + br * 1.05, by - br * 0.98]], mix(ink, A, 0.3), Math.max(3, R * 0.03), 0.95);
    [-0.38, 0.0, 0.38].forEach((dx_, k) => {
      const n = 40, top = R * (1.25 + 0.35 * (k === 1)); const pts = [];
      for (let i = 0; i <= n; i++) pts.push([bx + dx_ * br + R * 0.07 * sin(i / n * 2 * PI * 1.3 + k * 1.7) * (0.4 + i / n), by - br * 1.08 - i / n * top]);
      C.paint(C.mask().line(pts, Math.max(3, int(R * 0.03)), "curve"), k === 1 ? gold : WHITE, 0.95);
      C.paint(C.mask().line(pts, Math.max(1, int(R * 0.008)), "curve"), ink, 0.25);
    });
  }
  if (cs.includes("quiet")) for (let k = 0; k < 3; k++) {
    const y = fy + h + R * (0.28 + 0.16 * k), L_ = h * (2.6 - 0.55 * k);
    C.paint(C.mask().rectangle([fx - h * 1.35, y, fx - h * 1.35 + L_, y + R * 0.045]), mix([A, B, D][k], ground, 0.3 + 0.1 * k), 0.85, "normal", c.tex);
  }
}

function weightFinal(c, cs, words, th) {
  const { C, R, fx, fy, cols, ink, ground, gold, U, ss, solid, s } = c; let [A, B] = twoStrong(cols); if (shr(th, 3) & 1) [A, B] = [B, A];
  const dirx = shr(th, 4) & 1 ? 1 : -1, x0 = fx - R * 1.35 - dirx * R * 0.35, x1 = fx + R * 1.35 - dirx * R * 0.35, yt = fy + R * 0.05, yb = fy + R * 1.15;
  const xm = (x0 + x1) / 2 + R * (pmod(shr(th, 7), 100) / 100 - 0.5) * 0.4;
  const release = ["release", "voice", "joy"].some(k => cs.includes(k)), open_ = release ? R * (0.12 + 0.22 * s.resolution) : R * 0.04;
  const heavy = mix(A, ink, 0.25), heavy2 = mix(B, ink, 0.2);
  C.paint(el(C.mask(), xm + dirx * R * 0.6, fy - R * 0.9, R * 1.3, R * 1.0).blur(R * 0.5), mix(gold, WHITE, 0.2), 0.5);
  const left = C.mask().polygon([[x0, yt + R * 0.08], [xm - open_, yt], [xm - R * 0.015, yb], [x0, yb]]);
  const right = C.mask().polygon([[xm + open_, yt - R * 0.05], [x1, yt + R * 0.12], [x1, yb], [xm + R * 0.015, yb]]);
  const block = union(left, right); C.shadow(block, ink, 0.2, 0.02 * U, 0.008 * U, 0.012 * U);
  const nl = 5 + (cs.includes("years") ? 4 : 0) + words.length % 3;
  for (let k = 0; k < nl; k++) {
    const t = k / nl, ya = yt - R * 0.06 + (yb - yt + R * 0.06) * t, yb_ = yt - R * 0.06 + (yb - yt + R * 0.06) * (k + 1) / nl;
    const col = mix(k % 2 ? mix(heavy2, ground, 0.35) : mix(heavy, ground, 0.25), mix(heavy, ink, 0.25), t);
    C.paint(mul(C.mask().rectangle([x0, ya, x1, yb_ + 1]), block), col, 0.98, "normal", c.tex);
  }
  for (let k = 1; k < nl; k++) { const y = yt - R * 0.06 + (yb - yt + R * 0.06) * k / nl; line(C, [[x0, y], [x1, y]], WHITE, 1.0 * ss, 0.0); }
  for (const poly of [[[xm - open_, yt], [xm - R * 0.015, yb]], [[xm + open_, yt - R * 0.05], [xm + R * 0.015, yb]]]) C.paint(C.mask().line(poly, Math.max(3, int(R * 0.024))), gold, 0.97);
  if (cs.includes("voice")) for (let k = 0; k < 3; k++) {
    const rr = R * (0.38 + 0.28 * k);
    C.paint(stroke(C.mask(), xm, yt, rr, rr * 0.9, PI + 0.6 - 0.08 * k, 2 * PI - 0.6 + 0.08 * k, Math.max(2, R * (0.036 - 0.008 * k)), { caps: true }), k !== 1 ? gold : mix(heavy, ink, 0.3), 0.95 - 0.15 * k);
  }
  if (release) {
    const n = 10 + int(s.energy * 4), ex = xm + dirx * R * 1.55, ey = fy - R * 1.45;
    for (let k = 0; k < n; k++) {
      const t = (k + 1) / (n + 1), hk = hh("F", String(k), String(th));
      const x = xm + (ex - xm) * Math.pow(t, 1.3) + (pmod(hk, 1000) / 1000 - 0.5) * R * 0.32 * (0.4 + t), y = yt - R * 0.45 + (ey - yt + R * 0.45) * t;
      const sz = R * (0.17 - 0.11 * t), col = mix(mix(heavy, heavy2, pmod(shr(hk, 10), 2)), mix(gold, WHITE, 0.3), Math.pow(t, 0.7));
      const m = C.mask(), rot = pmod(shr(hk, 12), 628) / 100, kind = pmod(shr(hk, 20), 3);
      if (kind === 0) m.polygon([0, 1, 2].map(i => [x + sz * 1.2 * cos(rot + i * 2.094), y + sz * 1.2 * sin(rot + i * 2.094)]));
      else if (kind === 1) rotRect(m, x, y, sz * 0.8, sz * 0.8, rot); else el(m, x, y, sz * 0.75);
      if (t < 0.5) C.shadow(m, ink, 0.12, 0.008 * U, 0.003 * U, 0.005 * U);
      C.paint(m, col, 0.97 - 0.2 * t);
    }
    const rr = R * 0.30;
    C.paint(el(C.mask(), ex, ey, rr, null, { outline: 255, width: Math.max(3, int(R * 0.03)) }), gold, 0.95);
    C.paint(el(C.mask(), ex, ey, rr * 0.55), mix(gold, WHITE, 0.55), 0.8);
  }
  if (cs.includes("together") || cs.includes("love")) {
    const r = R * 0.12, py = yt - R * 0.25, a = el(C.mask(), xm - r * 0.6, py, r), b = el(C.mask(), xm + r * 0.6, py, r);
    solid(a, A, 0.95); solid(b, B, 0.95); C.paint(mul(a, b), mix(A, ink, 0.4), 0.85);
  }
  line(C, [[x0 - R * 0.5, yb + 1], [x1 + R * 0.5, yb + 1]], ink, 2 * ss, 0.85);
  if (cs.includes("years")) for (let k = 0; k < nl + 3; k++) { const x = x0 + (x1 - x0) * k / (nl + 2); line(C, [[x, yb + R * 0.08], [x, yb + R * 0.2]], ink, 1.3 * ss, 0.6); }
}

function construction(c, cs, words, th) {
  const { C, R, fx, fy, cols, ink, ground, gold, U, ss, solid, s } = c; let [A, B, D] = twoStrong(cols); if (shr(th, 3) & 1) [A, B] = [B, A];
  const rot = pmod(shr(th, 5), 628) / 100;
  C.paint(rotRect(C.mask(), fx - R * 0.55, fy + R * 0.25, R * 1.0, R * 1.0, rot * 0.15), mix(D, ground, 0.5), 0.75, "normal", c.tex);
  const circ = el(C.mask(), fx + R * 0.15, fy - R * 0.1, R * 0.95); solid(circ, A, 0.95);
  const ws = words.filter(w => w.length > 2).slice(0, 7), palx = [B, D, mix(A, gold, 0.5), mix(B, ink, 0.3), mix(A, WHITE, 0.35)];
  ws.forEach((w, i) => {
    const hw = hh("C", w, String(i), String(th)), px = fx + (pmod(hw, 1000) / 1000 - 0.5) * R * 0.9, py = fy + (pmod(shr(hw, 10), 1000) / 1000 - 0.5) * R * 0.9;
    C.paint(mul(circ, half(C, px, py, R, pmod(shr(hw, 20), 628) / 100)), palx[pmod(shr(hw, 30), palx.length)], 0.45);
  });
  const up = s.resolution >= 0.5, tw = R * 0.95, tt = R * 1.5, tx0 = fx + R * 0.75, ty0 = fy + R * 0.85;
  const pts = up ? [[tx0 - tw, ty0], [tx0 + tw * 0.4, ty0], [tx0 - tw * 0.2, ty0 - tt]] : [[tx0 - tw, ty0 - tt], [tx0 + tw * 0.4, ty0 - tt], [tx0 - tw * 0.2, ty0]];
  const tri = C.mask().polygon(pts); solid(tri, B, 0.88); C.paint(mul(tri, circ), mix(mix(A, B, 0.5), ink, 0.35), 0.85);
  const ang = -0.5 - 0.6 * s.tension + pmod(shr(th, 13), 40) / 100, L = R * 2.4;
  line(C, [[fx - L * cos(ang), fy - L * sin(ang)], [fx + L * cos(ang), fy + L * sin(ang)]], ink, Math.max(3, R * 0.025), 0.85);
  const n = 3 + words.length % 5;
  for (let k = 0; k < n; k++) { const a = -2.4 + k * 0.32, rr = R * 1.55, r = R * (0.13 - 0.016 * k); C.paint(el(C.mask(), fx + rr * cos(a), fy + rr * sin(a), r), [gold, ink, B, A][k % 4], 0.9); }
  if (s.warmth >= 0.6) solid(C.mask().pieslice([fx - R * 0.45, fy - R * 1.55, fx + R * 0.45, fy - R * 0.65], 180, 360), mix(gold, A, 0.2), 0.97);
  if (s.tension >= 0.5) { const p = []; for (let k = 0; k < 11; k++) p.push([fx - R * 1.2 + k * R * 0.24, fy + R * 1.2 + (k % 2 ? R * 0.12 : -R * 0.12)]); line(C, p, ink, Math.max(2, R * 0.018), 0.85); }
  line(C, [[fx - R * 1.6, fy + R * 1.05], [fx + R * 1.8, fy + R * 1.05]], ink, (1 + 2 * s.span) * ss, 0.75);
}

function momentForm(c) {
  const words = wordsOf(c.words || ""), th = words.length ? hh("T", words.join(" ")) : int(c.er.u() * 1e12), cs = conceptsOf(words);
  if (cs.includes("water") || (cs.includes("journey") && (cs.includes("rise") || cs.includes("set")))) baseHorizon(c, cs, words, th);
  else if (cs.includes("window") || cs.includes("home")) panesFinal(c, cs, words, th);
  else if (["weight", "voice", "release", "loss", "fear"].some(k => cs.includes(k))) weightFinal(c, cs, words, th);
  else if (cs.includes("rise") || cs.includes("set") || cs.includes("sun")) baseHorizon(c, cs, words, th);
  else construction(c, cs, words, th);
}

// ---------------- FIT 1.3: Paw in Time ----------------
// "Companion", drawn paw-aware. The paw window is a 320 x 300 design space scaled to the picture
// (the same mapping as render.js pawPath), so the motif can give each toe its own small field of
// colour and fit the companion scene to the main pad: the moment as a warm circle, the companion
// leaning into it, and an almost-closed gold ring binding the two.
const PAW_TOES = [[88, 78, 30, 40, -16], [146, 52, 30, 42, 0], [205, 60, 29, 40, 12], [253, 105, 26, 34, 26]];

// FIT 1.3.1: the pet within the paw. The pet's colour, treasures and mannerisms are read from the
// owner's words, deterministically (the "Your own moment" pattern: word tables and hashes, no change
// to codes or marks). The vocabulary grows release by release without touching old pictures.
const PET_COLOURS = { black: "#2a2b31", white: "#edeae1", grey: "#8a8f98", gray: "#8a8f98", silver: "#aab0b8",
  golden: "#d9a441", yellow: "#dfae3e", ginger: "#c9682c", orange: "#c9682c", red: "#a8432f", brown: "#7a5234",
  chocolate: "#5e3d2b", tan: "#c99a63", cream: "#e6d5b2", tabby: "#a98756", brindle: "#8a6a45", blue: "#6e7b8a", sandy: "#d2b27a", fawn: "#c9a97a", apricot: "#dfa468", green: "#5b8f4e", tortoiseshell: "#8a4f2c" };
// What the words say about the pet. Everything here is read from what the owner typed, so the
// picture answers them; nothing is invented. FIT 1.4 widened this a long way: more treasures,
// more manner words, and an edge character (jagged or soft) that shapes the forms in the toes.
const PET_THINGS = {
  tooth: "chew chewed chewing chews bite bit bites biting teeth tooth gnaw gnawed shredded destroyed",
  ball: "ball balls tennis football",
  bone: "bone bones",
  stick: "stick sticks branch twig log",
  rope: "rope tug string wool yarn ribbon",
  frisbee: "frisbee disc hoop",
  feather: "feather feathers wing",
  fish: "fish fishy salmon tuna",
  mouse: "mouse mice vole",
  bowl: "bowl dinner food biscuits treats supper breakfast kibble",
  toy: "toy toys squeaky teddy",
  blanket: "blanket bed basket cushion sofa couch duvet",
  collar: "collar lead leash harness",
  box: "box cardboard parcel crate",
  window: "window windowsill sill doorway stairs",
  water: "water puddle river lake pond swim swimming splash paddling",
  snow: "snow snowy frost ice icy",
  grass: "grass garden field park lawn meadow",
  sock: "sock socks shoe shoes slipper slippers",
  car: "car van boot",
  cake: "cake icing cupcake bun biscuit",
  sausage: "sausage sausages chicken bacon ham cheese steak roast",
};
const PET_LIVELY = new Set(("zoomies zoom zooming fetch chase chased chasing run running ran jump jumped jumping bounce bouncing bounced "
  + "mad bonkers wild daft silly crazy dug digging dig bark barked barking spin spinning skid skidded charge charged tore raced racing "
  + "pounce pounced leap leapt bounding tearing hurtling").split(" "));
const PET_CALM = new Set(("curl curled curls purr purrs purred purring sleep sleeping asleep slept snooze snoozing nap napping lap "
  + "cuddle cuddled snuggle snuggled dozing dozed doze still quiet quietly snoring snored rest resting basking sunbathing content "
  + "settled tucked dreaming peaceful gentle softly").split(" "));
const PET_JAG = new Set("chew chewed chewing bite bit biting teeth tooth gnaw shredded destroyed dug digging bark barked barking mad bonkers wild crazy storm".split(" "));
const T2THING = {}; for (const [k, ws] of Object.entries(PET_THINGS)) for (const w of ws.split(" ")) if (!(w in T2THING)) T2THING[w] = k;
export function petReading(words) {
  const kept = keptWords(wordsOf(words || "")).filter(Boolean);
  let colour = null, manner = null, jag = false; const things = [];
  for (let i = 0; i < kept.length; i++) {
    const w = kept[i], base = w.replace(/s+$/, "");
    const nxt = i + 1 < kept.length ? kept[i + 1] : "";
    // a colour word right before a treasure describes the treasure ("his red ball"), not the pet
    if (!colour && PET_COLOURS[w] && !(T2THING[nxt] || T2THING[nxt.replace(/s+$/, "")])) colour = PET_COLOURS[w];
    const t = T2THING[w] || T2THING[base]; if (t && !things.includes(t)) things.push(t);
    if (!manner && PET_LIVELY.has(w)) manner = "lively";
    if (!manner && PET_CALM.has(w)) manner = "calm";
    if (PET_JAG.has(w) || PET_JAG.has(base)) jag = true;
  }
  // how the forms are cut: a chewer or a tearaway gets angular shards, a sleeper gets soft rounds
  const edge = jag || manner === "lively" ? "jagged" : manner === "calm" ? "soft" : null;
  // what actually happened. The first one named wins, and it becomes the main shape in the paw.
  let scene = null;
  for (const w of kept) { const sc = S2SCENE[w] || S2SCENE[w.replace(/s+$/, "")]; if (sc && (!scene || scene === "dash")) { scene = sc; if (sc !== "dash") break; } }   // running is how they did it; anything else named is what they did
  let kind = null; for (let i = 0; i < kept.length && !kind; i++) { const k = S2KIND[kept[i]] || S2KIND[kept[i].replace(/s+$/, "")]; if (k && !kept.slice(Math.max(0, i - 3), i).some(p => PREY.has(p)) && !(kept[i] === "chicken" && kept[i - 1] === "roast")) kind = k; }
  return { kind, colour, things: things.slice(0, 4), manner, edge, scene, th: kept.length ? hh("PAW", kept.join(" ")) : 0 };
}
// a treasure as an abstract geometric echo, drawn inside a toe
// ---- FIT 1.5: scenes ----------------------------------------------------------------
// What actually happened, drawn as the main event inside the pad. The more the owner says, the more
// the picture stops being an abstract and starts being THEIR moment: a chewed sheet is a torn pale
// rectangle with the bitten part dark, a dug border is a mound with a dark hole and lumps thrown
// clear, a scratched door is a panel with claw rakes down it. Say little and the picture stays the
// abstract pair of forms, which is the honest answer to a few words.
const PET_SCENES = [
  ["chew", "chew chewed chewing chews shred shredded shredding destroyed wrecked ruined bit bitten tore torn ripped gnawed"],
  ["dig", "dig dug digging hole holes soil mud muddy earth flowerbed border borders"],
  ["scratch", "scratch scratched scratching scrabbling claw clawed claws door doors"],
  ["swim", "swim swimming swam river lake sea splash splashing puddle paddling waves"],
  ["snowday", "snow snowy snowball blizzard sleet"],
  ["window", "window windowsill sill watching"],
  ["dash", "zoomies zoom zooming ran running raced racing chase chased chasing tearing hurtling bolted fetch"],
  ["curl", "curled curl asleep sleeping slept snoozing napping dozing cuddled snuggled purring"],
  ["feed", "dinner bowl breakfast supper biscuits treats kibble stole eat ate eating cake counter sausage sausages chicken snack hungry food"],
  ["stairs", "stairs steps waiting waited wait upstairs landing"],
  ["hide", "hid hide hiding under underneath behind"],
  ["walk", "walk walks walked walking woods park forest path lead hill fields"],
  ["perch", "perch cage sang singing fly flying flew branch tree climbed climbing wall fence roof shelf"],
];
// FIT 1.6: which animal it is. Ears, a beak, a shell: two or three plain shapes on the same disc, always inside the paw.
const KINDS = { cat: "cat cats kitten kitty tom tabby tortoiseshell siamese persian ragdoll bengal moggy purr purring meow miaow",
  dog: "dog dogs puppy pup hound labrador lab retriever spaniel cocker springer terrier westie staffie staffy bulldog pug poodle cockapoo labradoodle cavapoo collie shepherd alsatian husky beagle dachshund boxer rottweiler greyhound whippet lurcher chihuahua dalmatian mastiff setter pointer corgi schnauzer woof bark barked barking",
  rabbit: "rabbit bunny hare", bird: "parrot budgie bird canary cockatiel macaw chicken hen cockerel duck duckling goose owl finch parakeet", fish: "goldfish koi guppy angelfish",
  tortoise: "tortoise turtle terrapin", small: "hamster gerbil mouse rat guinea chinchilla ferret degu", horse: "horse pony mare foal stallion donkey" };
const S2KIND = {}; for (const [k, ws] of Object.entries(KINDS)) for (const w of ws.split(" ")) S2KIND[w] = k;
const PREY = new Set("chased chasing chase caught catching hunting hunted stalking watching ate eating eat stole toy".split(" "));
const NATURAL = { dog: ["#c08a4e", "#8a6a45", "#d2b27a", "#5e4636", "#b9a58a"], cat: ["#8a8f98", "#b9854c", "#5b5148", "#c9a97a", "#a98756"], rabbit: ["#b9a58a", "#9a938c", "#d8cbb5"], bird: ["#5b8f4e", "#4f86a8", "#dfae3e", "#c4532d"], fish: ["#e08a2e", "#dd6a36"], tortoise: ["#8a8a4e", "#7a7a45"], small: ["#c99a63", "#b9854c", "#a8977f"], horse: ["#8a5a34", "#6b4630", "#a9744a"] };
const BREED = [["labrador lab retriever", "#d2ab68"], ["husky", "#8a8f98"], ["dalmatian westie bichon", "#e9e4d8"], ["rottweiler dachshund", "#4a3830"], ["spaniel cocker boxer", "#a8693a"], ["alsatian shepherd", "#a07a48"], ["pug mastiff", "#cfae7e"], ["beagle corgi", "#c48645"], ["collie", "#3d3a3d"], ["siamese ragdoll", "#dccbb0"], ["cockapoo labradoodle cavapoo poodle", "#cf9f68"], ["greyhound whippet lurcher", "#9a958e"]];
// everything that sticks out from the disc, as one mask; drawn just before it
function petEars(C, kind, x, y, R) {
  const m = C.mask(), P = pts => m.polygon(pts.map(([u, v]) => [x + u * R, y + v * R])), E = (u, v, a, b = a) => el(m, x + u * R, y + v * R, a * R, b * R);
  if (kind === "cat") { P([[-0.92, -0.30], [-0.86, -1.42], [-0.12, -0.88]]); P([[0.92, -0.30], [0.86, -1.42], [0.12, -0.88]]); }
  else if (kind === "rabbit") { E(-0.40, -1.42, 0.26, 0.80); E(0.40, -1.42, 0.26, 0.80); }
  else if (kind === "bird") { P([[0.82, -0.36], [1.55, 0.02], [0.82, 0.34]]); P([[-0.80, 0.18], [-1.55, 0.72], [-0.52, 0.78]]); P([[-0.2, -0.92], [-0.1, -1.42], [0.08, -0.95], [0.3, -1.35], [0.34, -0.88]]); }
  else if (kind === "fish") { P([[-0.80, 0], [-1.60, -0.62], [-1.60, 0.62]]); P([[-0.35, -0.85], [0.15, -1.35], [0.45, -0.82]]); }
  else if (kind === "tortoise") { E(1.18, 0.38, 0.34, 0.28); E(-0.60, 0.92, 0.24); E(0.55, 0.92, 0.24); }
  else if (kind === "small") { E(-0.68, -0.78, 0.36); E(0.68, -0.78, 0.36); }
  else if (kind === "horse") { P([[-0.62, -0.66], [-0.52, -1.42], [-0.12, -0.92]]); P([[0.62, -0.66], [0.52, -1.42], [0.12, -0.92]]); E(0, 0.72, 0.58, 0.72); }
  return m;
}
function petFace(C, kind, x, y, R, fill, ink) {   // eyes and a nose, so it looks back at you
  const light = fill[0] * 0.3 + fill[1] * 0.6 + fill[2] * 0.1 < 0.42, e = light ? mix(fill, WHITE, 0.85) : ink, dot = (u, v, r, r2 = r) => C.paint(el(C.mask(), x + u * R, y + v * R, r * R, r2 * R), e, 0.95);
  if (kind === "dog") { const m = el(C.mask(), x - 0.86 * R, y + 0.02 * R, 0.30 * R, 0.72 * R); el(m, x + 0.86 * R, y + 0.02 * R, 0.30 * R, 0.72 * R); C.paint(m, mix(fill, ink, light ? 0.35 : 0.38), 1); C.paint(el(C.mask(), x, y + 0.42 * R, 0.42 * R, 0.34 * R), mix(fill, WHITE, 0.4), 0.85); C.paint(el(C.mask(), x, y + 0.26 * R, 0.17 * R, 0.12 * R), ink, 1); dot(-0.34, -0.16, 0.10); dot(0.34, -0.16, 0.10); }
  else if (kind === "cat") { dot(-0.36, -0.08, 0.10, 0.15); dot(0.36, -0.08, 0.10, 0.15); C.paint(C.mask().polygon([[x - 0.12 * R, y + 0.22 * R], [x + 0.12 * R, y + 0.22 * R], [x, y + 0.36 * R]]), e, 0.95); for (const s of [-1, 1]) for (const v of [0.26, 0.42]) C.paint(C.mask().line([[x + s * 0.30 * R, y + v * R], [x + s * 0.92 * R, y + (v * 1.5 - 0.2) * R]], Math.max(1.5, R * 0.035)), e, 0.7); }
  else if (kind === "bird") { dot(0.34, -0.22, 0.12); C.paint(stroke(C.mask(), x - 0.15 * R, y + 0.15 * R, 0.5 * R, 0.42 * R, 0.3, 2.8, R * 0.08, { caps: true }), mix(fill, ink, 0.4), 0.8); }
  else if (kind === "fish") { dot(0.50, -0.14, 0.11); C.paint(stroke(C.mask(), x + 0.05 * R, y, 0.34 * R, 0.62 * R, -1.3, 1.3, R * 0.06), mix(fill, ink, 0.35), 0.7); }
  else if (kind === "tortoise") { for (const [u, v] of [[0, -0.30], [-0.48, 0.06], [0.48, 0.06], [0, 0.42]]) C.paint(C.mask().polygon([0, 1, 2, 3, 4, 5].map(k => [x + (u + 0.25 * cos(k * PI / 3)) * R, y + (v + 0.25 * sin(k * PI / 3)) * R])), mix(fill, ink, 0.32), 0.85); C.paint(el(C.mask(), x + 1.26 * R, y + 0.32 * R, 0.06 * R), ink, 1); }
  else if (kind === "horse") { dot(-0.42, -0.18, 0.10); dot(0.42, -0.18, 0.10); dot(-0.20, 0.98, 0.08); dot(0.20, 0.98, 0.08); C.paint(C.mask().polygon([[x - 0.16 * R, y - 0.95 * R], [x + 0.16 * R, y - 0.95 * R], [x, y + 0.1 * R]]), mix(fill, ink, 0.5), 0.9); }
  else { dot(-0.34, -0.06, 0.10); dot(0.34, -0.06, 0.10); dot(0, 0.26, 0.10, 0.07); }   // rabbit and the small ones
}
// The pet, wherever it appears. With no animal named it stays the plain disc it always was.
function petShape(c, kind, petFill, petBase, x, y, R, al) {
  const { C, ink, ss, solid } = c; if (!kind) { const m = el(C.mask(), x, y, R); solid(m, petFill, al);
    C.paint(el(C.mask(), x, y, R, null, { outline: 255, width: Math.max(1, int(1.3 * ss)) }), ink, petBase ? 0.55 : 0.35); C.paint(mul(m, half(C, x, y, R, -0.9)), mix(petFill, WHITE, 0.35), 0.45); return m; }
  if (!petBase) petFill = rgb(c.petNat);
  const q = R * 0.94; if (kind !== "dog") solid(petEars(C, kind, x, y, q), kind === "bird" ? mix(petFill, rgb("#d9a441"), 0.45) : kind === "tortoise" ? mix(petFill, WHITE, 0.25) : mix(petFill, ink, 0.12), al);
  const m = el(C.mask(), x, y, q); solid(m, petFill, 1); C.paint(mul(m, half(C, x, y, q, -0.9)), mix(petFill, WHITE, 0.35), 0.28); petFace(C, kind, x, y, q, petFill, ink); return m;
}
const S2SCENE = {}; for (const [k, ws] of PET_SCENES) for (const w of ws.split(" ")) if (!(w in S2SCENE)) S2SCENE[w] = k;
// a torn little piece, thrown clear of whatever was destroyed
function shard(m, x, y, r, rot, n) {
  const pts = []; for (let k = 0; k < n; k++) { const a = rot + k * (2 * PI / n), rad = r * (k % 2 ? 0.52 : 1.0); pts.push([x + rad * cos(a), y + rad * sin(a)]); }
  m.polygon(pts); return m;
}
function drawScene(c, scene, pcx, pcy, pr, petFill, petBase, kind) {
  const { C, ink, ground, gold, er, ss, solid, s } = c, [A, B, D] = twoStrong(c.cols);
  const pale = mix(ground, WHITE, 0.62), earth = mix(rgb("#7a5234"), B, 0.30), dark = mix(ink, B, 0.30);
  const petForm = (x, y, R, al = 0.96) => petShape(c, kind, petFill, petBase, x, y, R, al);
  if (scene === "chew") {
    // the thing they destroyed: a pale cloth, one edge bitten away, the ruined part dark, pieces thrown clear
    const w = pr * 0.80, h = pr * 0.56, rot = er.r(-0.22, 0.22), cx = pcx - pr * 0.10, cy = pcy - pr * 0.06;
    let cloth = rotRect(C.mask(), cx, cy, w, h, rot);
    const bite = C.mask(); const n = 5, bx0 = cx + w * 0.10;
    for (let k = 0; k < n; k++) shard(bite, bx0 + (w * 0.95 * k) / n, cy + h * er.r(-0.5, 0.5), pr * er.r(0.11, 0.19), er.r(0, 3), 7);
    cloth = sub(cloth, bite);
    solid(cloth, pale, 0.95);
    
    for (let k = 0; k < 3; k++) {   // the ruined part, dark where the damage is
      const m = shard(C.mask(), cx + w * er.r(0.10, 0.78), cy + h * er.r(-0.55, 0.55), pr * er.r(0.07, 0.13), er.r(0, 3), 6);
      C.paint(mul(m, cloth), dark, 0.55);
    }
    for (let k = 0; k < 7; k++) {   // pieces, thrown clear
      const a = er.r(0, 6.283), rad = pr * er.r(0.70, 1.12);
      const m = shard(C.mask(), pcx + rad * cos(a), pcy + rad * sin(a) * 0.86, pr * er.r(0.035, 0.075), er.r(0, 3), 5);
      C.paint(m, k % 3 ? pale : mix(pale, dark, 0.30), 0.92);
    }
    petForm(pcx + pr * er.r(0.26, 0.42), pcy + pr * er.r(0.14, 0.30), pr * er.r(0.26, 0.33));
  } else if (scene === "dig") {
    // a mound thrown up, a dark hole in it, lumps everywhere
    const my = pcy + pr * 0.30, mw = pr * 0.92;
    C.paint(sub(el(C.mask(), pcx, my, mw, pr * 0.52), C.mask().rectangle([pcx - mw, my, pcx + mw, my + pr * 2])), earth, 0.92);
    const hx = pcx - pr * er.r(0.04, 0.26), hy = my - pr * er.r(0.04, 0.16);
    C.paint(el(C.mask(), hx, hy, pr * 0.27, pr * 0.19), mix(dark, earth, 0.25), 0.95);
    C.paint(el(C.mask(), hx, hy - pr * 0.03, pr * 0.27, pr * 0.19, { outline: 255, width: Math.max(2, int(2 * ss)) }), mix(earth, WHITE, 0.25), 0.6);
    for (let k = 0; k < 9; k++) {   // lumps of soil in the air
      const a = er.r(-PI * 0.95, -PI * 0.05), rad = pr * er.r(0.44, 1.02);
      C.paint(shard(C.mask(), pcx + rad * cos(a), my + rad * sin(a) * 0.86, pr * er.r(0.045, 0.095), er.r(0, 3), 5), k % 2 ? earth : mix(earth, ink, 0.30), 0.9);
    }
    petForm(pcx + pr * er.r(0.22, 0.40), my - pr * er.r(0.30, 0.50), pr * er.r(0.26, 0.34));
  } else if (scene === "scratch") {
    // the door, and what they did to it
    const dw = pr * 0.52, dh = pr * 0.86, dx = pcx - pr * er.r(0.04, 0.22);
    C.paint(C.mask().rectangle([dx - dw, pcy - dh, dx + dw, pcy + dh]), mix(earth, ground, 0.30), 0.92);
    C.paint(C.mask().rectangle([dx - dw, pcy - dh, dx + dw, pcy + dh], { outline: 255, width: Math.max(2, int(2 * ss)) }), mix(ink, B, 0.4), 0.7);
    C.paint(C.mask().rectangle([dx - dw * 0.62, pcy - dh * 0.62, dx + dw * 0.62, pcy + dh * 0.18], { outline: 255, width: Math.max(1, int(1.4 * ss)) }), mix(ink, B, 0.35), 0.45);
    for (let k = 0; k < 4; k++) {   // claw rakes, dark where the paint has gone
      const y0 = pcy - dh * 0.42 + k * dh * 0.30, xo = er.r(-0.12, 0.12) * dw;
      C.paint(C.mask().line([[dx - dw * 0.78 + xo, y0], [dx + dw * 0.70 + xo, y0 + dh * er.r(0.16, 0.30)]], Math.max(2, int(2.4 * ss))), dark, 0.80);
    }
    petForm(dx + dw * er.r(1.15, 1.45), pcy + pr * er.r(0.10, 0.28), pr * er.r(0.26, 0.33));
  } else if (scene === "swim") {
    const n = 5;
    for (let k = 0; k < n; k++) {
      const y = pcy - pr * 0.46 + k * pr * 0.24;
      C.paint(stroke(C.mask(), pcx, y, pr * (0.86 - 0.05 * k), pr * 0.20, PI * 1.02, PI * 1.98, Math.max(2, pr * 0.055), { caps: true }),
        k % 2 ? mix(rgb("#4f8a8b"), B, 0.25) : mix(rgb("#6e9aa6"), ground, 0.18), 0.86);
    }
    const px = pcx + pr * er.r(-0.22, 0.22), py = pcy - pr * er.r(0.02, 0.18), pR = pr * er.r(0.30, 0.38);
    petForm(px, py, pR);
    C.paint(mul(el(C.mask(), px, py, pR), C.mask().rectangle([pcx - pr, py + pR * 0.25, pcx + pr, pcy + pr])), mix(rgb("#4f8a8b"), ground, 0.35), 0.45);
  } else if (scene === "snowday") {
    C.paint(sub(el(C.mask(), pcx, pcy + pr * 0.52, pr * 0.95, pr * 0.42), C.mask().rectangle([pcx - pr, pcy + pr * 0.52, pcx + pr, pcy + pr * 2])), mix(ground, WHITE, 0.72), 0.95);
    for (let k = 0; k < 8; k++) {
      const fx = pcx + pr * er.r(-0.86, 0.86), fy = pcy + pr * er.r(-0.72, 0.34), fr = pr * er.r(0.05, 0.11), rot = er.r(0, 3);
      for (let j = 0; j < 3; j++) { const a = rot + j * (PI / 3);
        C.paint(C.mask().line([[fx - fr * cos(a), fy - fr * sin(a)], [fx + fr * cos(a), fy + fr * sin(a)]], Math.max(1, int(1.5 * ss))), mix(ground, WHITE, 0.85), 0.95); }
    }
    petForm(pcx + pr * er.r(-0.16, 0.16), pcy + pr * er.r(0.06, 0.22), pr * er.r(0.28, 0.36));
  } else if (scene === "window") {
    const w = pr * 0.70;
    C.paint(C.mask().rectangle([pcx - w, pcy - w, pcx + w, pcy + w]), mix(ground, WHITE, 0.40), 0.92);
    C.paint(C.mask().rectangle([pcx - w, pcy - w, pcx + w, pcy + w], { outline: 255, width: Math.max(3, int(pr * 0.075)) }), mix(ink, B, 0.35), 0.85);
    C.paint(C.mask().line([[pcx, pcy - w], [pcx, pcy + w]], Math.max(2, int(2 * ss))), mix(ink, B, 0.35), 0.7);
    C.paint(C.mask().line([[pcx - w, pcy], [pcx + w, pcy]], Math.max(2, int(2 * ss))), mix(ink, B, 0.35), 0.7);
    petForm(pcx + w * er.r(-0.34, 0.34), pcy + w * er.r(-0.30, 0.34), pr * er.r(0.24, 0.31));
  } else if (scene === "dash") {
    const a0 = er.r(0, 6.283);
    for (let k = 0; k < 7; k++) {   // the trail they left
      const a = a0 + k * 0.52, rad = pr * (0.22 + k * 0.060);
      C.paint(stroke(C.mask(), pcx, pcy, rad, rad * 0.90, a, a + 0.44, Math.max(2, pr * (0.050 + 0.008 * k)), { caps: true }), k % 2 ? gold : mix(A, ink, 0.18), 0.88 - 0.05 * k);
    }
    const ha = a0 + 7 * 0.52, hr = pr * 0.62;
    petForm(pcx + hr * cos(ha) * 0.92, pcy + hr * sin(ha) * 0.82, pr * er.r(0.26, 0.33));
  } else if (scene === "curl") {
    for (let k = 0; k < 4; k++)   // a curl, not a ring: it winds in
      C.paint(stroke(C.mask(), pcx + pr * 0.02 * k, pcy + pr * 0.03 * k, pr * (0.70 - 0.145 * k), pr * (0.60 - 0.125 * k), 0.5 + k * 0.5, 0.5 + k * 0.5 + 4.0, Math.max(2, pr * 0.050), { caps: true, taper: 0.3 }),
        k % 2 ? mix(A, ground, 0.20) : mix(petFill, ground, 0.30), 0.80 - 0.07 * k);
    petForm(pcx + pr * er.r(-0.06, 0.10), pcy + pr * er.r(0.00, 0.14), pr * er.r(0.22, 0.28));
  } else if (scene === "stairs") {
    const n = 5, dir = er.u() < 0.5 ? 1 : -1, sw = pr * 1.44 / n;
    for (let k = 0; k < n; k++) { const x = pcx + dir * (-pr * 0.72 + sw * k), top = pcy + pr * 0.42 - k * pr * 0.21;
      C.paint(C.mask().rectangle([Math.min(x, x + dir * sw), top, Math.max(x, x + dir * sw), pcy + pr * 0.66]), k % 2 ? mix(earth, ground, 0.25) : mix(B, ground, 0.20), 0.93); }
    const k = er.u() < 0.5 ? 2 : 3, R = pr * er.r(0.21, 0.26); petForm(pcx + dir * (-pr * 0.72 + sw * (k + 0.5)), pcy + pr * 0.42 - k * pr * 0.21 - R, R);
  } else if (scene === "hide") {
    const y = pcy - pr * er.r(0.02, 0.14), R = pr * er.r(0.26, 0.32), px = pcx + pr * er.r(-0.34, 0.34);
    petForm(px, y + R * 1.05, R);
    solid(C.mask().rectangle([pcx - pr * 0.74, y - pr * 0.30, pcx + pr * 0.74, y + pr * 0.12]), mix(B, ground, 0.12), 0.95);
    for (let k = 0; k < 4; k++) C.paint(C.mask().rectangle([pcx - pr * 0.62 + k * pr * 0.36, y - pr * 0.30, pcx - pr * 0.50 + k * pr * 0.36, y + pr * 0.12]), gold, 0.75);
    for (const u of [-0.66, 0.66]) solid(C.mask().rectangle([pcx + u * pr - pr * 0.05, y + pr * 0.12, pcx + u * pr + pr * 0.05, pcy + pr * 0.60]), dark, 0.95);
  } else if (scene === "walk") {
    const hz = pcy + pr * 0.10, d = er.u() < 0.5 ? 1 : -1;
    solid(el(C.mask(), pcx - d * pr * 0.36, hz - pr * 0.42, pr * 0.17), gold, 0.95);
    C.paint(mul(el(C.mask(), pcx, pcy, pr * 0.80), C.mask().rectangle([pcx - pr, hz, pcx + pr, pcy + pr])), mix(rgb("#6b7a3a"), ground, 0.30), 0.90);
    solid(mul(C.mask().polygon([[pcx + d * pr * 0.10, hz], [pcx + d * pr * 0.20, hz], [pcx + d * pr * 0.05, pcy + pr], [pcx - d * pr * 0.62, pcy + pr]]), el(C.mask(), pcx, pcy, pr * 0.80)), pale, 0.95);
    for (const [u, q] of [[0.34, 0.20], [0.56, 0.15], [-0.10, 0.13]]) { const x = pcx + d * u * pr; solid(C.mask().rectangle([x - pr * 0.02, hz - pr * 0.20, x + pr * 0.02, hz + pr * 0.06]), dark, 0.9); solid(el(C.mask(), x, hz - pr * (0.18 + q), q * pr), mix(rgb("#4f6f45"), ground, 0.1 + q), 0.94); }
    petForm(pcx - d * pr * er.r(0.08, 0.26), pcy + pr * er.r(0.34, 0.46), pr * er.r(0.19, 0.24));
  } else if (scene === "perch") {
    const y = pcy + pr * er.r(0.16, 0.30), d = er.u() < 0.5 ? 1 : -1, px = pcx - d * pr * er.r(0.05, 0.25), R = pr * er.r(0.24, 0.30);
    solid(rotRect(C.mask(), pcx, y, pr * 0.78, pr * 0.045, -d * 0.10), dark, 0.95);
    for (let k = 0; k < 5; k++) { const m = C.mask(), u = -0.66 + k * 0.33; leaf(m, pcx + u * pr, y - d * u * pr * 0.1, pr * 0.24, pr * 0.07, k % 2 ? -0.9 : 0.9); solid(m, mix(rgb("#5b7f5e"), ground, k % 2 ? 0.1 : 0.35), 0.92); }
    petForm(px, y - R * 1.02, R);
    for (let k = 1; k <= 3; k++) C.paint(stroke(C.mask(), px, y - R * 1.02, R * (1.15 + 0.34 * k), R * (1.15 + 0.34 * k), d > 0 ? -0.55 : PI - 0.35, d > 0 ? 0.35 : PI + 0.55, Math.max(2, pr * 0.03), { caps: true }), gold, 0.9 - 0.18 * k);
  } else {   // feed
    const bw = pr * 0.68, by = pcy + pr * 0.34;
    C.paint(sub(el(C.mask(), pcx, by, bw, pr * 0.42), C.mask().rectangle([pcx - pr, by - pr * 2, pcx + pr, by])), mix(B, ground, 0.20), 0.93);
    C.paint(C.mask().rectangle([pcx - bw * 1.08, by - pr * 0.10, pcx + bw * 1.08, by + pr * 0.02]), mix(A, ink, 0.12), 0.92);
    for (let k = 0; k < 6; k++) C.paint(el(C.mask(), pcx + pr * er.r(-0.44, 0.44), by - pr * er.r(0.14, 0.52), pr * er.r(0.035, 0.065)), k % 2 ? gold : earth, 0.9);
    petForm(pcx - pr * er.r(0.20, 0.42), pcy - pr * er.r(0.14, 0.32), pr * er.r(0.26, 0.34));
  }
}

// A treasure from the words, drawn inside a toe as an abstract geometric echo: never a picture of
// the thing, always shapes that stand for it. FIT 1.4 added the second half of this list.
function drawThing(C, thing, x, y, r, rot, p) {
  const { gold, ink, A, B, ground, ss, solid } = p, main = mix(A, gold, 0.25), dark = mix(B, ink, 0.18);
  const ca = cos(rot), sa = sin(rot), lw = Math.max(1, int(1.3 * ss));
  if (thing === "ball") { const m = el(C.mask(), x, y, r * 0.62); solid(m, main, 0.95); C.paint(el(C.mask(), x - r * 0.2, y - r * 0.22, r * 0.18), mix(ground, WHITE, 0.5), 0.85); }
  else if (thing === "bone") { const d = r * 0.52, m = C.mask();
    el(m, x - d * ca, y - d * sa, r * 0.34); el(m, x + d * ca, y + d * sa, r * 0.34); rotRect(m, x, y, d, r * 0.20, rot); solid(m, mix(ground, WHITE, 0.45), 0.96); }
  else if (thing === "stick") { const m = rotRect(C.mask(), x, y, r * 0.95, r * 0.13, rot + 0.5); solid(m, mix(rgb("#7a5234"), B, 0.25), 0.92); }
  else if (thing === "feather") { const m = C.mask(); leaf(m, x - r * 0.8 * cos(rot + 0.8), y - r * 0.8 * sin(rot + 0.8), r * 1.6, r * 0.30, rot + 0.8); solid(m, dark, 0.90);
    C.paint(C.mask().line([[x - r * 0.8 * cos(rot + 0.8), y - r * 0.8 * sin(rot + 0.8)], [x + r * 0.8 * cos(rot + 0.8), y + r * 0.8 * sin(rot + 0.8)]], Math.max(1, int(1.2 * ss))), ground, 0.8); }
  else if (thing === "fish") { const m = C.mask();
    el(m, x, y, r * 0.58, r * 0.34); m.polygon([[x + r * 0.5 * ca, y + r * 0.5 * sa], [x + r * 0.95 * ca - r * 0.3 * sa, y + r * 0.95 * sa + r * 0.3 * ca], [x + r * 0.95 * ca + r * 0.3 * sa, y + r * 0.95 * sa - r * 0.3 * ca]]);
    solid(m, dark, 0.92); C.paint(el(C.mask(), x - r * 0.25 * ca, y - r * 0.25 * sa, r * 0.07), ground, 0.95); }
  else if (thing === "mouse") { const m = el(C.mask(), x, y, r * 0.52, r * 0.38); solid(m, dark, 0.92);
    C.paint(el(C.mask(), x - r * 0.38, y - r * 0.34, r * 0.14), dark, 0.9); C.paint(el(C.mask(), x + r * 0.1, y - r * 0.34, r * 0.14), dark, 0.9); }
  else if (thing === "blanket") { const m = rotRect(C.mask(), x, y, r * 0.75, r * 0.5, rot * 0.3); solid(m, mix(B, ground, 0.25), 0.9);
    C.paint(C.mask().line([[x - r * 0.6, y], [x + r * 0.6, y]], lw), ground, 0.7); }
  else if (thing === "collar") { C.paint(el(C.mask(), x, y, r * 0.55, null, { outline: 255, width: Math.max(2, int(r * 0.26)) }), main, 0.95);
    C.paint(el(C.mask(), x, y + r * 0.55, r * 0.12), gold, 1.0); }
  else if (thing === "cake") { solid(C.mask().rectangle([x - r * 0.62, y + r * 0.02, x + r * 0.62, y + r * 0.46]), main, 0.95); solid(C.mask().rectangle([x - r * 0.38, y - r * 0.30, x + r * 0.38, y + r * 0.02]), mix(ground, WHITE, 0.5), 0.95);
    C.paint(C.mask().rectangle([x - r * 0.05, y - r * 0.60, x + r * 0.05, y - r * 0.30]), dark, 0.9); C.paint(el(C.mask(), x, y - r * 0.68, r * 0.09, r * 0.13), gold, 1.0); }
  else if (thing === "sausage") { const col = mix(rgb("#a8432f"), A, 0.3); for (let k = -1; k <= 1; k++) { const m = C.mask(), u = x + k * r * 0.56, v = y + (k ? r * 0.10 : -r * 0.08); el(m, u, v, r * 0.30, r * 0.20); solid(m, col, 0.95); } }
  // ---- FIT 1.4 ----
  else if (thing === "tooth") { // a bitten edge: a row of shards
    const m = C.mask(), n = 4, w = r * 1.30, x0 = x - w / 2, yb = y + r * 0.34, yt = y - r * 0.40;
    for (let i = 0; i < n; i++) { const xa = x0 + (w * i) / n, xb = x0 + (w * (i + 1)) / n;
      m.polygon([[xa, yb], [(xa + xb) / 2, yt - (i % 2) * r * 0.12], [xb, yb]]); }
    solid(m, mix(ground, WHITE, 0.55), 0.95);
    C.paint(C.mask().line([[x0, yb], [x0 + w, yb]], lw), mix(ink, B, 0.4), 0.55); }
  else if (thing === "rope") { // a twist: two bars crossing, over and over
    for (let i = -1; i <= 1; i++) { const m = rotRect(C.mask(), x + i * r * 0.34 * ca, y + i * r * 0.34 * sa, r * 0.30, r * 0.11, rot + (i ? i * 0.9 : 0) + 0.4);
      solid(m, i ? mix(B, ground, 0.3) : mix(main, ground, 0.2), 0.92); } }
  else if (thing === "frisbee") { C.paint(el(C.mask(), x, y, r * 0.72, r * 0.30, { outline: 255, width: Math.max(2, int(r * 0.17)) }), main, 0.95);
    C.paint(el(C.mask(), x, y, r * 0.26, r * 0.11), mix(main, ground, 0.45), 0.9); }
  else if (thing === "bowl") { // a half round with a rim
    const m = sub(el(C.mask(), x, y - r * 0.08, r * 0.62, r * 0.52), C.mask().rectangle([x - r, y - r, x + r, y - r * 0.08]));
    solid(m, mix(B, ground, 0.2), 0.93);
    C.paint(C.mask().rectangle([x - r * 0.70, y - r * 0.14, x + r * 0.70, y - r * 0.02]), mix(main, ink, 0.1), 0.92); }
  else if (thing === "toy") { // a squeak: a burst of spokes
    for (let k = 0; k < 7; k++) { const a = rot + k * (2 * PI / 7);
      C.paint(C.mask().line([[x + r * 0.22 * cos(a), y + r * 0.22 * sin(a)], [x + r * 0.78 * cos(a), y + r * 0.78 * sin(a)]], Math.max(1, int(1.6 * ss))), k % 2 ? main : dark, 0.85); }
    C.paint(el(C.mask(), x, y, r * 0.22), mix(gold, A, 0.3), 0.95); }
  else if (thing === "box") { const m = rotRect(C.mask(), x, y, r * 0.58, r * 0.52, rot * 0.2); solid(m, mix(rgb("#c99a63"), ground, 0.25), 0.92);
    C.paint(C.mask().line([[x - r * 0.55, y - r * 0.18], [x + r * 0.55, y - r * 0.18]], lw), mix(ink, B, 0.4), 0.5);
    C.paint(C.mask().line([[x, y - r * 0.18], [x, y + r * 0.48]], lw), mix(ink, B, 0.4), 0.4); }
  else if (thing === "window") { const m = C.mask().rectangle([x - r * 0.56, y - r * 0.56, x + r * 0.56, y + r * 0.56]); solid(m, mix(ground, WHITE, 0.35), 0.9);
    C.paint(C.mask().rectangle([x - r * 0.56, y - r * 0.56, x + r * 0.56, y + r * 0.56], { outline: 255, width: Math.max(2, int(r * 0.11)) }), mix(ink, B, 0.35), 0.8);
    C.paint(C.mask().line([[x, y - r * 0.56], [x, y + r * 0.56]], lw), mix(ink, B, 0.35), 0.7);
    C.paint(C.mask().line([[x - r * 0.56, y], [x + r * 0.56, y]], lw), mix(ink, B, 0.35), 0.7); }
  else if (thing === "water") { for (let k = 0; k < 3; k++)
      C.paint(stroke(C.mask(), x, y - r * 0.30 + k * r * 0.30, r * 0.60, r * 0.22, PI * 1.05, PI * 1.95, Math.max(2, r * 0.10), { caps: true }), k === 1 ? mix(rgb("#4f8a8b"), B, 0.2) : mix(rgb("#6e9aa6"), ground, 0.2), 0.88); }
  else if (thing === "snow") { for (let k = 0; k < 3; k++) { const a = rot + k * (PI / 3);
      C.paint(C.mask().line([[x - r * 0.62 * cos(a), y - r * 0.62 * sin(a)], [x + r * 0.62 * cos(a), y + r * 0.62 * sin(a)]], Math.max(1, int(1.5 * ss))), mix(ground, WHITE, 0.6), 0.95); }
    C.paint(el(C.mask(), x, y, r * 0.13), mix(ground, WHITE, 0.6), 0.95); }
  else if (thing === "grass") { for (let k = -1; k <= 1; k++) { const m = rotRect(C.mask(), x + k * r * 0.30, y + r * 0.10, r * 0.46, r * 0.075, PI / 2 + k * 0.30);
      solid(m, mix(rgb("#6b7a3a"), ground, 0.15 + 0.08 * Math.abs(k)), 0.9); } }
  else if (thing === "sock") { const m = C.mask(); rotRect(m, x - r * 0.10, y - r * 0.14, r * 0.18, r * 0.42, rot * 0.2);
    rotRect(m, x + r * 0.16, y + r * 0.30, r * 0.40, r * 0.17, rot * 0.2); solid(m, mix(B, ground, 0.35), 0.9); }
  else if (thing === "car") { const m = C.mask().rectangle([x - r * 0.66, y - r * 0.18, x + r * 0.66, y + r * 0.22]);
    el(m, x, y - r * 0.20, r * 0.34, r * 0.26); solid(m, mix(main, B, 0.3), 0.92);
    C.paint(el(C.mask(), x - r * 0.38, y + r * 0.26, r * 0.16), mix(ink, ground, 0.2), 0.9);
    C.paint(el(C.mask(), x + r * 0.38, y + r * 0.26, r * 0.16), mix(ink, ground, 0.2), 0.9); }
}
function toeMask(C, tx, ty, rx, ry, rot) {
  const m = C.mask(); const g = m.g; g.save(); g.translate(tx, ty); g.rotate(rot);
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 2 * PI); g.fill(); g.restore(); return m;
}
function companion(c) {
  const { C, ink, ground, gold, er, U, ss, solid, s, cols } = c; const [A, B, D] = twoStrong(cols);
  const pet = petReading(c.words);
  // the pet's own colour, when they named one: it washes the whole paw, not one small form
  const petBase = pet.colour ? rgb(pet.colour) : null, vr = c.vr;
  // an animal with no colour named is still a believable colour for that animal, never a green dog
  if (pet.kind && !petBase) { const own = BREED.find(([ws]) => wordsOf(c.words || "").some(w => ws.split(" ").includes(w.replace(/s$/, "")))); c.petNat = own ? own[1] : vr.pick(NATURAL[pet.kind]); }
  const field = mix([A, B, D, gold][int(vr.u() * 4)], ground, 0.42);   // FIT 1.6: no colour named, so a real field from the picture's own colours, not beige
  const ps = Math.min(C.w, C.h * 320 / 300) * 0.98, k2 = ps / 320;
  const PX = ex => C.w / 2 + (ex - 160) * k2, PY = ey => C.h / 2 + (ey - 150) * k2;
  // how the forms are cut: the words decide when they say something, otherwise this picture's own seed does
  const jag = pet.edge ? pet.edge === "jagged" : er.u() < 0.45;
  // treasures from the words take the toes, the outer ones first
  const toeThing = [null, null, null, null], slots = [3, 0, 2, 1];
  pet.things.forEach((t, i) => { if (i < 4) toeThing[slots[i]] = t; });
  const toeCols = petBase
    ? [mix(B, ground, 0.25), mix(petBase, ground, 0.42), mix(D, ground, 0.20), mix(petBase, ground, 0.30)]
    : [mix(B, ground, 0.25), mix(gold, A, 0.35), mix(D, ground, 0.20), mix(A, ground, 0.20)];
  PAW_TOES.forEach(([ex, ey, rx, ry, deg], i) => {
    const tx = PX(ex), ty = PY(ey), trx = rx * k2 * 0.96, trY = ry * k2 * 0.96, rot = deg * PI / 180;
    C.paint(toeMask(C, tx, ty, trx, trY, rot), toeCols[i], 0.62, "normal", c.tex);
    const rr = Math.min(trx, trY) * er.r(0.30, 0.44), ox = er.r(-0.28, 0.28) * trx, oy = er.r(-0.22, 0.30) * trY;
    if (toeThing[i]) { drawThing(C, toeThing[i], tx + ox * 0.4, ty + oy * 0.4, Math.min(trx, trY) * 0.80, rot, { gold, ink, A, B, ground, ss, solid }); return; }
    const fx = tx + ox, fy = ty + oy, col = [gold, mix(A, ink, 0.15), mix(B, ink, 0.20), mix(gold, D, 0.4)][i];
    if (jag) {   // a shard, points out: the mark of a chewer or a tearaway
      const n = 3 + (i % 3), pts = [], m = C.mask();
      for (let k = 0; k < n * 2; k++) { const a = rot + k * PI / n, rad = rr * (k % 2 ? 0.50 : 1.18); pts.push([fx + rad * cos(a), fy + rad * sin(a)]); }
      m.polygon(pts); C.shadow(m, ink, 0.10, 0.006 * U, 0.002 * U, 0.004 * U); C.paint(m, col, 0.92);
    } else {
      const m2 = el(C.mask(), fx, fy, rr);
      C.shadow(m2, ink, 0.10, 0.006 * U, 0.002 * U, 0.004 * U);
      C.paint(m2, col, 0.92);
      if (i === 1 || i === 3) C.paint(el(C.mask(), fx, fy, rr * 0.45), ground, 0.9);
    }
  });
  // the main pad: a field in the pet's own colour, then the moment and the pet inside it
  const pcx = PX(160), pcy = PY(201), pr = 88 * k2;
  C.paint(el(C.mask(), pcx, pcy, pr * 1.04).blur(pr * 0.25), mix(gold, petBase || A, 0.30), 0.28);
  C.paint(el(C.mask(), pcx, pcy, pr * 0.99),
    petBase ? mix(mix(petBase, ground, 0.42), ground, 0.12) : field,
    petBase ? 0.66 : 0.72, "normal", c.tex);
  const petFill = petBase ? mix(petBase, B, 0.15) : mix(B, gold, 0.20);
  const momentForm = (x, y, R) => { const m = el(C.mask(), x, y, R); solid(m, A, 0.97);
    C.paint(mul(m, half(C, x, y, R, -0.7)), mix(A, WHITE, 0.30), 0.40); return m; };
  const petForm = (x, y, R, al = 0.96) => petShape(c, pet.kind, petFill, petBase, x, y, R, al);
  const meet = (a, b) => { if (!pet.kind) C.paint(mul(a, b), mix(petFill, ink, 0.35), 0.85); };
  // What happened takes the middle of the paw, when the words said what happened. Said little, and the
  // picture stays the two abstract forms: the fair answer to a few words, not a guess at their life.
  const comp = int(er.u() * 4), side = er.u() < 0.5 ? -1 : 1;
  if (pet.scene) {
    drawScene(c, pet.scene, pcx, pcy, pr, petFill, petBase, pet.kind);
  } else if (pet.kind && vr.u() < 0.6) {   // the animal itself, large, with their moment behind it
    momentForm(pcx + side * pr * 0.14, pcy - pr * 0.06, pr * er.r(0.66, 0.74)); petForm(pcx - side * pr * 0.04, pcy + pr * (pet.kind === "rabbit" ? 0.26 : 0.10), pr * (pet.kind === "rabbit" ? 0.34 : pet.kind === "horse" ? 0.36 : 0.44));
  } else if (vr.u() < 0.55) {   // FIT 1.6: four more ways to say "the two of you", so few words still give different paws
    const way = int(vr.u() * 4);
    if (way === 0) {        // under one arch
      for (let k = 0; k < 4; k++) C.paint(C.mask().rectangle([pcx - pr * (0.70 - 0.15 * k), pcy, pcx + pr * (0.70 - 0.15 * k), pcy + pr * 0.52]).pieslice([pcx - pr * (0.70 - 0.15 * k), pcy - pr * (0.70 - 0.15 * k), pcx + pr * (0.70 - 0.15 * k), pcy + pr * (0.70 - 0.15 * k)], 180, 360), [A, mix(ground, WHITE, 0.5), B, mix(gold, ground, 0.15)][k], 0.94);
      petForm(pcx + side * pr * 0.04, pcy + pr * 0.34, pr * er.r(0.17, 0.22));
    } else if (way === 1) { // a patchwork of days, one of them theirs
      const q = pr * 0.34, mine = int(vr.u() * 9);
      for (let k = 0; k < 9; k++) { const x = pcx + ((k % 3) - 1) * q * 1.12, y = pcy + (int(k / 3) - 1) * q * 1.12, col = [A, B, D, gold, mix(ground, WHITE, 0.5)][int(vr.u() * 5)];
        solid(C.mask().rectangle([x - q / 2, y - q / 2, x + q / 2, y + q / 2]), col, 0.93); if (k === mine) petForm(x, y, q * 0.44); else if (vr.u() < 0.5) C.paint(C.mask().pieslice([x - q / 2, y - q / 2, x + q / 2, y + q / 2], 90 * int(vr.u() * 4), 90 * int(vr.u() * 4) + 180), [B, A, gold][k % 3], 0.9); }
    } else if (way === 2) { // a low sun, and them in front of it
      const hz = pcy + pr * 0.18; solid(sub(el(C.mask(), pcx + side * pr * 0.12, hz, pr * 0.50), C.mask().rectangle([pcx - pr, hz, pcx + pr, pcy + pr])), A, 0.96);
      for (let k = 0; k < 3; k++) C.paint(C.mask().rectangle([pcx - pr * (0.74 - 0.12 * k), hz + pr * (0.02 + 0.15 * k), pcx + pr * (0.74 - 0.12 * k), hz + pr * (0.11 + 0.15 * k)]), k % 2 ? gold : B, 0.9);
      petForm(pcx - side * pr * er.r(0.20, 0.36), hz - pr * 0.20, pr * er.r(0.19, 0.25));
    } else {                // a winding way, side by side at the end of it
      for (let k = 0; k < 6; k++) { const t = k / 5, x = pcx + side * pr * 0.34 * sin(t * 5.2), y = pcy + pr * (0.62 - 1.08 * t); solid(el(C.mask(), x, y, pr * (0.15 - 0.016 * k), pr * (0.085 - 0.008 * k)), k % 2 ? B : gold, 0.94); }
      momentForm(pcx - side * pr * 0.42, pcy - pr * 0.20, pr * er.r(0.24, 0.30)); petForm(pcx + side * pr * 0.44, pcy + pr * 0.14, pr * er.r(0.18, 0.23));
    }
  } else if (comp === 0) {            // side by side: the pet beside their moment
    const mR = pr * er.r(0.50, 0.58), mx = pcx - side * pr * er.r(0.10, 0.22), my = pcy - pr * er.r(0.08, 0.18);
    const big = momentForm(mx, my, mR);
    const sR = mR * er.r(0.44, 0.54), cx2 = mx + side * mR * er.r(1.00, 1.18), cy2 = my + mR * er.r(0.25, 0.55);
    meet(big, petForm(cx2, cy2, sR));
  } else if (comp === 1) {     // held: the pet inside the moment
    const mR = pr * er.r(0.58, 0.66), mx = pcx + side * pr * er.r(0.00, 0.08), my = pcy - pr * er.r(0.02, 0.10);
    const big = momentForm(mx, my, mR);
    const sR = mR * er.r(0.34, 0.46), cx2 = mx - side * mR * er.r(0.26, 0.40), cy2 = my + mR * er.r(0.10, 0.30);
    meet(big, petForm(cx2, cy2, sR));
  } else if (comp === 2) {     // circling: the moment still, the pet going round it
    const mR = pr * er.r(0.40, 0.48), big = momentForm(pcx, pcy - pr * 0.04, mR);
    const n = 3, a0 = er.r(0, 6.283);
    for (let k = 0; k < n; k++) { const a = a0 + k * (2 * PI / n) + er.r(-0.22, 0.22), rad = mR * er.r(1.12, 1.42);
      const sR = mR * (0.34 - 0.06 * k) * er.r(0.9, 1.2);
      meet(big, petForm(pcx + rad * cos(a), pcy - pr * 0.04 + rad * sin(a) * 0.92, Math.max(pr * 0.08, sR), 0.94)); }
  } else {                     // the two of them: near equals, overlapping
    const mR = pr * er.r(0.44, 0.50), sR = mR * er.r(0.86, 1.02), gapx = mR * er.r(0.70, 0.92);
    const big = momentForm(pcx - side * gapx * 0.5, pcy - pr * er.r(0.04, 0.12), mR);
    meet(big, petForm(pcx + side * gapx * 0.5, pcy + pr * er.r(0.00, 0.10), sR));
  }
  // mannerisms: zoomies scatter motion around the pad; curled-up moments get cradle arcs beneath the pair
  if (pet.manner === "lively") {
    for (let k = 0; k < 6; k++) {
      const a = -PI * 0.95 + k * 0.34 + pmod(shr(pet.th, k * 5), 24) / 100, rr2 = pr * (1.10 + 0.10 * k + pmod(shr(pet.th, k * 3 + 2), 10) / 100);
      const px = pcx + rr2 * cos(a), py = pcy + rr2 * sin(a) * 0.92, dr = pr * (0.045 - 0.004 * k);
      C.paint(el(C.mask(), px, py, dr), k % 2 ? gold : mix(A, ink, 0.2), 0.85 - 0.06 * k);
    }
  } else if (pet.manner === "calm") {
    for (let k = 0; k < 2; k++)
      C.paint(stroke(C.mask(), pcx, pcy + pr * 0.18, pr * (0.58 + 0.14 * k), pr * (0.46 + 0.11 * k), 0.35, PI - 0.35, Math.max(2, pr * 0.028), { caps: true }), k ? mix(B, ground, 0.3) : gold, 0.55);
  }
  // the bond: an almost-closed gold ring around the pair, held inside the pad. How wide the gap sits is the moment's own
  const a0 = er.r(0, 6.283), gapA = 0.40 + 0.45 * (1 - s.resolution);
  C.paint(stroke(C.mask(), pcx, pcy, pr * 0.82, pr * 0.82, a0 + gapA, a0 + 2 * PI - 0.05, Math.max(2, pr * 0.045), { caps: true, taper: 0.25 }), gold, 0.92);
  const gx = pcx + pr * 0.82 * cos(a0 + gapA / 2), gy = pcy + pr * 0.82 * sin(a0 + gapA / 2);
  C.paint(el(C.mask(), gx, gy, pr * 0.045), gold, 1.0);
  C.paint(el(C.mask(), gx, gy, pr * 0.045, null, { outline: 255, width: Math.max(1, int(1.2 * ss)) }), ink, 0.55);
  if (er.u() < 0.38) {   // some moments carry a second, quieter ring
    const b0 = a0 + er.r(0.4, 2.2);
    C.paint(stroke(C.mask(), pcx, pcy, pr * 0.92, pr * 0.92, b0, b0 + er.r(1.6, 3.4), Math.max(1, pr * 0.018), { caps: true, taper: 0.4 }), mix(gold, ground, 0.35), 0.7);
  }
}

export const MOTIFS = { new_baby: nest, new_job: ascent2, moving_home: threshold, graduation: rise, milestone: closingArcV12, custom: momentForm,
  reconciliation: convergence, holiday: openHorizon, anniversary: ringsOfYearsV12, wedding: linkedRings, loss: emptyPlace, pet: companion };
export const COUNTED = new Set(["anniversary", "milestone"]);

// ---------------- FIT 1.2 accents from the words (motifs_v12.py) ----------------
const HANDLED = { custom_room: ["rain"], custom_sea: ["sea", "sun"] };
function spot(cv, fx, fy, R, W, H, { top = false, low = false, keep = 1.7 } = {}) {
  for (let i = 0; i < 60; i++) {
    const x = cv.r(0.10, 0.90) * W, y = top ? cv.r(0.10, 0.40) * H : low ? cv.r(0.62, 0.86) * H : cv.r(0.12, 0.85) * H;
    if (Math.hypot(x - fx, y - fy) > keep * R && !(x > 0.78 * W && y > 0.78 * H)) return [x, y];
  }
  return [fx > W / 2 ? 0.15 * W : 0.85 * W, top ? 0.22 * H : 0.75 * H];
}
const GREEN = [0x5b / 255, 0x7f / 255, 0x5e / 255];
const SEA_BLUE = [0x2f / 255, 0x6b / 255, 0x9a / 255];
function leaf(m, x, y, l, w, ang) {
  const pts = []; const lin = (a, b, n) => [...Array(n)].map((_, i) => a + (b - a) * i / (n - 1));
  for (const t of lin(0, 1, 24)) pts.push([t * l, w * sin(PI * t)]); for (const t of lin(1, 0, 24)) pts.push([t * l, -w * sin(PI * t)]);
  const ca = cos(ang), sa = sin(ang); m.polygon(pts.map(([px, py]) => [x + px * ca - py * sa, y + px * sa + py * ca]));
}
function star(m, x, y, r) { const pts = []; for (let k = 0; k < 8; k++) { const a = k * PI / 4 - PI / 2, rr = k % 2 === 0 ? r : r * 0.28; pts.push([x + rr * cos(a), y + rr * sin(a)]); } m.polygon(pts); }
export function drawAccents(C, feat, layout, cv, fx, fy, R, W, H, U, ss, cols, ink, ground, gold, dk, tex) {
  const skip = HANDLED[layout] || [];
  const solid = (mk, col, a = 0.95) => { C.shadow(mk, ink, 0.12, 0.012 * U, 0.005 * U, 0.007 * U); C.paint(mk, col, a, "normal", tex); };
  for (const a of feat.accents) {
    if (skip.includes(a)) continue;
    if (a === "rain") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { top: true }); const m = C.mask(), ang = 1.22 + cv.r(-0.08, 0.08), L = R * 0.55;
      for (let k = 0; k < 34; k++) { const px = x + cv.r(-1.1, 1.1) * R, py = y + cv.r(-0.7, 0.7) * R, l = L * cv.r(0.5, 1.0); m.line([[px, py], [px + l * cos(ang), py + l * sin(ang)]], Math.max(1, int(1.0 * ss))); }
      C.paint(m, ink, 0.30 * (1 - 0.3 * dk));
    } else if (a === "snow") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { top: true }); const m = C.mask();
      for (let k = 0; k < 46; k++) { const r = U * cv.r(0.0025, 0.007); el(m, x + cv.r(-1.4, 1.4) * R, y + cv.r(-0.8, 0.8) * R, r); }
      C.shadow(m, ink, 0.10, 0.004 * U, 0.002 * U, 0.003 * U); C.paint(m, mix(WHITE, ground, 0.15), 0.95);
    } else if (a === "sea") {
      const ph = cv.r(0, 6.283), y0 = H * cv.r(0.84, 0.90);
      for (let k = 0; k < 3; k++) {
        const pts = []; for (let i = 0; i < 300; i++) { const t = i / 299; pts.push([t * W, y0 + k * U * 0.022 + U * 0.008 * sin(ph + k * 0.9 + t * 2 * PI * (5 + k))]); }
        // a touch of sea blue whatever the palette, so water in the words always shows (FIT 1.2.1)
        const blue = mix(SEA_BLUE, cols[1], 0.15);
        if (k === 0) C.paint(C.mask().polygon([...pts, [W, y0 + U * 0.075], [0, y0 + U * 0.075]]).blur(U * 0.004), SEA_BLUE, 0.22 * (1 - 0.3 * dk));
        C.paint(C.mask().line(pts, Math.max(1, int((3.0 - 0.6 * k) * ss)), "curve"), k < 2 ? blue : ink, (k === 0 ? 0.85 : k === 1 ? 0.55 : 0.30) * (1 - 0.3 * dk));
      }
    } else if (a === "garden") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { low: true, keep: 2.0 });
      const green = mix(GREEN, cols[2], 0.25), h = R * cv.r(0.9, 1.3), lean = cv.r(-0.25, 0.25); const stem = [];
      for (let i = 0; i < 40; i++) { const t = i / 39; stem.push([x + lean * h * t * t, y - h * t]); }
      line(C, stem, ink, Math.max(1.2, 1.3 * ss), 0.6);
      const n = 5 + int(cv.u() * 3);
      for (let k = 0; k < n; k++) {
        const t = 0.25 + 0.7 * k / n, [px, py] = stem[int(t * 39)], sd = k % 2 ? 1 : -1, m = C.mask();
        leaf(m, px, py, R * 0.30 * (1.1 - 0.5 * t), R * 0.07, -PI / 2 + sd * cv.r(0.6, 1.0)); solid(m, k === n - 1 ? mix(green, gold, 0.25) : green, 0.9);
      }
    } else if (a === "stars") {
      const n = 7 + int(cv.u() * 5);
      for (let k = 0; k < n; k++) { const [x, y] = spot(cv, fx, fy, R, W, H, { top: true, keep: 1.5 }); const m = C.mask(); star(m, x, y, U * cv.r(0.007, 0.018)); C.paint(m, k % 3 ? gold : ink, 0.9); }
    } else if (a === "music") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { keep: 2.2 }); const L = R * cv.r(1.6, 2.2), gap = U * 0.011, ang = cv.r(-0.12, 0.12), x0 = x - L / 2;
      for (let k = 0; k < 5; k++) { const yy = y + (k - 2) * gap; line(C, [[x0, yy], [x0 + L * cos(ang), yy + L * sin(ang)]], ink, Math.max(1, 1.0 * ss), 0.45); }
      const n = 4 + int(cv.u() * 3);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.7) / 7.0, px = x0 + L * t * cos(ang), py = y + L * t * sin(ang) + (int(cv.u() * 9) - 4) * gap / 2;
        C.paint(el(C.mask(), px, py, gap * 0.75, gap * 0.58), k % 2 ? gold : ink, 0.92);
        line(C, [[px + gap * 0.7, py], [px + gap * 0.7, py - gap * 3.2]], ink, Math.max(1, 1.1 * ss), 0.7);
      }
    } else if (a === "sun") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { top: true, keep: 2.0 }); const r = R * 0.22;
      for (let k = 0; k < 16; k++) { const a2 = 2 * PI * k / 16, f = k % 2 ? 1.75 : 1.6; line(C, [[x + r * 1.35 * cos(a2), y + r * 1.35 * sin(a2)], [x + r * f * cos(a2), y + r * f * sin(a2)]], gold, Math.max(1, 1.4 * ss), 0.9); }
      C.paint(el(C.mask(), x, y, r), gold, 0.95);
    } else if (a === "birds") {
      const [x, y] = spot(cv, fx, fy, R, W, H, { top: true }); const n = 3 + int(cv.u() * 3);
      for (let k = 0; k < n; k++) { const bx = x + cv.r(-1.0, 1.0) * R, by = y + cv.r(-0.5, 0.5) * R, s_ = U * cv.r(0.012, 0.022);
        line(C, [[bx - s_, by - s_ * 0.35], [bx - s_ * 0.45, by - s_ * 0.5], [bx, by], [bx + s_ * 0.45, by - s_ * 0.5], [bx + s_, by - s_ * 0.35]], ink, Math.max(1.2, 1.4 * ss), 0.8); }
    }
  }
}
export function countPoints(C, n, W, H, U, gold, ink) {
  const y = H - 0.04 * U - 0.06 * U, x0 = 0.035 * W + 0.004 * U;
  for (let k = 0; k < n; k++) { const x = x0 + k * 0.016 * U; C.paint(el(C.mask(), x, y, 0.0045 * U), gold, 1.0); C.paint(el(C.mask(), x, y, 0.0045 * U, null, { outline: 255, width: 1 }), ink, 0.5); }
}
