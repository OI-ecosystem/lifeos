// VERSION 1.3 (24 Dec 2026) - Paw in Time page. Adds the gallery label: the pet's name and the day on the mount, bottom left.
// Everything happens in this browser. The pet's name, date and your words never leave it.
import { computeFit, DIMS, markDecode, MARK_N, wordReport } from "../moments/fit/core.js";
import { draw, waiting } from "../moments/fit/make.js";
import { blurInto } from "../moments/fit/gfx.js";
import { suggestScores } from "../moments/fit/scores.js";
import { petReading } from "../moments/fit/motifs.js";

const $ = s => document.querySelector(s);
// The order bridge (Cloudflare Worker): the same Life in Shapes worker. It receives only the finished picture and its print reference.
const ORDER_API = "https://lis-orders.polished-wind-11f7.workers.dev";
const LIVE = /(^|\.)alpha333\.org$/.test(location.hostname);
// Paw pictures are square. 1200 virtual, full size at x3 = 3600 x 3600: fits every phone's canvas limit, about 300 dpi at A3's short side.
const SIZE = [1200, 1200], FULL_SCALE = 3;
// A print file has to be the shape of the paper or the printer either crops it or leaves blank bands.
// A-series paper is 1:1.4142, and the paw is a portrait shape, so prints are drawn portrait at
// 2976 x 4209: about 254 dpi at A3 and 180 at A2, and under the canvas size a phone browser can manage.
// The download and the on-screen picture stay square, which is what the buyer saw.
const PRINT_SIZE = [1488, 2105], PRINT_SCALE = 2;
let last = null;
const form = $("#moment-form"), words = $("#words"), sliders = $("#sliders");
const LABELS = { intensity: "Intensity", warmth: "Warmth", tension: "Tension", resolution: "Resolution", energy: "Energy", span: "Span" };
let touched = false;

// Same words, same day, same picture, on every device (30 Dec 2026). There used to be a random key per browser in
// the fingerprint, so a phone and a computer drew different pictures from the same details. Never bring it back.
const SHARED_KEY = "life-in-shapes";
try { localStorage.removeItem("lis-account-key"); } catch (e) {}
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const MONTHS = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const galleryLabel = (name, date) => { const n = (name || "").trim().toUpperCase().slice(0, 24); if (!n) return null;
  return `${n} · ${+date.slice(8, 10)} ${MONTHS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}`; };
const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NAMES = { ball: "their ball", bone: "their bone", stick: "their stick", feather: "their feather", fish: "their fish",
  mouse: "their mouse", blanket: "their blanket", collar: "their collar", tooth: "the chewing", rope: "their rope",
  frisbee: "their frisbee", bowl: "their dinner", toy: "their toy", box: "the box", window: "the window",
  cake: "the cake", sausage: "their favourite food", water: "the water", snow: "the snow", grass: "the grass", sock: "your socks", car: "the car" };
function showPicked() {   // which words are shaping the paw, plus one gentle nudge at a time (never blocking)
  const t = words.value.trim(), el = $("#picked"), nd = $("#nudge");
  if (!t) { el.innerHTML = ""; nd.innerHTML = ""; return; }
  const { used, left } = wordReport(t);
  const pet = petReading(t);
  const extras = [];
  if (pet.kind) extras.push(pet.kind === "small" ? "the little one" : "the " + pet.kind);
  if (pet.colour) extras.push("their colour");
  for (const th of pet.things) extras.push(NAMES[th] || th);
  if (pet.manner === "lively") extras.push("their energy");
  if (pet.manner === "calm") extras.push("their stillness");
  const all = used.concat(extras);
  el.innerHTML = (all.length ? `Words shaping the paw: ${esc(all.join(", "))}.` : "Every word you write shapes their paw. Add their colour or a favourite thing to see it in there.")
    + (left.length ? ` <span class="left">Left out, because of "no" or "not": ${esc(left.join(", "))}.</span>` : "");
  // One nudge at a time, never blocking. Colour comes first: it sets the whole paw, so a picture without it
  // has far less of them in it. A very short description gets told so plainly.
  const thin = all.length < 3;
  nd.innerHTML = !pet.colour
    ? `We haven't spotted their colour yet. Add one (golden, black, ginger, silver) and it colours the whole paw.`
    : !pet.things.length ? "Tip: name a favourite thing (their ball, bone, rope, blanket, dinner) and it appears in a toe."
    : !pet.manner ? "Tip: say what they were doing (tearing about, or curled up asleep) and the paw moves with them."
    : thin ? "Add a little more and the paw changes with it: where you were, the weather, what they did next." : "";
}

function buildSliders() {
  sliders.innerHTML = DIMS.map(d => `<div class="slider"><span>${LABELS[d]}</span><input type="range" min="0" max="100" id="s-${d}"><output id="o-${d}"></output></div>`).join("");
  DIMS.forEach(d => { const i = $(`#s-${d}`); i.addEventListener("input", () => { touched = true; $(`#o-${d}`).textContent = i.value; }); });
  suggest();
}
function suggest() {
  if (touched) return;
  const { scores } = suggestScores("pet", words.value);
  DIMS.forEach(d => { $(`#s-${d}`).value = scores[d]; $(`#o-${d}`).textContent = scores[d]; });
}
form.addEventListener("change", e => {
  if (e.target.name === "kind") { const h = e.target.dataset.hint; if (h) words.placeholder = h; touched = false; suggest(); }
});
words.addEventListener("input", () => { suggest(); showPicked(); });

// ---------------- spelling: ask before drawing, because every letter shapes the paw ----------------
let dict = null, spellOkFor = null;
async function loadDict() {
  if (dict) return dict;
  try { const t = await (await fetch("../moments/fit/words.txt")).text(); dict = new Set(t.split("\n")); } catch (e) { dict = new Set(); }
  return dict;
}
const SUFFIX = /(n't|'re|'s|'ll|'ve|'d|'m)$/;
async function oddWords(text) {
  const d = await loadDict(); if (!d.size) return [];
  const out = [], names = new Set($("#name").value.toLowerCase().split(/[^a-z']+/));   // the name they gave is never a spelling mistake
  for (const raw of text.match(/[A-Za-zÀ-ÿ']+/g) || []) {
    if (/^[A-Z]/.test(raw) && raw.length > 1) continue;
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
  const kindNow = ((form.querySelector('input[name="kind"]:checked') || {}).nextElementSibling || {}).textContent || "";
  const wait = waiting($("#working"), "Making their paw from your words…", { aspect: 1, gentle: /^Remembering/.test(kindNow.trim()) }), t0 = performance.now();
  $("#working").scrollIntoView({ behavior: "smooth", block: "center" });
  try {
    const scores = Object.fromEntries(DIMS.map(d => [d, +$(`#s-${d}`).value / 100]));
    const text = words.value.trim();
    const f = await computeFit({ name: $("#name").value, dob: $("#dob").value, account_id: SHARED_KEY }, text, "pet", todayLocal(), scores);
    const caption = galleryLabel($("#name").value, f.date);
    const r = await draw({ mtype: "pet", date: f.date, q: f.quantised, master: f.master_seed, words: text, feat: f.features, size: SIZE, scale: 1, caption }).done;
    const pic = $("#pic"); pic.width = r.canvas.width; pic.height = r.canvas.height; pic.getContext("2d").drawImage(r.canvas, 0, 0);
    const clean = document.createElement("canvas"); clean.width = pic.width; clean.height = pic.height; clean.getContext("2d").drawImage(r.canvas, 0, 0);
    markPreview(pic);   // screen only: the fingerprint card and mood card are made from last.clean
    await new Promise(res => setTimeout(res, 1100 - (performance.now() - t0)));
    await wait.finish(pic);
    $("#code").textContent = f.code;
    $("#result").hidden = false; $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
    last = { clean, text, f, focal: r.focal, caption, name: $("#name").value.trim(), kindLabel: ((form.querySelector('input[name="kind"]:checked') || {}).nextElementSibling || {}).textContent || "" };
    showShare(); if (window.lisSpread) lisSpread.count("paw-made");
    prepareFull(last);
  } catch (err) {
    alert("Sorry, the paw could not be drawn: " + (err && err.message ? err.message : err));
  } finally { btn.disabled = false; $("#working").hidden = true; wait.stop(); }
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
  const stepY = W * 0.22, stepX = W * 0.40, reach = 4;
  for (let row = -reach; row <= reach; row++)
    for (let col = -reach; col <= reach; col++)
      g.fillText("PREVIEW", col * stepX + (row % 2 ? stepX / 2 : 0), row * stepY);
  g.restore();
}

// Make the full-size picture in the background while the paw is on screen, so checkout opens quickly.
function prepareFull(p) {
  p.job = draw({ mtype: "pet", date: p.f.date, q: p.f.quantised, master: p.f.master_seed, words: p.text, feat: p.f.features, size: SIZE, scale: FULL_SCALE, caption: p.caption }, { jpeg: true });
  p.big = p.job.done.then(b => b && b.blob).catch(() => null);
}
// ---------------- buying (the same Life in Shapes worker; worker 1.7 knows PET and sends buyers back to this page) ----------------
const note = (msg) => { const n = $("#buy-note"); n.textContent = msg; n.hidden = !msg; };
const toJpeg = async (cv) => cv.convertToBlob ? cv.convertToBlob({ type: "image/jpeg", quality: 0.93 }) : new Promise(r => cv.toBlob(r, "image/jpeg", 0.93));
async function checkout(product, blob, params) {
  const q = new URLSearchParams({ product, back: "paw", ...params });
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
  if (!LIVE) { note("Checkout opens when Paw in Time launches. Join the list at the bottom of the page to hear first."); return; }
  const product = b.dataset.buy, gift = b.dataset.gift === "1";
  const box = product === "download" ? $("#consent-download") : product === "gift" ? $("#consent-gift") : null;
  if (product === "gift" && !document.querySelector('input[name="gift-tone"]:checked')) { note("Please choose first: is this a happy memory, or in memory?"); $('input[name="gift-tone"]').focus(); return; }
  if (box && !box.checked) { note("Please tick the box above the button to agree first."); box.focus(); return; }
  document.querySelectorAll("[data-buy]").forEach(x => x.disabled = true);
  try {
    note("Preparing the full-size paw…");
    await new Promise(r => setTimeout(r, 30));
    const { f, text } = last;
    const forPrint = product === "a3" || product === "a2";
    let blob = forPrint ? null : (last.big ? await last.big : null);
    if (!blob) {
      note(forPrint ? "Preparing the print file…" : "Preparing the full-size paw…");
      if (last.job) last.job.cancel();
      blob = (await draw({ mtype: "pet", date: f.date, q: f.quantised, master: f.master_seed, words: text,
        feat: f.features, size: forPrint ? PRINT_SIZE : SIZE, scale: forPrint ? PRINT_SCALE : FULL_SCALE, caption: last.caption }, { jpeg: true }).done).blob;
    }
    try { sessionStorage.setItem("paw-reveal", JSON.stringify({ code: f.code, words: text, note: product === "gift" ? $("#gift-note").value.trim() : "", small: last.clean.toDataURL("image/jpeg", 0.85), focal: last.focal,
      wall: { mtype: "pet", date: f.date, q: f.quantised, master: f.master_seed, words: text, feat: f.features, caption: last.caption } })); } catch (e) {}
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
document.querySelectorAll('input[name="gift-tone"]').forEach(r => r.addEventListener("change", () => { $("#gift-note").value = r.value === "memory" ? `Remembering ${$("#name").value.trim() || "them"} with you. With love.` : HAPPY_NOTE; }));
// No default: a cheerful message must never go out about someone who has died because a choice was missed.
// If the picture itself was made as a remembrance, "In memory" is chosen for them.
$("#gift-open").addEventListener("click", () => {
  $("#gift-panel").hidden = !$("#gift-panel").hidden;
  const kind = form.querySelector('input[name="kind"]:checked');
  if (kind && kind.nextElementSibling.textContent.trim() === "Remembering them" && !document.querySelector('input[name="gift-tone"]:checked')) $('input[name="gift-tone"][value="memory"]').click();
});

// ---------------- after checkout: thank you, download, wallpaper, fingerprint card ----------------
async function afterCheckout(session) {
  const sec = $("#keep"); sec.hidden = false; sec.scrollIntoView({ block: "start" });
  try {
    const p = await (await fetch(`${ORDER_API}/lis/paid?session=${encodeURIComponent(session)}`)).json();
    if (!p.code) throw new Error(p.error || "We could not find this order.");
    $("#keep-code").textContent = p.code;
    countPurchase(p, session);
    let rv = null; try { rv = JSON.parse(sessionStorage.getItem("paw-reveal") || "null"); } catch (e) {}
    const card = async () => { if (rv && rv.code === p.code && rv.small) { const im = new Image(); im.src = rv.small; await im.decode(); link("#dl-reveal", await revealCard(im, rv), `paw-in-time-${p.code}-fingerprint-card.jpg`); } };
    if (p.gift) {
      $("#keep-title").textContent = "Your gift is ready";
      $("#keep-text").textContent = p.product === "gift"
        ? "Send them the private link below. Keep your fingerprint card: it has your words on it, to show them whenever you like."
        : "Their print is being made and will be posted to them. Keep your fingerprint card: it has your words on it, to show them whenever you like.";
      if (p.product === "gift") {
        const url = `${location.origin}/paw/gift/?gift=${encodeURIComponent(session)}`;
        $("#gift-link").value = url; $("#gift-link-box").hidden = false;
        const words = (rv && rv.code === p.code && rv.note) || "A paw for you.";
        // message and link together: WhatsApp on a computer can drop the little picture when shared, but pasting shows it
        $("#gift-copy").onclick = async () => { try { await navigator.clipboard.writeText(`${words}\n${url}`); $("#gift-copy").textContent = "Copied: now paste it"; } catch (e) { $("#gift-link").select(); } };
        if (navigator.share) { $("#gift-share").hidden = false; $("#gift-share").onclick = () => navigator.share({ title: "A paw for you", text: words, url }).catch(() => {}); }
      }
      await card();
      $("#keep-status").textContent = (rv && rv.code === p.code) ? "Your words never left this device." : "Open this page on the device you bought on to make your fingerprint card.";
      return;
    }
    $("#keep-text").textContent = p.product === "download"
      ? "Their paw is ready. Download it full size, as a phone wallpaper and as a profile picture. Keep the full-size file: upload it here whenever you like to order a print."
      : "Their print is being made and will be posted to you. Here is your own copy of the picture too.";
    const blob = await fetchPicture(`${ORDER_API}/lis/download?session=${encodeURIComponent(session)}`);
    const img = await createImageBitmap(blob);
    link("#dl-full", blob, `paw-in-time-${p.code}.jpg`);
    link("#dl-wall", (rv && rv.code === p.code && rv.wall ? await tallWallpaper(rv.wall) : null) || await wallpaper(img), `paw-in-time-${p.code}-wallpaper.jpg`);
    link("#dl-avatar", await avatar(img, rv && rv.code === p.code ? rv.focal : null), `paw-in-time-${p.code}-profile.jpg`);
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
async function openGift(session) {
  const sec = $("#received"); sec.hidden = false; sec.scrollIntoView({ block: "start" });
  try {
    const g = await (await fetch(`${ORDER_API}/lis/gift-info?session=${encodeURIComponent(session)}`)).json();
    if (!g.code) throw new Error(g.error || "We could not find this gift.");
    $("#rcv-code").textContent = g.code; $("#rcv-note").textContent = g.note ? `“${g.note}”` : "";
    const blob = await fetchPicture(`${ORDER_API}/lis/gift?session=${encodeURIComponent(session)}`);
    const img = await createImageBitmap(blob);
    $("#rcv-img").src = URL.createObjectURL(blob); $("#rcv-img").hidden = false;
    link("#rcv-full", blob, `paw-in-time-${g.code}.jpg`);
    link("#rcv-wall", await wallpaper(img), `paw-in-time-${g.code}-wallpaper.jpg`);
    link("#rcv-avatar", await avatar(img, null), `paw-in-time-${g.code}-profile.jpg`);
    $("#rcv-status").textContent = "Keep your copy: this link stops working after 30 days, and the picture is then deleted.";
  } catch (err) { $("#rcv-status").textContent = err.message; }
}
function link(sel, blob, name) { const a = $(sel); a.href = URL.createObjectURL(blob); a.download = name; a.hidden = false; }
const HAPPY = ["The day they arrived", "An adventure", "Their birthday", "A funny moment"];
function shareWords() {   // gentle when it is a remembrance; never cheerful by default when it is not clear
  const n = last.name || "them", k = (last.kindLabel || "").trim();
  if (/^Remembering/.test(k)) return { gentle: true, headline: `Remembering ${n}`, sub: "Their paw, drawn from a memory.", line: "<strong>Share their paw, if you would like to.</strong> A small copy is free. Your words stay private." };
  if (HAPPY.includes(k)) return { headline: `Guess what ${n} did`, sub: "Their paw, drawn from one moment.", line: "<strong>Share their paw free.</strong> A small copy for your friends to guess the moment. Your words stay private." };
  return { headline: `A moment with ${n}`, sub: "Their paw, drawn from one moment.", line: "<strong>Share their paw free.</strong> A small copy for your friends. Your words stay private." };
}
// ---------------- the free share card (Spread Layer 1.0, 30 Dec 2026) ----------------
// Drawn on this device from last.clean (never #pic), at most 900 pixels wide, with the web address on the
// picture's own bottom edge. It carries the picture and the headline only: never the words. The link shared
// is plain alpha333.org/paw/?ref=share&from=paw (no partner tag, no name). Counts are fixed words only.
function showShare() { $("#share-line").innerHTML = shareWords().line; $("#share-fallback").hidden = true; $("#share-copy").textContent = "Copy link"; $("#mood-share").hidden = false; }
$("#mood-share-btn").addEventListener("click", async () => {
  const S = window.lisSpread; if (!last || !S) return;
  const w = shareWords();
  const blob = await S.card(last.clean, { headline: w.headline, sub: w.sub, footer: w.gentle ? "Paw in Time · alpha333.org/paw" : "Paw in Time · make yours free at alpha333.org/paw", address: "alpha333.org/paw" });
  S.count("paw-share-card");
  const out = await S.share(blob, "paw-in-time.jpg", w.headline, "paw", !!w.gentle);
  if (out === "shared") S.count("paw-share-sent");
  if (out === "fallback") { link("#share-save", blob, "paw-in-time.jpg"); $("#share-fallback").hidden = false; }
});
$("#share-save").addEventListener("click", () => window.lisSpread && lisSpread.count("paw-card-saved"));
$("#share-copy").addEventListener("click", async () => {
  if (!window.lisSpread) return;
  const url = lisSpread.shareLink("paw");
  try { await navigator.clipboard.writeText(url); $("#share-copy").textContent = "Link copied"; } catch (e) { prompt("Copy this link:", url); }
  lisSpread.count("paw-link-copied");
});
$("#make-another").addEventListener("click", () => window.lisSpread && lisSpread.count("paw-kept-make-another"));
function countPurchase(p, session) {   // one count per order (checkout session) on this device; product words only (Stripe stays the record of sales)
  try { const k = "lis-counted-" + session; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) { }
  const kind = p.product === "download" ? "keep" : p.product === "gift" ? "gift-digital" : (p.gift ? "gift-print-" : "print-") + p.product;
  if (window.lisSpread) lisSpread.count("paw-buy-" + kind);
}

function canvasOf(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
const blobOf = c => new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
// The artwork inside the mount (the renderer's window: 4.5% border, 11.5% footer, as fractions of the height).
const art = img => { const u = img.height, b = 0.045 * u; return { x: b, y: b, w: img.width - 2 * b, h: img.height - b - 0.115 * u }; };
function backdrop(g, img, a, W, H) {
  g.fillStyle = "#efe9dd"; g.fillRect(0, 0, W, H);
  const s = Math.max(W / a.w, H / a.h) * 1.15, dw = a.w * s, dh = a.h * s;
  const big = canvasOf(W, H), soft = canvasOf(W, H); big.getContext("2d").drawImage(img, a.x, a.y, a.w, a.h, (W - dw) / 2, (H - dh) / 2, dw, dh);
  blurInto(soft, big, W / 22);   // our own blur: iPhones have no canvas filter
  g.globalAlpha = 0.55; g.drawImage(soft, 0, 0); g.globalAlpha = 1;
  g.fillStyle = "rgba(245,240,230,0.35)"; g.fillRect(0, 0, W, H);
}
async function wallpaper(img) {
  const W = 1290, H = 2796, c = canvasOf(W, H), g = c.getContext("2d"), a = art(img);
  backdrop(g, img, a, W, H);
  const pw = W * 0.92, ph = pw * img.height / img.width, py = H * 0.56 - ph / 2;
  g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.drawImage(img, (W - pw) / 2, py, pw, ph); g.shadowColor = "transparent";
  return blobOf(c);
}
async function tallWallpaper(w) {   // the same paw drawn on a tall mount for a phone screen
  try { return (await draw({ ...w, size: [600, 1300], scale: 2.15 }, { jpeg: true }).done).blob; } catch (e) { return null; }
}
async function avatar(img, focal) {
  const S = 1080, c = canvasOf(S, S), g = c.getContext("2d"), a = art(img), side = Math.min(a.w, a.h);
  const cx = focal ? focal[0] * img.width : a.x + a.w / 2;
  const sx = Math.min(Math.max(cx - side / 2, a.x), a.x + a.w - side);
  g.drawImage(img, sx, a.y, side, side, 0, 0, S, S);
  return blobOf(c);
}
async function revealCard(img, rv) {   // the fingerprint card: the paw with the owner's words underneath, made here and never sent
  const W = 1600, pic = Math.round(W * img.height / img.width), m = canvasOf(1, 1).getContext("2d");
  m.font = "italic 40px Georgia, serif";
  const lines = []; let line = "";
  for (const w of `“${rv.words}”`.split(" ")) { const t = line ? line + " " + w : w; if (m.measureText(t).width > W - 160 && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  const H = pic + 60 + lines.length * 54 + 90, c = canvasOf(W, H), g = c.getContext("2d");
  g.fillStyle = "#f5f0e6"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, pic);
  g.fillStyle = "#14213d"; g.font = "italic 40px Georgia, serif"; g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, 80, pic + 50 + i * 54));
  g.font = "22px Georgia, serif"; g.fillStyle = "#b8913b"; g.fillText(`Paw in Time · ${rv.code} · Made at alpha333.org/paw`, 80, H - 60);
  return blobOf(c);
}

// ---------------- print a paw you downloaded ----------------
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
function readMark(img) {   // sample the 10 x 10 corner Moment Mark. Paw pictures are square: virtual size 1200 x 1200.
  const V = 1200, s = img.width / V, mn = V, ms = Math.trunc(mn * 0.055), cl = ms / MARK_N, mx0 = V - Math.trunc(mn * 0.035) - ms, my0 = V - Math.trunc(mn * 0.035) - ms;
  const c = canvasOf(Math.ceil(ms * s) + 4, Math.ceil(ms * s) + 4), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, mx0 * s, my0 * s, c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, m = [];
  for (let r = 0; r < MARK_N; r++) { const row = []; for (let k = 0; k < MARK_N; k++) {
    const x = Math.round((k + 0.45) * cl * s), y = Math.round((r + 0.45) * cl * s), i = (y * c.width + x) * 4;
    row.push((d[i] + d[i + 1] + d[i + 2]) / 3 < 110 ? 1 : 0); } m.push(row); }
  return markDecode(m);
}
// A picture bought earlier is square, and the paper is portrait. Rather than let the printer crop it or
// band it, set it on a portrait sheet of its own mount colour, centred, with even margins: a mount, not a
// mistake. The picture itself is untouched, so the code and the mark still read.
async function toPrintSheet(file) {
  try {
    const img = await createImageBitmap(file);
    const W = 2976, H = 4209;
    const c = canvasOf(W, H), g = c.getContext("2d");
    const probe = canvasOf(1, 1), pg = probe.getContext("2d", { willReadFrequently: true });
    pg.drawImage(img, 2, 2, 1, 1, 0, 0, 1, 1);               // the mount colour, read from its own corner
    const [r, gr, b] = pg.getImageData(0, 0, 1, 1).data;
    g.fillStyle = `rgb(${r},${gr},${b})`; g.fillRect(0, 0, W, H);
    const k = Math.min(W / img.width, H / img.height) * 0.96, dw = img.width * k, dh = img.height * k;
    g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return await toJpeg(c);
  } catch (e) { return file; }   // if anything fails, send what they uploaded rather than nothing
}
document.querySelectorAll("[data-later]").forEach(b => b.addEventListener("click", async () => {
  if (!laterFile) return;
  if (!LIVE) { $("#later-status").textContent = "Printing opens when Paw in Time launches."; return; }
  b.disabled = true; $("#later-status").textContent = "Opening secure checkout…";
  try { await checkout(b.dataset.later, await toPrintSheet(laterFile), { code: laterCode }); }
  catch (err) { $("#later-status").textContent = err.message; b.disabled = false; }
}));
const paidSession = new URLSearchParams(location.search).get("paid");
if (paidSession) afterCheckout(paidSession);
const giftSession = new URLSearchParams(location.search).get("gift");
if (giftSession) openGift(giftSession);
if (window.lisSpread && !paidSession && !giftSession) lisSpread.arrival("paw", "Someone shared their pet's paw with you. Make one for yours, free.");

// full screen view (seeing it is free; the file itself is what is bought)
$("#full").addEventListener("click", async () => {
  const w = $(".pic-wrap");
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await (w.requestFullscreen || w.webkitRequestFullscreen).call(w); }
  catch (e) { w.classList.toggle("big"); }
});
$(".pic-wrap").addEventListener("click", e => { const w = e.currentTarget; if (w.classList.contains("big")) w.classList.remove("big"); });
setTimeout(() => { const k = document.querySelector(".kit"); if (k && !k.querySelector("form")) k.querySelector(".kit-fallback").hidden = false; }, 4000);

buildSliders();
showPicked();
