// Life in Shapes page: everything happens in this browser. Name, date of birth, account key and words never leave it.
import { computeFit, DIMS, markDecode, MARK_N, wordReport } from "./fit/core.js";
import { draw, waiting } from "./fit/make.js";
import { blurInto } from "./fit/gfx.js";
import { suggestScores } from "./fit/scores.js";
import { emblemOf, thingNames } from "./fit/things.js";

const $ = s => document.querySelector(s);
// The order bridge (Cloudflare Worker). It receives only the finished picture and its print reference.
const ORDER_API = "https://lis-orders.polished-wind-11f7.workers.dev";   // Life in Shapes worker, in the hello@alpha333.org Cloudflare account (TA_ndinsky stays in psiisp)
const LIVE = /(^|\.)alpha333\.org$/.test(location.hostname);
const FULL_SCALE = 3;   // 4800 x 2700: fits every phone's canvas limit; about 290 dpi at A3
// A print file has to be the shape of the paper, or the printer crops it or leaves blank bands.
// A-series paper is 1.4142:1 and these pictures are landscape, so prints are drawn 4210 x 2976:
// about 254 dpi at A3, 180 at A2, and inside what a phone browser can draw. The download stays 16:9.
const PRINT_SIZE = [2105, 1488], PRINT_SCALE = 2;
let last = null;        // the inputs of the picture on screen, kept in this page only
const form = $("#moment-form"), words = $("#words"), sliders = $("#sliders");
const LABELS = { intensity: "Intensity", warmth: "Warmth", tension: "Tension", resolution: "Resolution", energy: "Energy", span: "Span" };
let touched = false;

// Same words, same day, same picture, on every device (30 Dec 2026). There used to be a random key per browser in
// the fingerprint, so a phone and a computer drew different pictures from the same details. Never bring it back.
const SHARED_KEY = "life-in-shapes";
try { localStorage.removeItem("lis-account-key"); } catch (e) {}
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const kind = () => (form.querySelector('input[name="kind"]:checked') || {}).value || "custom";
const isMood = () => (form.querySelector('input[name="kind"]:checked') || { dataset: {} }).dataset.mood === "1";
const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function showPicked() {   // which words are shaping the picture, so a misspelt or left-out word is easy to spot
  const t = words.value.trim(), el = $("#picked"); if (!t) { el.innerHTML = ""; return; }
  const { used, left } = wordReport(t);
  const em = emblemOf(t, kind()); if (em) used.push(thingNames[em]);
  el.innerHTML = (used.length ? `Words shaping your picture: ${esc(used.join(", "))}.` : `Every word you write shapes this picture. To see something of ${kind() === "loss" ? "theirs" : "yours"} in it, add a favourite thing, a place or the weather.`)
    + (left.length ? ` <span class="left">Left out, because of "no" or "not": ${esc(left.join(", "))}.</span>` : "");
}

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
  if (e.target.name === "kind") { const h = e.target.dataset.hint; if (h) words.placeholder = h; touched = false; suggest(); showPicked(); }
});
words.addEventListener("input", () => { suggest(); showPicked(); });

// ---------------- spelling: ask before drawing, because every letter shapes the picture ----------------
let dict = null, spellOkFor = null;
async function loadDict() {
  if (dict) return dict;
  try { const t = await (await fetch("fit/words.txt")).text(); dict = new Set(t.split("\n")); } catch (e) { dict = new Set(); }
  return dict;
}
const SUFFIX = /(n't|'re|'s|'ll|'ve|'d|'m)$/;
async function oddWords(text) {
  const d = await loadDict(); if (!d.size) return [];
  const out = [], names = new Set($("#name").value.toLowerCase().split(/[^a-z']+/));   // the name they gave is never a spelling mistake
  for (const raw of text.match(/[A-Za-zÀ-ÿ']+/g) || []) {
    if (/^[A-Z]/.test(raw) && raw.length > 1) continue;   // a capital letter: most likely a name, leave it
    const w = raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^'+|'+$/g, "");
    if (!w || /^\d/.test(w) || names.has(w)) continue;
    if (w.length === 1) { if (w !== "a" && w !== "i") out.push(raw); continue; }
    if (d.has(w) || d.has(w.replace(SUFFIX, "")) || (w.includes("'") && SUFFIX.test(w))) continue;
    if (!out.includes(raw)) out.push(raw);
  }
  return out;
}
$("#spell-fix").addEventListener("click", () => { $("#spell").hidden = true; words.focus(); });
$("#spell-ok").addEventListener("click", () => { spellOkFor = words.value.trim(); $("#spell").hidden = true; form.requestSubmit(); });
words.addEventListener("input", () => { $("#spell").hidden = true; });

form.addEventListener("submit", async e => {
  e.preventDefault();
  const typed = words.value.trim();
  if (typed && spellOkFor !== typed) {
    const odd = await oddWords(typed);
    if (odd.length) { $("#spell-words").textContent = odd.join(",  "); $("#spell").hidden = false; $("#spell").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  }
  const btn = $("#make-btn"); btn.disabled = true; $("#working").hidden = false; $("#result").hidden = true; $("#buy-note").hidden = true;
  if (last && last.job) last.job.cancel();
  const wait = waiting($("#working"), "Making your picture from your words…", { gentle: kind() === "loss" }), t0 = performance.now();
  $("#working").scrollIntoView({ behavior: "smooth", block: "center" });
  try {
    const scores = Object.fromEntries(DIMS.map(d => [d, +$(`#s-${d}`).value / 100]));
    const type = kind(), text = words.value.trim();
    const f = await computeFit({ name: $("#name").value, dob: $("#dob").value, account_id: SHARED_KEY }, text, type, todayLocal(), scores);
    const r = await draw({ mtype: type, date: f.date, q: f.quantised, master: f.master_seed, words: text, feat: f.features, scale: 1 }).done;
    const pic = $("#pic"); pic.width = r.canvas.width; pic.height = r.canvas.height; pic.getContext("2d").drawImage(r.canvas, 0, 0);
    const clean = document.createElement("canvas"); clean.width = pic.width; clean.height = pic.height; clean.getContext("2d").drawImage(r.canvas, 0, 0);
    markPreview(pic);   // screen only: the fingerprint card and mood card are made from last.clean
    await new Promise(res => setTimeout(res, 1100 - (performance.now() - t0)));
    await wait.finish(pic);
    drawReveal(r.hidden, pic.width, pic.height);
    $("#code").textContent = f.code;
    $("#result").hidden = false; $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    last = { clean, type, text, f, focal: r.focal, kindLabel: (form.querySelector('input[name="kind"]:checked') || {}).nextElementSibling?.textContent || "" };
    last.mood = isMood();
    showShare(); if (window.lisSpread) lisSpread.count("moments-made");
    prepareFull(last);
  } catch (err) {
    alert("Sorry, the picture could not be made: " + (err && err.message ? err.message : err));
  } finally { btn.disabled = false; $("#working").hidden = true; wait.stop(); }
});

function drawReveal(h, w, ht) {
  const c = $("#reveal"); c.width = w; c.height = ht; const g = c.getContext("2d"), r = h.size * 1.25;
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, w, ht);
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(h.x, h.y, r, 0, 2 * Math.PI); g.fill();
  g.globalCompositeOperation = "source-over"; g.strokeStyle = "#e8be5a"; g.lineWidth = 3; g.beginPath(); g.arc(h.x, h.y, r * 1.08, 0, 2 * Math.PI); g.stroke();
  c.classList.remove("on");
}
$("#find-mark").addEventListener("click", () => { const c = $("#reveal"); c.classList.toggle("on"); $("#find-mark").textContent = c.classList.contains("on") ? "Hide the hidden mark" : "Find the hidden mark"; });
// Make the full-size picture in the background while the picture is on screen, so checkout opens quickly.
function prepareFull(p) {
  p.job = draw({ mtype: p.type, date: p.f.date, q: p.f.quantised, master: p.f.master_seed, words: p.text, feat: p.f.features, scale: FULL_SCALE }, { jpeg: true });
  p.big = p.job.done.then(b => b && b.blob).catch(() => null);
}
// ---------------- buying ----------------
const note = (msg) => { const n = $("#buy-note"); n.textContent = msg; n.hidden = !msg; };
const toJpeg = async (cv) => cv.convertToBlob ? cv.convertToBlob({ type: "image/jpeg", quality: 0.93 }) : new Promise(r => cv.toBlob(r, "image/jpeg", 0.93));
async function checkout(product, blob, params) {
  const q = new URLSearchParams({ product, ...params });
  // Partner tag (partner.js): only present when the buyer arrived through a partner link in the last 30 days.
  const partnerTag = typeof window.lisPartner === "function" ? window.lisPartner() : "";
  if (partnerTag) q.set("partner", partnerTag);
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
  if (product === "gift" && !document.querySelector('input[name="gift-tone"]:checked')) { note("Please choose first: is this a happy memory, or in memory?"); $('input[name="gift-tone"]').focus(); return; }
  if (box && !box.checked) { note("Please tick the box above the button to agree first."); box.focus(); return; }
  document.querySelectorAll("[data-buy]").forEach(x => x.disabled = true);
  try {
    note("Preparing your full-size picture…");
    await new Promise(r => setTimeout(r, 30));
    const { f, type, text } = last;
    const forPrint = product === "a3" || product === "a2";
    let blob = forPrint ? null : (last.big ? await last.big : null);
    if (!blob) {
      note(forPrint ? "Preparing the print file…" : "Preparing your full-size picture…");
      if (last.job) last.job.cancel();
      blob = (await draw({ mtype: type, date: f.date, q: f.quantised, master: f.master_seed, words: text, feat: f.features,
        ...(forPrint ? { size: PRINT_SIZE, scale: PRINT_SCALE } : { scale: FULL_SCALE }) }, { jpeg: true }).done).blob;
    }
    // keep what the reveal card needs in this tab only; it never leaves the device
    // the fingerprint card is made on this device after checkout, from a small copy kept in this tab only
    try { sessionStorage.setItem("lis-reveal", JSON.stringify({ code: f.code, words: text, note: product === "gift" ? $("#gift-note").value.trim() : "", kind: last.kindLabel, small: last.clean.toDataURL("image/jpeg", 0.85), focal: last.focal,
      wall: { mtype: type, date: f.date, q: f.quantised, master: f.master_seed, words: text, feat: f.features } })); } catch (e) {}
    note("Opening secure checkout…");
    const params = { ref: f.print_reference };
    if (gift) params.gift = "1";
    if (product === "gift") params.note = $("#gift-note").value.trim();
    if (box) params.consent = "1";
    await checkout(product, blob, params);
  } catch (err) { note(err.message); document.querySelectorAll("[data-buy]").forEach(x => x.disabled = false); }
}));
// The buyer sets the tone: the message goes in the shared text and on the gift page. They can edit it freely.
const HAPPY_NOTE = "Remember this? Can you guess the moment?";
document.querySelectorAll('input[name="gift-tone"]').forEach(r => r.addEventListener("change", () => { $("#gift-note").value = r.value === "memory" ? "Thinking of you, and remembering. With love." : HAPPY_NOTE; }));
// No default: a cheerful message must never go out about someone who has died because a choice was missed.
// If the picture itself was made as a remembrance, "In memory" is chosen for them.
$("#gift-open").addEventListener("click", () => {
  $("#gift-panel").hidden = !$("#gift-panel").hidden;
  const kind = form.querySelector('input[name="kind"]:checked');
  if (kind && kind.nextElementSibling.textContent.trim() === "Remembering someone" && !document.querySelector('input[name="gift-tone"]:checked')) $('input[name="gift-tone"][value="memory"]').click();
});

// ---------------- after checkout: thank you, download, wallpaper, reveal card ----------------
async function afterCheckout(session) {
  const sec = $("#keep"); sec.hidden = false; sec.scrollIntoView({ block: "start" });
  try {
    const p = await (await fetch(`${ORDER_API}/lis/paid?session=${encodeURIComponent(session)}`)).json();
    if (!p.code) throw new Error(p.error || "We could not find this order.");
    $("#keep-code").textContent = p.code;
    countPurchase(p, session);
    let rv = null; try { rv = JSON.parse(sessionStorage.getItem("lis-reveal") || "null"); } catch (e) {}
    const card = async () => { if (rv && rv.code === p.code && rv.small) { const im = new Image(); im.src = rv.small; await im.decode(); link("#dl-reveal", await revealCard(im, rv), `life-in-shapes-${p.code}-fingerprint-card.jpg`); } };
    if (p.gift) {   // the buyer keeps the fingerprint; the picture goes to them
      $("#keep-title").textContent = "Your gift is ready";
      $("#keep-text").textContent = p.product === "gift"
        ? "Send them the private link below. Keep your fingerprint card: it has your words on it, to show them whenever you like."
        : "Your print is being made and will be posted to them. Keep your fingerprint card: it has your words on it, to show them whenever you like.";
      if (p.product === "gift") {
        const url = `${location.origin}/moments/gift/?gift=${encodeURIComponent(session)}`;
        $("#gift-link").value = url; $("#gift-link-box").hidden = false;
        const words = (rv && rv.code === p.code && rv.note) || "A moment for you.";
        // message and link together: WhatsApp on a computer can drop the little picture when shared, but pasting shows it
        $("#gift-copy").onclick = async () => { try { await navigator.clipboard.writeText(`${words}\n${url}`); $("#gift-copy").textContent = "Copied: now paste it"; } catch (e) { $("#gift-link").select(); } };
        if (navigator.share) { $("#gift-share").hidden = false; $("#gift-share").onclick = () => navigator.share({ title: "A moment for you", text: words, url }).catch(() => {}); }
      }
      await card();
      $("#keep-status").textContent = (rv && rv.code === p.code) ? "Your words never left this device." : "Open this page on the device you bought on to make your fingerprint card.";
      return;
    }
    $("#keep-text").textContent = p.product === "download"
      ? "Your picture is ready. Download it full size, as a phone wallpaper and as a profile picture. Keep the full-size file: upload it here whenever you like to order a print."
      : "Your print is being made and will be posted to you. Here is your own copy of the picture too.";
    const blob = await fetchPicture(`${ORDER_API}/lis/download?session=${encodeURIComponent(session)}`);
    const img = await createImageBitmap(blob);
    link("#dl-full", blob, `life-in-shapes-${p.code}.jpg`);
    link("#dl-wall", (rv && rv.code === p.code && rv.wall ? await tallWallpaper(rv.wall) : null) || await wallpaper(img), `life-in-shapes-${p.code}-wallpaper.jpg`);
    link("#dl-avatar", await avatar(img, rv && rv.code === p.code ? rv.focal : null), `life-in-shapes-${p.code}-profile.jpg`);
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
    link("#rcv-avatar", await avatar(img, null), `life-in-shapes-${g.code}-profile.jpg`);
    $("#rcv-status").textContent = "Keep your copy: this link stops working after 30 days, and the picture is then deleted.";
  } catch (err) { $("#rcv-status").textContent = err.message; }
}
function link(sel, blob, name) { const a = $(sel); a.href = URL.createObjectURL(blob); a.download = name; a.hidden = false; }
function canvasOf(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
const blobOf = c => new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
// The artwork inside the picture's mount (the renderer's window: 4.5% border, 11.5% footer, as fractions of the height).
const art = img => { const u = img.height, b = 0.045 * u; return { x: b, y: b, w: img.width - 2 * b, h: img.height - b - 0.115 * u }; };
function backdrop(g, img, a, W, H) {   // a soft, blurred, enlarged copy of the artwork fills the background
  g.fillStyle = "#efe9dd"; g.fillRect(0, 0, W, H);
  const s = Math.max(W / a.w, H / a.h) * 1.15, dw = a.w * s, dh = a.h * s;
  const big = canvasOf(W, H), soft = canvasOf(W, H); big.getContext("2d").drawImage(img, a.x, a.y, a.w, a.h, (W - dw) / 2, (H - dh) / 2, dw, dh);
  blurInto(soft, big, W / 22);   // our own blur: iPhones have no canvas filter
  g.globalAlpha = 0.55; g.drawImage(soft, 0, 0); g.globalAlpha = 1;
  g.fillStyle = "rgba(245,240,230,0.35)"; g.fillRect(0, 0, W, H);
}
async function wallpaper(img) {   // the whole picture on a tall phone background, with room for the clock at the top
  const W = 1290, H = 2796, c = canvasOf(W, H), g = c.getContext("2d"), a = art(img);
  backdrop(g, img, a, W, H);
  const pw = W * 0.92, ph = pw * img.height / img.width, py = H * 0.56 - ph / 2;
  g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.drawImage(img, (W - pw) / 2, py, pw, ph); g.shadowColor = "transparent";
  return blobOf(c);
}
async function tallWallpaper(w) {   // the same fingerprint drawn tall for a phone screen (made on the device it was bought on)
  try { return (await draw({ ...w, size: [600, 1300], scale: 2.15 }, { jpeg: true }).done).blob; } catch (e) { return null; }
}
async function avatar(img, focal) {   // a square profile picture: the artwork around its main shape
  const S = 1080, c = canvasOf(S, S), g = c.getContext("2d"), a = art(img), side = a.h;
  const cx = focal ? focal[0] * img.width : a.x + a.w / 2;
  const sx = Math.min(Math.max(cx - side / 2, a.x), a.x + a.w - side);
  g.drawImage(img, sx, a.y, side, side, 0, 0, S, S);
  return blobOf(c);
}
const remembering = () => !!last && /^Remembering/.test((last.kindLabel || "").trim());
function shareWords() {   // gentle when it is a remembrance; never cheerful by default when it is not clear
  if (last.mood) return { headline: "Guess my mood today", sub: "A shape made from how I feel.", line: "<strong>Your mood, as a shape.</strong> Share a small copy free and let your friends guess how you feel today. Your words stay private." };
  if (remembering()) return { gentle: true, headline: "In memory", sub: "A shape made from a memory.", line: "<strong>Share it, if you would like to.</strong> A small copy is free. Your words stay private." };
  return { headline: "Guess my moment", sub: "A shape made from one moment.", line: "<strong>Share it free.</strong> A small copy for your friends to guess the moment. Your words stay private." };
}
// ---------------- the free share card (Spread Layer 1.0, 30 Dec 2026) ----------------
// Drawn on this device from last.clean (never #pic), at most 900 pixels wide, with the web address on the
// picture's own bottom edge. It carries the picture and the headline only: never the words. The link shared
// is plain alpha333.org/moments/?ref=share&from=moments (no partner tag, no name). Counts are fixed words only.
function showShare() { $("#share-line").innerHTML = shareWords().line; $("#share-fallback").hidden = true; $("#share-copy").textContent = "Copy link"; $("#mood-share").hidden = false; }
$("#mood-share-btn").addEventListener("click", async () => {
  const S = window.lisSpread; if (!last || !S) return;
  const w = shareWords();
  const blob = await S.card(last.clean, { headline: w.headline, sub: w.sub, footer: w.gentle ? "Life in Shapes · alpha333.org/moments" : "Life in Shapes · make yours free at alpha333.org/moments", address: "alpha333.org/moments" });
  S.count("moments-share-card");
  const out = await S.share(blob, "life-in-shapes.jpg", w.headline, "moments", !!w.gentle);
  if (out === "shared") S.count("moments-share-sent");
  if (out === "fallback") { link("#share-save", blob, "life-in-shapes.jpg"); $("#share-fallback").hidden = false; }
});
$("#share-save").addEventListener("click", () => window.lisSpread && lisSpread.count("moments-card-saved"));
$("#share-copy").addEventListener("click", async () => {
  if (!window.lisSpread) return;
  const url = lisSpread.shareLink("moments");
  try { await navigator.clipboard.writeText(url); $("#share-copy").textContent = "Link copied"; } catch (e) { prompt("Copy this link:", url); }
  lisSpread.count("moments-link-copied");
});
$("#make-another").addEventListener("click", () => window.lisSpread && lisSpread.count("moments-kept-make-another"));
function countPurchase(p, session) {   // one count per order (checkout session) on this device; product words only (Stripe stays the record of sales)
  try { const k = "lis-counted-" + session; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) { }
  const kind = p.product === "download" ? "keep" : p.product === "gift" ? "gift-digital" : (p.gift ? "gift-print-" : "print-") + p.product;
  if (window.lisSpread) lisSpread.count("moments-buy-" + kind);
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
// A preview is a preview. This mark is drawn on the picture ON SCREEN only. The full-size
// file has its own render, and the cards are made from last.clean. Never build anything from #pic.
function markPreview(c) {
  const g = c.getContext("2d"), W = c.width, H = c.height;
  g.save();
  g.globalAlpha = 0.16;
  g.fillStyle = "#14213d";
  g.font = `600 ${Math.round(W * 0.05)}px Georgia, "Times New Roman", serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.translate(W / 2, H / 2); g.rotate(-Math.PI / 6);
  const stepY = W * 0.22, stepX = W * 0.40, reach = 5;
  for (let row = -reach; row <= reach; row++)
    for (let col = -reach; col <= reach; col++)
      g.fillText("PREVIEW", col * stepX + (row % 2 ? stepX / 2 : 0), row * stepY);
  g.restore();
}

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
// A picture bought earlier is 16:9 and the paper is 1.414:1. Rather than let the printer crop it or band
// it, set it on a landscape sheet of its own mount colour, centred, with even margins: a mount, not a
// mistake. The picture itself is untouched, so the code and the corner mark still read.
async function toPrintSheet(file) {
  try {
    const img = await createImageBitmap(file);
    const W = 4210, H = 2976;
    const c = canvasOf(W, H), g = c.getContext("2d");
    const probe = canvasOf(1, 1), pg = probe.getContext("2d", { willReadFrequently: true });
    pg.drawImage(img, 2, 2, 1, 1, 0, 0, 1, 1);
    const [r, gr, b] = pg.getImageData(0, 0, 1, 1).data;
    g.fillStyle = `rgb(${r},${gr},${b})`; g.fillRect(0, 0, W, H);
    const k = Math.min(W / img.width, H / img.height) * 0.96, dw = img.width * k, dh = img.height * k;
    g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return await toJpeg(c);
  } catch (e) { return file; }
}
document.querySelectorAll("[data-later]").forEach(b => b.addEventListener("click", async () => {
  if (!laterFile) return;
  if (!LIVE) { $("#later-status").textContent = "Printing opens when Life in Shapes launches."; return; }
  b.disabled = true; $("#later-status").textContent = "Opening secure checkout…";
  try { await checkout(b.dataset.later, await toPrintSheet(laterFile), { code: laterCode }); }
  catch (err) { $("#later-status").textContent = err.message; b.disabled = false; }
}));
const paidSession = new URLSearchParams(location.search).get("paid");
if (paidSession) afterCheckout(paidSession);
const giftSession = new URLSearchParams(location.search).get("gift");
if (giftSession) openGift(giftSession);
if (window.lisSpread && !paidSession && !giftSession) lisSpread.arrival("moments", "Someone shared their moment with you. Make your own, free.");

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
showPicked();
