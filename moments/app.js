// Life in Shapes page: everything happens in this browser. Name, date of birth, account key and words never leave it.
import { computeFit, DIMS, markDecode, MARK_N } from "./fit/core.js";
import { renderFromSeed } from "./fit/render.js";
import { suggestScores } from "./fit/scores.js";

const $ = s => document.querySelector(s);
// The order bridge (Cloudflare Worker). It receives only the finished picture and its print reference.
const ORDER_API = "https://lis-orders.polished-wind-11f7.workers.dev";   // Life in Shapes worker, in the hello@alpha333.org Cloudflare account (TA_ndinsky stays in psiisp)
const LIVE = /(^|\.)alpha333\.org$/.test(location.hostname);
const FULL_SCALE = 3;   // 4800 x 2700: fits every phone's canvas limit; about 290 dpi at A3
let last = null;        // the inputs of the picture on screen, kept in this page only
const form = $("#moment-form"), words = $("#words"), sliders = $("#sliders");
const LABELS = { intensity: "Intensity", warmth: "Warmth", tension: "Tension", resolution: "Resolution", energy: "Energy", span: "Span" };
let touched = false;

// The account key: part of the fingerprint, so a name and date of birth alone cannot rebuild your pictures. Kept in this browser.
function accountKey() {
  const make = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""));
  try { let k = localStorage.getItem("lis-account-key"); if (!k) { k = make(); localStorage.setItem("lis-account-key", k); } return k; }
  catch (e) { if (!window.__lisKey) window.__lisKey = make(); return window.__lisKey; }
}
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const kind = () => (form.querySelector('input[name="kind"]:checked') || {}).value || "custom";

function buildSliders() {
  sliders.innerHTML = DIMS.map(d => `<div class="slider"><span>${LABELS[d]}</span><input type="range" min="0" max="100" id="s-${d}"><output id="o-${d}"></output></div>`).join("");
  DIMS.forEach(d => { const i = $(`#s-${d}`); i.addEventListener("input", () => { touched = true; $(`#o-${d}`).textContent = i.value; }); });
  suggest();
}
function suggest() {
  if (touched) return;
  const { scores } = suggestScores(kind(), words.value);
  DIMS.forEach(d => { $(`#s-${d}`).value = scores[d]; $(`#o-${d}`).textContent = scores[d]; });
}
form.addEventListener("change", e => {
  if (e.target.name === "kind") { const h = e.target.dataset.hint; if (h) words.placeholder = h; touched = false; suggest(); }
});
words.addEventListener("input", suggest);

form.addEventListener("submit", async e => {
  e.preventDefault();
  const btn = $("#make-btn"); btn.disabled = true; $("#working").hidden = false; $("#result").hidden = true; $("#buy-note").hidden = true;
  await new Promise(r => setTimeout(r, 30));
  try {
    const scores = Object.fromEntries(DIMS.map(d => [d, +$(`#s-${d}`).value / 100]));
    const type = kind(), text = words.value.trim();
    const f = await computeFit({ name: $("#name").value, dob: $("#dob").value, account_id: accountKey() }, text, type, todayLocal(), scores);
    const r = await renderFromSeed({ mtype: type, date: f.date, q: f.quantised, master: f.master_seed, words: type === "custom" ? text : null, feat: f.features, scale: 1 });
    const pic = $("#pic"); pic.width = r.canvas.width; pic.height = r.canvas.height; pic.getContext("2d").drawImage(r.canvas, 0, 0);
    drawReveal(r.hidden, pic.width, pic.height);
    $("#code").textContent = f.code;
    $("#result").hidden = false; $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    last = { type, text, f, kindLabel: (form.querySelector('input[name="kind"]:checked') || {}).nextElementSibling?.textContent || "" };
  } catch (err) {
    alert("Sorry, the picture could not be made: " + (err && err.message ? err.message : err));
  } finally { btn.disabled = false; $("#working").hidden = true; }
});

function drawReveal(h, w, ht) {
  const c = $("#reveal"); c.width = w; c.height = ht; const g = c.getContext("2d"), r = h.size * 1.25;
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, w, ht);
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(h.x, h.y, r, 0, 2 * Math.PI); g.fill();
  g.globalCompositeOperation = "source-over"; g.strokeStyle = "#e8be5a"; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, r * 1.08, 0, 2 * Math.PI); g.stroke();
  c.classList.remove("on");
}
$("#find-mark").addEventListener("click", () => { const c = $("#reveal"); c.classList.toggle("on"); $("#find-mark").textContent = c.classList.contains("on") ? "Hide the hidden mark" : "Find the hidden mark"; });
// ---------------- buying ----------------
const note = (msg) => { const n = $("#buy-note"); n.textContent = msg; n.hidden = !msg; };
const toJpeg = async (cv) => cv.convertToBlob ? cv.convertToBlob({ type: "image/jpeg", quality: 0.93 }) : new Promise(r => cv.toBlob(r, "image/jpeg", 0.93));
async function checkout(product, blob, params) {
  const q = new URLSearchParams({ product, ...params });
  const r = await fetch(`${ORDER_API}/lis/checkout?${q}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.url) throw new Error(out.error || "Checkout could not be opened. Please try again.");
  location.href = out.url;
}
document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", async () => {
  if (!last) return;
  if (!LIVE) { note("Checkout opens when Life in Shapes launches. Join the list at the bottom of the page to hear first."); return; }
  const product = b.dataset.buy, gift = b.dataset.gift === "1";
  // Digital items start at once, so the buyer agrees first with the tick box next to the button.
  const box = product === "download" ? $("#consent-download") : product === "gift" ? $("#consent-gift") : null;
  if (box && !box.checked) { note("Please tick the box above the button to agree first."); box.focus(); return; }
  document.querySelectorAll("[data-buy]").forEach(x => x.disabled = true);
  try {
    note("Making your full-size picture. This can take a little while on a phone…");
    await new Promise(r => setTimeout(r, 30));
    const { f, type, text } = last;
    const big = await renderFromSeed({ mtype: type, date: f.date, q: f.quantised, master: f.master_seed, words: type === "custom" ? text : null, feat: f.features, scale: FULL_SCALE });
    const blob = await toJpeg(big.canvas);
    // keep what the reveal card needs in this tab only; it never leaves the device
    // the fingerprint card is made on this device after checkout, from a small copy kept in this tab only
    try { sessionStorage.setItem("lis-reveal", JSON.stringify({ code: f.code, words: text, kind: last.kindLabel, small: $("#pic").toDataURL("image/jpeg", 0.85) })); } catch (e) {}
    note("Opening secure checkout…");
    const params = { ref: f.print_reference };
    if (gift) params.gift = "1";
    if (product === "gift") params.note = $("#gift-note").value.trim();
    if (box) params.consent = "1";
    await checkout(product, blob, params);
  } catch (err) { note(err.message); document.querySelectorAll("[data-buy]").forEach(x => x.disabled = false); }
}));
$("#gift-open").addEventListener("click", () => { $("#gift-panel").hidden = !$("#gift-panel").hidden; });

// ---------------- after checkout: thank you, download, wallpaper, reveal card ----------------
async function afterCheckout(session) {
  const sec = $("#keep"); sec.hidden = false; sec.scrollIntoView({ block: "start" });
  try {
    const p = await (await fetch(`${ORDER_API}/lis/paid?session=${encodeURIComponent(session)}`)).json();
    if (!p.code) throw new Error(p.error || "We could not find this order.");
    $("#keep-code").textContent = p.code;
    let rv = null; try { rv = JSON.parse(sessionStorage.getItem("lis-reveal") || "null"); } catch (e) {}
    const card = async () => { if (rv && rv.code === p.code && rv.small) { const im = new Image(); im.src = rv.small; await im.decode(); link("#dl-reveal", await revealCard(im, rv), `life-in-shapes-${p.code}-fingerprint-card.jpg`); } };
    if (p.gift) {   // the buyer keeps the fingerprint; the picture goes to them
      $("#keep-title").textContent = "Your gift is ready";
      $("#keep-text").textContent = p.product === "gift"
        ? "Send them the private link below. Keep your fingerprint card: it has your words on it, to show them once they've guessed."
        : "Your print is being made and will be posted to them. Keep your fingerprint card: it has your words on it, to show them once they've guessed.";
      if (p.product === "gift") {
        const url = `${location.origin}${location.pathname}?gift=${encodeURIComponent(session)}`;
        $("#gift-link").value = url; $("#gift-link-box").hidden = false;
        $("#gift-copy").onclick = async () => { try { await navigator.clipboard.writeText(url); $("#gift-copy").textContent = "Copied"; } catch (e) { $("#gift-link").select(); } };
        if (navigator.share) { $("#gift-share").hidden = false; $("#gift-share").onclick = () => navigator.share({ title: "A moment for you", text: "Remember this? Guess the moment.", url }).catch(() => {}); }
      }
      await card();
      $("#keep-status").textContent = (rv && rv.code === p.code) ? "Your words never left this device." : "Open this page on the device you bought on to make your fingerprint card.";
      return;
    }
    $("#keep-text").textContent = p.product === "download"
      ? "Your picture is ready. Download it full size and as a phone wallpaper. Keep the full-size file: upload it here whenever you like to order a print."
      : "Your print is being made and will be posted to you. Here is your own copy of the picture too.";
    const blob = await fetchPicture(`${ORDER_API}/lis/download?session=${encodeURIComponent(session)}`);
    const img = await createImageBitmap(blob);
    link("#dl-full", blob, `life-in-shapes-${p.code}.jpg`);
    link("#dl-wall", await wallpaper(img), `life-in-shapes-${p.code}-wallpaper.jpg`);
    await card();
    $("#keep-status").textContent = `You can download again from this page for ${p.keepDays} days. After that the picture is deleted, so keep your copy.`;
  } catch (err) { $("#keep-status").textContent = err.message; }
}
async function fetchPicture(u) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch(u); if (r.ok) return r.blob();
    if (r.status !== 409) { const e = await r.json().catch(() => ({})); throw new Error(e.error || "We could not open this picture."); }
    await new Promise(res => setTimeout(res, 3000));
  }
  throw new Error("The picture is still being prepared. Refresh this page in a minute.");
}
async function openGift(session) {   // the recipient's view
  const sec = $("#received"); sec.hidden = false; sec.scrollIntoView({ block: "start" });
  try {
    const g = await (await fetch(`${ORDER_API}/lis/gift-info?session=${encodeURIComponent(session)}`)).json();
    if (!g.code) throw new Error(g.error || "We could not find this gift.");
    $("#rcv-code").textContent = g.code; $("#rcv-note").textContent = g.note ? `“${g.note}”` : "";
    const blob = await fetchPicture(`${ORDER_API}/lis/gift?session=${encodeURIComponent(session)}`);
    const img = await createImageBitmap(blob);
    $("#rcv-img").src = URL.createObjectURL(blob); $("#rcv-img").hidden = false;
    link("#rcv-full", blob, `life-in-shapes-${g.code}.jpg`);
    link("#rcv-wall", await wallpaper(img), `life-in-shapes-${g.code}-wallpaper.jpg`);
    $("#rcv-status").textContent = "Keep your copy: this link stops working after 30 days, and the picture is then deleted.";
  } catch (err) { $("#rcv-status").textContent = err.message; }
}
function link(sel, blob, name) { const a = $(sel); a.href = URL.createObjectURL(blob); a.download = name; a.hidden = false; }
function canvasOf(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
const blobOf = c => new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
async function wallpaper(img) {   // a portrait phone wallpaper cut from the middle of the picture
  const W = 1290, H = 2796, c = canvasOf(W, H), g = c.getContext("2d");
  const sh = img.height * 0.86, sw = sh * W / H, sx = (img.width - sw) / 2, sy = img.height * 0.035;
  g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); return blobOf(c);
}
async function revealCard(img, rv) {   // the fingerprint card: the picture with the buyer's words underneath, made here and never sent
  const W = 1600, pic = Math.round(W * img.height / img.width), m = canvasOf(1, 1).getContext("2d");
  m.font = "italic 40px Georgia, serif";
  const lines = []; let line = "";
  for (const w of `“${rv.words}”`.split(" ")) { const t = line ? line + " " + w : w; if (m.measureText(t).width > W - 160 && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  const H = pic + 60 + lines.length * 54 + 90, c = canvasOf(W, H), g = c.getContext("2d");
  g.fillStyle = "#f5f0e6"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, pic);
  g.fillStyle = "#14213d"; g.font = "italic 40px Georgia, serif"; g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, 80, pic + 50 + i * 54));
  g.font = "22px Georgia, serif"; g.fillStyle = "#b8913b"; g.fillText(`Life in Shapes · ${rv.code} · Made at alpha333.org`, 80, H - 60);
  return blobOf(c);
}

// ---------------- print a picture you downloaded ----------------
let laterFile = null, laterCode = null;
$("#later-file").addEventListener("change", async e => {
  const file = e.target.files[0]; laterFile = null; laterCode = null; $("#later-btns").hidden = true;
  if (!file) return;
  try {
    const img = await createImageBitmap(file);
    if (img.width < 3000) throw new Error("This looks like a smaller copy. Choose the full-size file you downloaded.");
    const code = readMark(img); if (!code) throw new Error("We could not read the fingerprint mark in the corner. Choose the file exactly as you downloaded it.");
    laterFile = file; laterCode = code;
    $("#later-status").textContent = `Found fingerprint ${code}. Choose a size:`; $("#later-btns").hidden = false;
  } catch (err) { $("#later-status").textContent = err.message; }
});
function readMark(img) {   // sample the 10 x 10 corner Moment Mark, as placed by the renderer
  const s = img.width / 1600, mn = 900, ms = Math.trunc(mn * 0.055), cl = ms / MARK_N, mx0 = 1600 - Math.trunc(mn * 0.035) - ms, my0 = 900 - Math.trunc(mn * 0.035) - ms;
  const c = canvasOf(Math.ceil(ms * s) + 4, Math.ceil(ms * s) + 4), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, mx0 * s, my0 * s, c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, m = [];
  for (let r = 0; r < MARK_N; r++) { const row = []; for (let k = 0; k < MARK_N; k++) {
    const x = Math.round((k + 0.45) * cl * s), y = Math.round((r + 0.45) * cl * s), i = (y * c.width + x) * 4;
    row.push((d[i] + d[i + 1] + d[i + 2]) / 3 < 110 ? 1 : 0); } m.push(row); }
  return markDecode(m);
}
document.querySelectorAll("[data-later]").forEach(b => b.addEventListener("click", async () => {
  if (!laterFile) return;
  if (!LIVE) { $("#later-status").textContent = "Printing opens when Life in Shapes launches."; return; }
  b.disabled = true; $("#later-status").textContent = "Opening secure checkout…";
  try { await checkout(b.dataset.later, laterFile, { code: laterCode }); } catch (err) { $("#later-status").textContent = err.message; b.disabled = false; }
}));
const paidSession = new URLSearchParams(location.search).get("paid");
if (paidSession) afterCheckout(paidSession);
const giftSession = new URLSearchParams(location.search).get("gift");
if (giftSession) openGift(giftSession);

// full screen view of the picture (seeing it is free; the file itself is what is bought)
$("#full").addEventListener("click", async () => {
  const w = $(".pic-wrap");
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await (w.requestFullscreen || w.webkitRequestFullscreen).call(w); }
  catch (e) { w.classList.toggle("big"); }
});
$(".pic-wrap").addEventListener("click", e => { const w = e.currentTarget; if (w.classList.contains("big")) w.classList.remove("big"); });
// if the Kit form cannot load (blocked or offline), show a plain link to the sign-up page instead of a blank space
setTimeout(() => { const k = document.querySelector(".kit"); if (k && !k.querySelector("form")) k.querySelector(".kit-fallback").hidden = false; }, 4000);

buildSliders();
