// Life in Shapes page: everything happens in this browser. Name, date of birth, account key and words never leave it.
import { computeFit, DIMS } from "./fit/core.js";
import { renderFromSeed } from "./fit/render.js";
import { suggestScores } from "./fit/scores.js";

const $ = s => document.querySelector(s);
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
    window.__lisLast = { code: f.code, print_reference: f.print_reference };   // what an order would carry: no name, no date of birth, no words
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
document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => { $("#buy-note").hidden = false; }));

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
