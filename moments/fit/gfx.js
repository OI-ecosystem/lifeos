// A small PIL-like drawing layer on the browser canvas, so the FIT renderer can be ported call for call.
// All drawing uses "virtual" coordinates: the same pixel units as the Python reference (size x ss).
// k = output pixels per virtual unit. Masks are white shapes on transparent canvases.

export const mix = (a, b, t) => [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, a[2] * (1 - t) + b[2] * t];
export const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
export const WHITE = [1, 1, 1];
export const BLACK = [0, 0, 0];
const css = c => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(",")})`;
export const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1e-8 + 1e-5 * Math.abs(b[i]));

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas"); c.width = w; c.height = h; return c;
}
let FILTER_OK = null;
function filterSupported() {
  if (FILTER_OK !== null) return FILTER_OK;
  try { const c = makeCanvas(4, 4).getContext("2d"); c.filter = "blur(1px)"; FILTER_OK = c.filter === "blur(1px)"; } catch (e) { FILTER_OK = false; }
  return FILTER_OK;
}
// Gaussian blur of a whole canvas by sigma output pixels. Uses ctx.filter where the browser has it,
// otherwise three box blurs on the alpha and colour channels (same result to the eye).
export function blurInto(dst, src, sigma) {
  const ctx = dst.getContext("2d");
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "copy";
  if (sigma < 0.3) { ctx.drawImage(src, 0, 0); ctx.restore(); return; }
  if (filterSupported()) { ctx.filter = `blur(${sigma}px)`; ctx.drawImage(src, 0, 0); ctx.filter = "none"; ctx.restore(); return; }
  ctx.drawImage(src, 0, 0); ctx.restore();
  const w = dst.width, h = dst.height, img = ctx.getImageData(0, 0, w, h), d = img.data;
  const r = Math.max(1, Math.round(Math.sqrt(12 * sigma * sigma / 3 + 1) / 2 - 0.5));
  const tmp = new Float32Array(w * h);
  for (let ch = 0; ch < 4; ch++) {
    const a = new Float32Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + ch];
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; const row = y * w; for (let x = -r; x <= r; x++) s += a[row + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) { tmp[row + x] = s / (2 * r + 1); s += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    }
    for (let i = 0; i < w * h; i++) d[i * 4 + ch] = a[i];
  }
  ctx.putImageData(img, 0, 0);
}

export class Mask {
  constructor(C) {
    this.C = C; this.cv = makeCanvas(C.pw, C.ph); this.g = this.cv.getContext("2d");
    this.g.setTransform(C.k, 0, 0, C.k, 0, 0); this.g.fillStyle = "#fff"; this.g.strokeStyle = "#fff";
    this.g.lineCap = "butt"; this.g.lineJoin = "miter";
  }
  _mode(fill) { this.g.globalCompositeOperation = fill === 0 ? "destination-out" : "source-over"; }
  ellipse([x0, y0, x1, y1], o = {}) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
    if (o.outline !== undefined) {
      const w = o.width || 1; this.g.lineWidth = w; this._mode(o.outline); this.g.beginPath();
      this.g.ellipse(cx, cy, Math.max(0.01, rx - w / 2), Math.max(0.01, ry - w / 2), 0, 0, 2 * Math.PI); this.g.stroke();
    } else { this._mode(o.fill ?? 255); this.g.beginPath(); this.g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, 2 * Math.PI); this.g.fill(); }
    this.g.globalCompositeOperation = "source-over"; return this;
  }
  rectangle([x0, y0, x1, y1], o = {}) {
    const a = Math.min(x0, x1), b = Math.min(y0, y1), w = Math.abs(x1 - x0) + 1, h = Math.abs(y1 - y0) + 1;
    if (o.outline !== undefined) { const lw = o.width || 1; this.g.lineWidth = lw; this._mode(o.outline); this.g.strokeRect(a + lw / 2, b + lw / 2, w - lw, h - lw); }
    else { this._mode(o.fill ?? 255); this.g.fillRect(a, b, w, h); }
    this.g.globalCompositeOperation = "source-over"; return this;
  }
  polygon(pts, o = {}) {
    if (pts.length < 2) return this;
    this.g.beginPath(); this.g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) this.g.lineTo(p[0], p[1]); this.g.closePath();
    if (o.outline !== undefined) { this.g.lineWidth = o.width || 1; this._mode(o.outline); this.g.lineJoin = "miter"; this.g.stroke(); }
    else { this._mode(o.fill ?? 255); this.g.fill(); }
    this.g.globalCompositeOperation = "source-over"; return this;
  }
  line(pts, width = 1, joint = null) {
    if (pts.length && typeof pts[0] === "number") { const q = []; for (let i = 0; i < pts.length; i += 2) q.push([pts[i], pts[i + 1]]); pts = q; }
    if (pts.length < 2) return this;
    this.g.lineWidth = Math.max(1, width); this.g.lineJoin = joint === "curve" ? "round" : "miter"; this.g.lineCap = "butt";
    this.g.beginPath(); this.g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) this.g.lineTo(p[0], p[1]); this.g.stroke();
    this.g.lineJoin = "miter"; return this;
  }
  arc([x0, y0, x1, y1], start, end, width = 1) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2 - width / 2, ry = Math.abs(y1 - y0) / 2 - width / 2;
    this.g.lineWidth = width; this.g.beginPath(); this.g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), 0, start * Math.PI / 180, end * Math.PI / 180); this.g.stroke(); return this;
  }
  pieslice([x0, y0, x1, y1], start, end, o = {}) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
    this._mode(o.fill ?? 255); this.g.beginPath(); this.g.moveTo(cx, cy);
    this.g.ellipse(cx, cy, rx, ry, 0, start * Math.PI / 180, end * Math.PI / 180); this.g.closePath(); this.g.fill();
    this.g.globalCompositeOperation = "source-over"; return this;
  }
  blur(r) { const m = new Mask(this.C); blurInto(m.cv, this.cv, r * this.C.k); m.soft = true; return m; }
  shifted(dx, dy) {   // like np.roll by whole virtual pixels (without the wrap-around)
    const m = new Mask(this.C); const g = m.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.cv, Math.round(dx * this.C.k), Math.round(dy * this.C.k)); g.restore(); m.soft = this.soft; return m;
  }
  inverted() { const m = new Mask(this.C); const g = m.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillRect(0, 0, this.C.pw, this.C.ph); g.globalCompositeOperation = "destination-out"; g.drawImage(this.cv, 0, 0); g.restore(); return m; }
}
function combine(a, b, op) {
  const m = new Mask(a.C); const g = m.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(a.cv, 0, 0); g.globalCompositeOperation = op; g.drawImage(b.cv, 0, 0); g.restore(); m.soft = a.soft || b.soft; return m;
}
export const mul = (a, b) => combine(a, b, "destination-in");
export const sub = (a, b) => combine(a, b, "destination-out");
export const union = (...ms) => ms.slice(1).reduce((acc, m) => combine(acc, m, "source-over"), ms[0]);

export class Canvas {
  // W, H: virtual size of the picture window; k: output pixels per virtual unit
  constructor(W, H, ground, k) {
    this.w = W; this.h = H; this.k = k; this.pw = Math.max(1, Math.round(W * k)); this.ph = Math.max(1, Math.round(H * k));
    this.cv = makeCanvas(this.pw, this.ph); this.g = this.cv.getContext("2d", { willReadFrequently: true });
    this.g.fillStyle = css(ground); this.g.fillRect(0, 0, this.pw, this.ph);
    this.tmp = makeCanvas(this.pw, this.ph); this.tg = this.tmp.getContext("2d");
    this.sink = null; this.lx = 1; this.ly = 1; this.outline = false; this.contour = null;
  }
  mask() { return new Mask(this); }
  paint(mk, col, alpha = 1, mode = "normal", tex = null) {
    if (alpha <= 0) return;
    const t = this.tg; t.save(); t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "copy"; t.drawImage(mk.cv, 0, 0);
    t.globalCompositeOperation = "source-in"; t.fillStyle = css(col); t.fillRect(0, 0, this.pw, this.ph);
    if (tex) { t.globalCompositeOperation = "destination-in"; t.drawImage(tex, 0, 0); }
    t.restore();
    const g = this.g; g.save(); g.globalAlpha = Math.min(1, alpha); g.globalCompositeOperation = mode === "multiply" ? "multiply" : "source-over";
    g.drawImage(this.tmp, 0, 0); g.restore();
    if (this.outline && this.contour && mode === "normal" && alpha >= 0.6) this.contour(mk, col, alpha);
  }
  shadow(mk, ink, strength, blur, dx, dy) {
    if (this.sink) { ink = this.sink; strength = Math.min(1, strength * 2.2); }
    const sm = mk.blur(blur).shifted(Math.trunc(dx * this.lx), Math.trunc(dy * this.ly));
    this.paint(sm, mix(WHITE, ink, 0.85), strength, "multiply");
  }
  pixel(x, y) { const d = this.g.getImageData(Math.min(this.pw - 1, Math.floor(x * this.k)), Math.min(this.ph - 1, Math.floor(y * this.k)), 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255]; }
  mirror() { const t = this.tg; t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "copy"; t.drawImage(this.cv, 0, 0); t.restore();
    const g = this.g; g.save(); g.setTransform(-1, 0, 0, 1, this.pw, 0); g.globalCompositeOperation = "copy"; g.drawImage(this.tmp, 0, 0); g.restore(); }
}

// Fill a mask with a vertical gradient from col_top at y0 to col_bot at y1 (as gradient_fill in Python).
export function gradientFill(C, mk, top, bot, y0, y1, alpha = 1) {
  const t = C.tg; t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "copy"; t.drawImage(mk.cv, 0, 0);
  t.globalCompositeOperation = "source-in"; const gr = t.createLinearGradient(0, y0 * C.k, 0, Math.max(y0 + 1e-3, y1) * C.k);
  gr.addColorStop(0, css(top)); gr.addColorStop(1, css(bot)); t.fillStyle = gr; t.fillRect(0, 0, C.pw, C.ph); t.restore();
  const g = C.g; g.save(); g.globalAlpha = Math.min(1, alpha); g.drawImage(C.tmp, 0, 0); g.restore();
}

// ---------------- synchronous SHA-256 (for the per-word hashes inside the motifs) ----------------
const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
export function sha256HexSync(str) {
  const msg = new TextEncoder().encode(str), l = msg.length, nb = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(nb);
  b.set(msg); b[l] = 0x80; const bits = l * 8; const dv = new DataView(b.buffer);
  dv.setUint32(nb - 4, bits >>> 0); dv.setUint32(nb - 8, Math.floor(bits / 2 ** 32));
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64); const ror = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < nb; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return [...H].map(x => x.toString(16).padStart(8, "0")).join("");
}
// _h(*parts) in Python: first 12 hex characters of SHA-256 of the parts, as a number (48 bits, exact in JS)
export const hh = (...parts) => parseInt(sha256HexSync(parts.join("\x1f")).slice(0, 12), 16);
// Python's th >> n and (th >> n) % m for 48-bit numbers
export const shr = (x, n) => Math.floor(x / 2 ** n);
export const pmod = (a, m) => ((a % m) + m) % m;
export { makeCanvas, css };
