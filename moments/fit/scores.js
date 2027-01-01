/**
 * Starting scores for each moment type, plus a small word list.
 * There is no language model here. The words only nudge the starting scores.
 */
import { DIMS } from "./core.js";

export const DEFAULTS = {
  argument: { intensity: 85, warmth: 22, tension: 90, resolution: 18, energy: 74, span: 12 },
  reconciliation: { intensity: 58, warmth: 84, tension: 28, resolution: 86, energy: 46, span: 30 },
  holiday: { intensity: 55, warmth: 90, tension: 12, resolution: 72, energy: 70, span: 62 },
  anniversary: { intensity: 52, warmth: 82, tension: 14, resolution: 84, energy: 40, span: 48 },
  new_baby: { intensity: 72, warmth: 88, tension: 24, resolution: 58, energy: 48, span: 28 },
  loss: { intensity: 70, warmth: 24, tension: 36, resolution: 16, energy: 18, span: 34 },
  new_job: { intensity: 76, warmth: 48, tension: 50, resolution: 42, energy: 84, span: 32 },
  moving_home: { intensity: 58, warmth: 52, tension: 40, resolution: 36, energy: 72, span: 55 },
  wedding: { intensity: 80, warmth: 90, tension: 18, resolution: 74, energy: 64, span: 42 },
  graduation: { intensity: 78, warmth: 60, tension: 22, resolution: 80, energy: 66, span: 36 },
  milestone: { intensity: 60, warmth: 55, tension: 20, resolution: 82, energy: 48, span: 40 },
  custom: { intensity: 50, warmth: 50, tension: 40, resolution: 50, energy: 50, span: 40 },
  pet: { intensity: 60, warmth: 50, tension: 14, resolution: 70, energy: 72, span: 30 },
};

const RULES = [
  { dim: "intensity", dir: 1, words: ["overwhelm", "intense", "furious", "scream", "crisis", "shatter"] },
  { dim: "intensity", dir: -1, words: ["gentle", "slight", "mild"] },
  { dim: "warmth", dir: 1, words: ["love", "laugh", "warm", "hug", "together", "kind", "smile", "held"] },
  { dim: "warmth", dir: -1, words: ["cold", "bitter", "harsh", "lonely", "alone"] },
  { dim: "tension", dir: 1, words: ["argument", "row", "fight", "angry", "slam", "shout", "conflict", "blame"] },
  { dim: "tension", dir: -1, words: ["calm", "relaxed", "safe"] },
  { dim: "resolution", dir: 1, words: ["sorry", "forgav", "forgiv", "resolved", "agreed", "settled", "laughed"] },
  { dim: "resolution", dir: -1, words: ["unfinished", "unresolved"] },
  { dim: "energy", dir: 1, words: ["danced", "dance", "ran", "rush", "wild", "party", "celebrat"] },
  { dim: "energy", dir: -1, words: ["tired", "heavy", "empty", "still"] },
  { dim: "span", dir: 1, words: ["week", "month", "years", "journey", "across"] },
  { dim: "span", dir: -1, words: ["instant", "brief", "sudden"] },
];

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

const PET_WARM = ["sun", "summer", "fire", "warm", "beach", "play", "birthday", "cuddle", "snuggle", "home",
  "garden", "golden", "ginger", "orange", "cream", "amber", "sand", "laugh", "happy", "party", "holiday"];
const PET_COOL = ["snow", "winter", "rain", "frost", "cold", "night", "dark", "quiet", "goodbye", "gone",
  "miss", "grey", "gray", "silver", "black", "white", "blue", "slate", "storm", "vet", "poorly", "hospital",
  "alone", "empty", "sleet", "wind"];
const LOSS_WARM = ("sun sunny sunshine summer beach holiday holidays laugh laughs laughing laughed laughter smile smiled smiling joke jokes funny fun party "
  + "dancing danced sing singing sang personality character cheeky beer pub pint garden roses flowers baking cake fire love loved loving hug hugs kind warm happy joy adventure football").split(" ");
const LOSS_COOL = "winter cold snow frost rain grey quiet silence silent night hospital miss missing empty alone sea stars".split(" ");
export function suggestScores(type, text) {
  const start = DEFAULTS[type] || DEFAULTS.custom;
  const base = {};
  for (const d of DIMS) base[d] = start[d];
  const bumps = {};
  for (const d of DIMS) bumps[d] = 0;
  const notes = [];
  const seen = new Set();
  const tokens = String(text || "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u201B\u2032]/g, "'")   // a phone's curly apostrophe is the same as a keyboard's
    .toLowerCase()
    .split(/[^a-z0-9']+/);
  const hit = (stem) => tokens.some((w) => w === stem || w.startsWith(stem));
  for (const rule of RULES) {
    for (const word of rule.words) {
      if (!hit(word)) continue;
      const key = `${rule.dim}:${word}:${rule.dir}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const next = bumps[rule.dim] + rule.dir * 8;
      if (Math.abs(next) > 16) continue;
      bumps[rule.dim] = next;
      const verb = rule.dir > 0 ? "raises" : "lowers";
      notes.push(`${word} ${verb} ${rule.dim}`);
    }
  }
  // Pets only. Warmth decides which family of colours the picture is drawn from, so if it never moves,
  // every pet comes out of the same handful of ambers. Here the words set it, the pet's own colour included:
  // a snowy goodbye runs cool, a summer beach runs warm. No other moment type is touched by this.
  if (type === "pet") {
    let w = 0;
    for (const word of PET_WARM) if (hit(word)) w += 9;
    for (const word of PET_COOL) if (hit(word)) w -= 9;
    bumps.warmth += clamp(w, -36, 36);
  }
  // Remembrance started cool and stayed cool whatever was said, so every one looked alike. Someone remembered
  // laughing in the sun is now drawn in warm colours; a quiet winter goodbye stays cool.
  if (type === "loss") {
    let w = 0;
    for (const word of LOSS_WARM) if (tokens.includes(word)) w += 14;
    for (const word of LOSS_COOL) if (tokens.includes(word)) w -= 10;
    bumps.warmth += clamp(w, -20, 50);
    if (w > 0) { bumps.energy += clamp(w, 0, 24); bumps.resolution += clamp(w, 0, 30); }
  }
  const scores = {};
  for (const d of DIMS) scores[d] = clamp(base[d] + bumps[d], 0, 100);
  return { scores, notes, base };
}

export function scoresToUnit(scores) {
  const out = {};
  for (const d of DIMS) out[d] = scores[d] / 100;
  return out;
}
