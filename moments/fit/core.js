// FIT 1.2 core for Life in Shapes, in the browser. A line-for-line port of fit_core.py, fit_core_v12.py,
// fit_features.py and the Moment Mark from fit_art_v12.py. Everything here runs on the device:
// the name, date of birth, account key and words are hashed here and never sent anywhere.
// Output must match the Python reference exactly (codes, print references, marks); see test-core.mjs.

export const FIT_VERSION = "FIT1.2";
export const DIMS = ["intensity", "warmth", "tension", "resolution", "energy", "span"];
export const TYPE_CODES = { argument: "ARG", reconciliation: "REC", holiday: "HOL", anniversary: "ANN",
  new_baby: "NBY", loss: "LOS", new_job: "JOB", moving_home: "MOV", wedding: "WED", graduation: "GRD",
  milestone: "MIL", custom: "CUS",
  pet: "PET" };   // FIT 1.3: Paw in Time. New types are APPENDED to SORTED_CODES below, never sorted in.
export const CODE_TYPES = Object.fromEntries(Object.entries(TYPE_CODES).map(([k, v]) => [v, k]));
const SEP = "\x1f";

// ---------------- normalisation (as Python: NFKC, casefold, quotes and dashes, whitespace) ----------------
const QUOTES = { "‘": "'", "’": "'", "‚": "'", "‛": "'", "′": "'",
  "“": '"', "”": '"', "„": '"', "‟": '"', "″": '"' };
const DASHES = Object.fromEntries([..."‐‑‒–—―−"].map(c => [c, "-"]));
const ws = s => s.replace(/\s+/g, " ").trim();
// Python's str.casefold(): lower case plus the full case folds that differ from lower() for common text.
export const casefold = s => s.toLowerCase().replace(/ß/g, "ss").replace(/ς/g, "σ").replace(/ﬁ/g, "fi").replace(/ﬂ/g, "fl");
export const normName = s => ws(casefold(s.normalize("NFKC")));
export const normDob = s => { const d = s.trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error("date of birth must be YYYY-MM-DD"); return d; };
export const normAccount = s => s.normalize("NFKC").trim();
export const normText = s => ws(casefold([...s.normalize("NFKC")].map(c => QUOTES[c] ?? DASHES[c] ?? c).join("")));

// ---------------- SHA-256 (Web Crypto) ----------------
const enc = new TextEncoder();
export async function sha256hex(str) {
  const b = await crypto.subtle.digest("SHA-256", enc.encode(str));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export async function sha256bytes(str) { return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(str))); }
export const sha = (...parts) => sha256hex(parts.join(SEP));

// Python round(): halves go to the even neighbour.
export function pyRound(x) {
  const f = Math.floor(x), d = x - f;
  if (Math.abs(d - 0.5) < 1e-12) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}
export const quantise = scores => Object.fromEntries(DIMS.map(d => [d, Math.max(0, Math.min(100, pyRound(scores[d] * 100)))]));
export const scoreStr = q => DIMS.map(d => String(q[d]).padStart(3, "0")).join("");

export const personalSignature = (name, dob, account) => sha("FIT-PERSON-1", normName(name), normDob(dob), normAccount(account));

// ---------------- features from the words (fit_features.py) ----------------
const ACCENT_WORDS = {
  rain: "rain raining rainy rained storm stormy drizzle wet puddle puddles umbrella",
  snow: "snow snowing snowy snowed snowman frost frosty ice icy",
  sea: "sea ocean swim swimming swam lake river beach wave waves surf sail sailing harbour coast shore boat cruise cruising ship yacht ferry",
  garden: "garden gardens flower flowers tree trees meadow field fields bloom blossom roses rose leaves forest woods",
  stars: "star stars night midnight moon moonlight fireworks",
  music: "music song songs sang sing singing band concert dance danced dancing guitar piano choir",
  sun: "sun sunny sunshine sunlight",
  birds: "bird birds flew flying fly wings",
};
export const ACCENT_ORDER = Object.keys(ACCENT_WORDS);
const W2A = {};
for (const [k, w] of Object.entries(ACCENT_WORDS)) for (const x of w.split(" ")) if (!(x in W2A)) W2A[x] = k;
const SEASON_WORDS = { spring: "spring easter april may", summer: "summer july august heatwave",
  autumn: "autumn fall october november halloween", winter: "winter christmas december january snow frost" };
const LIGHT_WORDS = { dawn: "dawn sunrise daybreak morning early", evening: "evening sunset dusk twilight",
  night: "night midnight moonlight late stars moon" };
const UNITS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORD_UNITS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 };
const PLURAL_HABIT = new Set(["nights", "mornings", "evenings"]);
const rstripS = w => w.replace(/s+$/, "");

// normText first, so a phone's curly apostrophes and long dashes read the same as a keyboard's (30 Dec 2026).
export const featureWords = text => normText(text || "").replace(/-/g, " ").match(/[a-z0-9']+/g) || [];
// Words after "no", "not", "without" or "never" are left out: "no rain" means no rain (FIT 1.2.1, 18 Dec 2026).
const NEGATORS = new Set(["no", "not", "without", "never", "nor", "zero", "didn't", "wasn't", "weren't", "isn't", "don't", "hardly"]);
const FILLERS = new Set(["a", "an", "any", "the", "more", "much", "single", "one", "even", "of", "bit", "drop", "sign"]);
export function keptWords(ws) {
  const out = []; let skip = 0;
  for (const w of ws) {
    if (NEGATORS.has(w)) { skip = 1; continue; }
    if (skip && FILLERS.has(w)) continue;
    if (skip) { skip = 0; out.push(null); continue; }   // null marks a word that was left out
    out.push(w);
  }
  return out;
}
const leftOut = ws => { const out = []; let skip = 0; for (const w of ws) { if (NEGATORS.has(w)) { skip = 1; continue; } if (skip && FILLERS.has(w)) continue; if (skip) { out.push(w); skip = 0; } } return out; };
const tens = w => TENS[w] || (w.endsWith("ieth") && TENS[w.slice(0, -4) + "y"]) || 0;
const unit = w => UNITS[w] || ORD_UNITS[w] || (w.endsWith("th") && UNITS[w.slice(0, -2)]) || 0;
export function firstCount(words) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const m = w.match(/^(\d{1,2})(st|nd|rd|th|s)?$/);
    if (m && +m[1] >= 2 && +m[1] <= 99) return +m[1];
    const t = tens(w);
    if (t) { const u = i + 1 < words.length ? unit(words[i + 1]) : 0; return t + (u > 0 && u < 10 ? u : 0); }
    const u = unit(w);
    if (u >= 3 || w === "two") return u;
  }
  return 0;
}
// "fall" is the season only after in / the / last / this: not "snow fall", "fall asleep" or "had a fall" (1 Jan 2027)
const noFall = ws => ws.filter((w, i) => w !== "fall" || ["in", "the", "last", "this", "every"].includes(ws[i - 1]));
function pick(words, table) {
  for (const w of words) {
    if (PLURAL_HABIT.has(w)) continue;
    for (const [k, list] of Object.entries(table)) { const l = list.split(" "); if (l.includes(w) || l.includes(rstripS(w))) return k; }
  }
  return null;
}
export function seasonOfDate(date) {
  const m = +date.slice(5, 7);
  return [3, 4, 5].includes(m) ? "spring" : [6, 7, 8].includes(m) ? "summer" : [9, 10, 11].includes(m) ? "autumn" : "winter";
}
export function features(text, date) {
  const all = featureWords(text), ws_ = keptWords(all).filter(Boolean); const acc = [];
  for (const w of ws_) {
    if (PLURAL_HABIT.has(w)) continue;
    const k = W2A[w] || W2A[rstripS(w)];
    if (k && !acc.includes(k)) acc.push(k);
  }
  const first3 = acc.slice(0, 3);
  return { accents: ACCENT_ORDER.filter(a => first3.includes(a)), count: firstCount(ws_),
    season: pick(noFall(ws_), SEASON_WORDS) || seasonOfDate(date), light: pick(ws_, LIGHT_WORDS) || "day" };
}
// What the picture took from the words, shown under the text box so a misspelt or left-out word is easy to spot.
export function wordReport(text) {
  const all = featureWords(text), kept = noFall(keptWords(all).filter(Boolean)), used = [], seen = new Set();
  const NAMES = { rain: "rain", snow: "snow", sea: "sea", garden: "garden", stars: "night sky", music: "music", sun: "sun", birds: "birds" };
  for (const w of kept) {
    if (PLURAL_HABIT.has(w)) continue;
    const k = W2A[w] || W2A[rstripS(w)];
    if (k && !seen.has(w)) { seen.add(w); used.push(w === NAMES[k] ? w : `${w} (${NAMES[k]})`); continue; }
    for (const [name, tbl] of [["season", SEASON_WORDS], ["light", LIGHT_WORDS]]) for (const [kk, list] of Object.entries(tbl)) {
      if (!seen.has(w) && (list.split(" ").includes(w) || list.split(" ").includes(rstripS(w)))) { seen.add(w); used.push(w === kk ? w : `${w} (${kk})`); }
    }
  }
  const n = firstCount(kept); if (n) used.push(`${n} (a count)`);
  return { used, left: leftOut(all) };
}
const SEASON_CODE = { spring: "P", summer: "U", autumn: "A", winter: "W" };
const LIGHT_CODE = { dawn: "D", day: "Y", evening: "E", night: "N" };
export function toToken(f) {
  let bits = 0; for (const a of f.accents) bits |= 1 << ACCENT_ORDER.indexOf(a);
  return `A${bits.toString(16).toUpperCase().padStart(2, "0")}N${String(f.count).padStart(2, "0")}S${SEASON_CODE[f.season]}L${LIGHT_CODE[f.light]}`;
}
export function fromToken(t) {
  const m = t.match(/^A([0-9A-F]{2})N(\d{2})S([PUAW])L([DYEN])$/); const bits = parseInt(m[1], 16);
  const inv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
  return { accents: ACCENT_ORDER.filter((a, i) => bits >> i & 1), count: +m[2], season: inv(SEASON_CODE)[m[3]], light: inv(LIGHT_CODE)[m[4]] };
}

// ---------------- the FIT pipeline ----------------
export async function computeFit(person, text, mtype, date, scores) {
  const psig = await personalSignature(person.name, person.dob, person.account_id);
  const th = await sha("FIT-TEXT-1", normText(text));
  const q = quantise(scores), t = TYPE_CODES[mtype];
  const master = await sha(FIT_VERSION, psig, th, date, t, scoreStr(q));
  const code = `FIT-${t}-${master.slice(0, 4).toUpperCase()}-${master.slice(4, 8).toUpperCase()}-${master.slice(8, 12).toUpperCase()}`;
  const feat = features(text, date);
  const print_reference = `LIS12-${t}-${date.replace(/-/g, "")}-${scoreStr(q)}-${master}-${toToken(feat)}`;
  return { version: FIT_VERSION, master_seed: master, code, print_reference, quantised: q, type: mtype, date, features: feat };
}

// ---------------- SplitMix64 (exactly as Python, with BigInt) ----------------
const M64 = (1n << 64n) - 1n;
export class SplitMix64 {
  constructor(seed) { this.s = BigInt.asUintN(64, BigInt(seed)); }
  next() {
    this.s = (this.s + 0x9E3779B97F4A7C15n) & M64; let z = this.s;
    z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64;
    z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64;
    return z ^ (z >> 31n);
  }
  u() { return Number(this.next() >> 11n) / 9007199254740992; }
  r(a, b) { return a + (b - a) * this.u(); }
  pick(seq) { return seq[Math.floor(this.u() * seq.length)]; }
  shuffled(seq) { const a = [...seq]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
}

// ---------------- Moment Mark (10 x 10, carries the code) ----------------
export const MARK_N = 10;
const FINDERS = [[0, 0], [0, 7], [7, 0]];
function crc8(bits) {
  let c = 0;
  for (const b of bits) { c ^= b << 7; c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xFF : (c << 1) & 0xFF; }
  return [...Array(8)].map((_, i) => (c >> (7 - i)) & 1);
}
function dataCells() {
  const cells = [];
  for (let r = 0; r < MARK_N; r++) for (let c = 0; c < MARK_N; c++) {
    if (FINDERS.some(([fr, fc]) => fr <= r && r < fr + 3 && fc <= c && c < fc + 3)) continue;
    cells.push([r, c]);
  }
  return cells;
}
// The Moment Mark stores a type as its INDEX in this list (4 bits, up to 16 types). The first 12 are the
// FIT 1.2 originals in sorted order and must NEVER move or be re-sorted, or every mark already printed on a
// sold picture would decode to the wrong code. New types are appended at the end only (FIT 1.3: PET).
const SORTED_CODES = ["ANN", "ARG", "CUS", "GRD", "HOL", "JOB", "LOS", "MIL", "MOV", "NBY", "REC", "WED", "PET"];
export async function markMatrix(code) {
  const [, t, a, b, c] = code.split("-");
  const v = BigInt("0x" + a + b + c); const ti = SORTED_CODES.indexOf(t);
  let bits = [...Array(48)].map((_, i) => Number((v >> BigInt(47 - i)) & 1n)).concat([...Array(4)].map((_, i) => (ti >> (3 - i)) & 1));
  bits = bits.concat(crc8(bits));
  const filler = await sha256bytes(code);
  const need = 73 - bits.length;
  for (let i = 0; i < need; i++) bits.push((filler[i >> 3] >> (7 - (i % 8))) & 1);
  const m = [...Array(MARK_N)].map(() => Array(MARK_N).fill(0));
  for (const [fr, fc] of FINDERS) for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) m[fr + r][fc + c2] = 1;
  dataCells().forEach(([r, c2], i) => { m[r][c2] = bits[i]; });
  return m;
}
export function markDecode(m) {
  const bits = dataCells().map(([r, c]) => m[r][c]);
  const crc = crc8(bits.slice(0, 52));
  if (crc.some((x, i) => x !== bits[52 + i])) return null;
  const v = BigInt("0b" + bits.slice(0, 48).join("")); const ti = parseInt(bits.slice(48, 52).join(""), 2);
  const h = v.toString(16).toUpperCase().padStart(12, "0");
  return `FIT-${SORTED_CODES[ti]}-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8)}`;
}
