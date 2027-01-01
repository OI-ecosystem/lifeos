// Making a picture without freezing the page (1 Jan 2027). An iPad used to lock for 20 to 30 seconds while the full-size
// copy was drawn on the page itself. Now a worker draws it. Browsers too old for that still draw on the page, as before.
import { renderFromSeed } from "./render.js";
const canWork = () => { try { return typeof Worker === "function" && typeof OffscreenCanvas === "function" && !!new OffscreenCanvas(1, 1).getContext("2d") && !!OffscreenCanvas.prototype.convertToBlob; } catch (e) { return false; } };
const toBlob = cv => cv.convertToBlob ? cv.convertToBlob({ type: "image/jpeg", quality: 0.93 }) : new Promise(r => cv.toBlob(r, "image/jpeg", 0.93));
async function onPage(args, jpeg) { const r = await renderFromSeed(args); return { ...r, blob: jpeg ? await toBlob(r.canvas) : null }; }

/** Returns { done, cancel }. done gives { canvas, hidden, focal, code } or, with jpeg, { blob }. After cancel it gives null. */
export function draw(args, { jpeg = false } = {}) {
  if (!canWork()) return { done: onPage(args, jpeg), cancel() {} };
  let w, stop;
  const done = new Promise((res, rej) => {
    const back = () => { w && w.terminate(); w = null; onPage(args, jpeg).then(res, rej); };   // the worker could not do it: draw here instead
    stop = () => { if (w) { w.terminate(); w = null; res(null); } };
    try { w = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); } catch (e) { return back(); }
    w.onerror = e => { e.preventDefault && e.preventDefault(); if (w) back(); };
    w.onmessage = ({ data }) => { if (!w) return; if (data.error || (jpeg && !(data.blob && data.blob.size))) return back(); w.terminate(); w = null; res(jpeg ? { ...data.info, blob: data.blob } : { ...data.info, canvas: data.bitmap }); };
    w.postMessage({ args, jpeg });
  });
  return { done, cancel: () => stop && stop() };
}

// ---------------- what they see while it is being made ----------------
// Jigsaw pieces change places inside a square frame until the real picture is ready; then each piece turns into its part of
// that picture and slides home. A remembrance has no puzzle: soft circles breathe, and the picture fades in.
export function waiting(box, line, { aspect = 16 / 9, gentle = false } = {}) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, NX = aspect > 1.2 ? 4 : 3, NY = 3, N = NX * NY;
  const COL = ["#c4532d", "#e2a73b", "#2f5d8a", "#8fb3c4", "#5b7f5e", "#e8cfa5", "#8f2f3a", "#d9b45a", "#4f8a8b", "#cf7462", "#3f6e9e", "#efd9c3"];
  box.innerHTML = ""; const c = document.createElement("canvas"), t = document.createElement("p"); t.textContent = line; c.setAttribute("aria-hidden", "true"); box.append(c, t);
  const cw = Math.min(box.clientWidth || 640, aspect > 1.2 ? 720 : 460), dpr = Math.min(2, devicePixelRatio || 1); c.style.width = cw + "px"; c.width = Math.round(cw * dpr); c.height = Math.round(cw / aspect * dpr);
  const g = c.getContext("2d"), W = c.width, H = c.height, PW = W / NX, PH = H / NY, k = Math.min(PW, PH) * 0.19;
  const at = s => [(s % NX) * PW, Math.floor(s / NX) * PH], knob = (i, j) => ((i * 7 + j * 13) % 2 ? 1 : -1);
  const pieces = [...Array(N)].map((_, i) => ({ i, slot: i, x: at(i)[0], y: at(i)[1], from: at(i), to: at(i), t0: -1 }));
  const edge = (p, x0, y0, x1, y1, d) => { if (!d) return p.lineTo(x1, y1); const ux = x1 - x0, uy = y1 - y0, L = Math.hypot(ux, uy), ex = ux / L, ey = uy / L, nx = ey * d * k, ny = -ex * d * k, P = (f, o) => [x0 + ex * L * f + nx * o, y0 + ey * L * f + ny * o], q = k / L;
    p.lineTo(...P(0.5 - q * 0.55, 0)); p.bezierCurveTo(...P(0.5 - q * 1.5, 1.25), ...P(0.5 + q * 1.5, 1.25), ...P(0.5 + q * 0.55, 0)); p.lineTo(x1, y1); };
  const shape = i => { const p = new Path2D(), x = i % NX, y = Math.floor(i / NX); p.moveTo(0, 0);
    edge(p, 0, 0, PW, 0, y ? -knob(x, y - 1) : 0); edge(p, PW, 0, PW, PH, x < NX - 1 ? knob(x + 9, y) : 0); edge(p, PW, PH, 0, PH, y < NY - 1 ? knob(x, y) : 0); edge(p, 0, PH, 0, 0, x ? -knob(x + 8, y) : 0); p.closePath(); return p; };
  const shapes = pieces.map(p => shape(p.i)), ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let stop = false, next = 0, n = 0, pic = null, picAt = 0, over = null, raf = 0;
  const face = (p, now) => {   // a plain shape until the picture is ready, then its own part of the picture
    g.fillStyle = COL[p.i % 12]; g.fillRect(-k * 2, -k * 2, PW + k * 4, PH + k * 4); g.fillStyle = COL[(p.i * 5 + 3) % 12]; g.beginPath();
    const r = Math.min(PW, PH) * 0.3; if (p.i % 3 === 0) g.arc(PW / 2, PH / 2, r, 0, 7); else if (p.i % 3 === 1) g.arc(PW / 2, PH / 2, r, Math.PI, 0); else { g.moveTo(PW / 2, PH / 2 - r); g.lineTo(PW / 2 + r, PH / 2 + r * 0.8); g.lineTo(PW / 2 - r, PH / 2 + r * 0.8); } g.fill();
    if (pic) { const [hx, hy] = at(p.i); g.globalAlpha = Math.min(1, (now - picAt) / 350); g.drawImage(pic, -hx, -hy, W, H); g.globalAlpha = 1; }
  };
  const move = (p, slot, now, d) => { p.from = [p.x, p.y]; p.slot = slot; p.to = at(slot); p.t0 = now; p.d = d; p.z = ++n; };
  function frame(now) {
    if (stop) return; raf = requestAnimationFrame(frame); g.clearRect(0, 0, W, H); g.fillStyle = "#efe9dd"; g.fillRect(0, 0, W, H);
    if (gentle || still) {
      for (let i = 0; i < 5; i++) { const b = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 1400 + i * 1.3); g.globalAlpha = 0.16 + 0.22 * b; g.fillStyle = ["#d9a441", "#8fb3c4", "#cf7462", "#8a79b0", "#e8cfa5"][i]; g.beginPath(); g.arc(W * (0.2 + 0.15 * i), H * (0.5 + 0.10 * Math.sin(i * 2)), H * (0.16 + 0.05 * b), 0, 7); g.fill(); }
      g.globalAlpha = 1; if (pic) { const a = Math.min(1, (now - picAt) / (still ? 1 : 900)); g.globalAlpha = a; g.drawImage(pic, 0, 0, W, H); g.globalAlpha = 1; if (a >= 1) over(); } return;
    }
    if (!pic && now > next) { const a = Math.floor(Math.random() * N); let b = (a + 1 + Math.floor(Math.random() * (N - 1))) % N; const A = pieces[a], B = pieces[b], sa = A.slot; move(A, B.slot, now, 620); move(B, sa, now, 620); next = now + 330; }
    let moving = false;
    for (const p of pieces) if (p.t0 >= 0) { const u = Math.min(1, (now - p.t0) / p.d), e = ease(u); p.x = p.from[0] + (p.to[0] - p.from[0]) * e; p.y = p.from[1] + (p.to[1] - p.from[1]) * e; if (u >= 1) p.t0 = -1; else moving = true; }
    for (const p of [...pieces].sort((a, b) => (a.t0 >= 0 ? a.z || 1 : 0) - (b.t0 >= 0 ? b.z || 1 : 0))) { g.save(); g.translate(p.x, p.y); if (p.t0 >= 0) { g.shadowColor = "rgba(20,33,61,.35)"; g.shadowBlur = k * 0.7; g.fillStyle = "#fff"; g.fill(shapes[p.i]); g.shadowColor = "transparent"; }
      g.clip(shapes[p.i]); face(p, now); g.restore(); g.save(); g.translate(p.x, p.y); g.strokeStyle = "rgba(20,33,61,.55)"; g.lineWidth = 1.3 * dpr; g.stroke(shapes[p.i]); g.restore(); }
    if (pic && !moving && now - picAt > 400) over();
  }
  raf = requestAnimationFrame(frame);
  return {
    finish: image => new Promise(res => { let fin = false; over = () => { if (fin) return; fin = true; stop = true; cancelAnimationFrame(raf); res(); }; setTimeout(() => over(), 3000);   // never hold the picture back
      pic = image; picAt = performance.now(); if (!gentle && !still) pieces.forEach((p, i) => move(p, p.i, picAt + 250 + i * 45, 720)); }),
    stop() { stop = true; cancelAnimationFrame(raf); box.innerHTML = ""; },
  };
}
