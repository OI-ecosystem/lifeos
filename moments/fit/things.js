// FIT 1.6 (1 Jan 2027). Life in Shapes: more of what people write becomes part of the picture, and two people are
// never given the same scene. Three parts, all worked out from the words and the fingerprint, nothing left to chance:
//   1. things: a beer, a chair, a bicycle... drawn as plain geometry, up to three in a picture
//   2. settings: the big quiet shapes behind the moment
//   3. more than one way to draw a remembrance and a holiday
import { mix, rgb, WHITE, mul, sub } from "./gfx.js";
import { featureWords, keptWords } from "./core.js";
import { stroke, rotRect, half } from "./motifs.js";
const PI = Math.PI, cos = Math.cos, sin = Math.sin, int = Math.trunc;
const el = (m, x, y, r, ry = null, o = {}) => { ry = ry === null ? r : ry; return m.ellipse([x - r, y - ry, x + r, y + ry], o); };

const THING_WORDS = {
  glass: ["a drink", "beer pint lager ale cider wine champagne prosecco cocktail whisky whiskey gin rum drinks pub cheers"],
  cup: ["a cup", "tea coffee mug cuppa teapot kettle flask cocoa"],
  chair: ["a chair", "chair armchair sofa settee bench rocker stool"],
  book: ["a book", "book books read reading story stories library poem poems poetry novel"],
  ball: ["a ball", "football ball rugby cricket tennis golf goal pitch snooker"],
  car: ["a car", "car drive driving drove van lorry truck taxi"],
  motorbike: ["two wheels", "motorbike motorcycle harley vespa"],
  bicycle: ["a bicycle", "bike bicycle cycling cycled cycle tricycle"],
  scooter: ["a scooter", "scooter"],
  boat: ["a boat", "boat sailing sailed sail ship cruise ferry yacht canoe kayak"],
  train: ["a train", "train railway station tram"],
  plane: ["a plane", "plane flight airport pilot aeroplane"],
  paw: ["a pet", "dog cat puppy kitten dogs cats"],
  cake: ["a cake", "cake candle icing baking baked"],
  balloon: ["a balloon", "balloon party"],
  fire: ["a fire", "fire bonfire fireplace campfire hearth fireside"],
  hill: ["hills", "mountain hill climbed climbing climb hike hiking peak hills skiing"],
  tent: ["a tent", "tent camping camped campsite"],
  home: ["a home", "house home cottage farm"],
  table: ["a table", "table dinner lunch breakfast supper meal restaurant cafe picnic pizza chips"],
  fish: ["a fish", "fish fishing angling"],
  hat: ["a hat", "hat cap"],
  letter: ["a letter", "letter letters postcard envelope"],
  clock: ["a clock", "clock waiting waited"],
  tools: ["tools", "tools workshop toolbox hammer allotment digging"],
  camera: ["a camera", "photo photos camera photograph"],
  tall: ["someone tall", "tall giant towering"],
  church: ["a church", "church chapel cathedral vicar"],
  guitar: ["a guitar", "guitar banjo ukulele violin cello"],
  piano: ["a piano", "piano keyboard organ"],
  radio: ["a radio", "radio wireless record records vinyl"],
  phone: ["a phone", "phone phoned rang call called telephone"],
  mobile: ["their phone", "mobile iphone android texted texting text selfie selfies whatsapp facetime video"],
  tablet: ["a tablet", "ipad tablet kindle"],
  heart: ["a heart", "love loved loving adored kiss kissed kisses proposed engaged valentine valentines sweetheart"],
  flower: ["a flower", "flower flowers rose roses bouquet tulip tulips daffodil daffodils sunflower sunflowers daisy daisies poppy poppies lavender"],
  gift: ["a present", "present presents gift gifts wrapped birthday"],
  fir: ["a Christmas tree", "christmas xmas tinsel"],
  desk: ["a desk", "desk office interview"],
  laptop: ["a computer", "laptop computer computers pc mac coding gaming zoom email emails"],
  city: ["a city", "city york london manchester skyline skyscraper skyscrapers chicago tokyo"],
  bed: ["a bed", "bed pillow duvet pyjamas"],
  key: ["a key", "key keys"],
  nurse: ["care", "nurse doctor medicine medical midwife carer paramedic"],
  bag: ["a suitcase", "suitcase suitcases packed packing luggage rucksack backpack backpacking"],
  umbrella: ["an umbrella", "umbrella drenched soaked"],
  icecream: ["an ice cream", "icecream gelato cornet"],
  castle: ["a sandcastle", "sandcastle sandcastles bucket spade castle"],
  horse: ["a horse", "horse horses pony riding rode"],
  medal: ["a medal", "medal won winner winning champion champions trophy marathon race prize award"],
  boot: ["boots", "boot boots walking walked walk walks trainers wellies running"],
  wool: ["knitting", "knitting knitted knit wool crochet sewing sewed"],
  game: ["a game", "cards dominoes chess bingo scrabble dice"],
  bread: ["bread", "toast bread sandwich sandwiches loaf bacon"],
  pan: ["cooking", "cook cooked cooking kitchen chef stew curry roast"],
  moon: ["the moon", "moon moonlight midnight"],
  tele: ["the telly", "telly television tv film films cinema movie movies"],
  pram: ["a pram", "pram buggy pushchair twins newborn"],
  dress: ["a dress", "dress gown bride"],
  wheel: ["the fair", "fairground carousel funfair"],
  glasses: ["glasses", "glasses spectacles"],
  pipe: ["a pipe", "pipe"],
  plant: ["something growing", "gardening vegetables tomatoes greenhouse"],
  paint: ["painting", "painting painted paint artist drawing"],
  people: ["the people in it", "family friends friend mate mates everyone together children kids grandchildren guests"],
  laugh: ["laughter", "laugh laughed laughing laughter smile smiled smiling funny joke jokes joking personality fun giggle giggling grin"],
};
const W2T = {}; for (const [k, [, ws]] of Object.entries(THING_WORDS)) for (const w of ws.split(" ")) if (!(w in W2T)) W2T[w] = k;
const find = w => W2T[w] || W2T[w.replace(/s$/, "")];
// Some words change what another word means. Nobody wants a cheerful little car beside a crash, or a pint beside a drink problem.
const HARD = [["crash crashed accident collision killed drowned drowning", "car motorbike train plane boat fire horse castle"], ["attack", "heart"], ["cancer stroke", "bed phone"], ["alcoholic alcoholism addict addiction rehab drank", "glass"], ["ambulance hospital hospice", "car"]];
function found(text, type) {
  const ws = keptWords(featureWords(text || "")).filter(Boolean), no = new Set(), out = [];
  for (const [when, drop] of HARD) if (ws.some(w => when.split(" ").includes(w))) drop.split(" ").forEach(t => no.add(t));
  if (type === "loss") ["pram", "bed", "gift", "phone", "medal"].forEach(t => no.add(t));   // never a pram or a bed beside a loss
  if (type === "moving_home") no.add("home"); if (type === "graduation") no.add("hat"); if (type === "anniversary" || type === "wedding") no.add("heart");   // the main picture already says it
  if (/\bice creams?\b/i.test(text)) out.push(["icecream", "ice cream"]);
  for (const w of ws) { const t = find(w); if (t && !no.has(t) && !out.some(o => o[0] === t)) out.push([t, w]); }
  const vague = o => ["people", "heart", "laugh"].includes(o[0]);   // a guitar says more about someone than a heart does
  return out.filter(o => !vague(o)).concat(out.filter(vague)).slice(0, 4);
}
export const thingsOf = (text, type) => found(text, type).map(f => f[0]);
// for the line under the text box: their own word, and what it became when that is not obvious
export const thingNames = Object.fromEntries(Object.entries(THING_WORDS).map(([k, [n]]) => [k, n]));
export const hasWord = (text, list) => { const s = new Set(list.split(" ")); return keptWords(featureWords(text || "")).filter(Boolean).some(w => s.has(w)); };

// One thing, about 2r across, centred on (x, y).
function drawOne(C, t, x, y, r, p) {
  // Vehicles are never drawn as pictures of vehicles (1 Jan 2027). They dissolve into their geometry, the parts
  // drifted apart: two rings and a gold diagonal that are only a bicycle to the person who wrote the words.
  const dv = p.vr ? k => p.vr.r(-k, k) : () => 0;
  const { solid, cols, ink, gold, ground, ss, a, b, d } = p, lw = Math.max(1.5, r * 0.035), pale = mix(ground, WHITE, 0.55), dark = mix(ink, b, 0.25);
  const P = pts => C.mask().polygon(pts.map(([u, v]) => [x + u * r, y + v * r]));
  const B = (x0, y0, x1, y1) => C.mask().rectangle([x + x0 * r, y + y0 * r, x + x1 * r, y + y1 * r]);
  const E = (u, v, s, q = null, o) => el(C.mask(), x + u * r, y + v * r, s * r, q === null ? null : q * r, o);
  const ln = (pts, col = ink, w = 1, al = 0.8) => C.paint(C.mask().line(pts.map(([u, v]) => [x + u * r, y + v * r]), Math.max(1.5, lw * w), "curve"), col, al);
  const ring = (u, v, s, w, col, al = 0.95) => C.paint(E(u, v, s, null, { outline: 255, width: Math.max(2, w * r) }), col, al);
  if (t === "bicycle") { const s = r * 0.52, w1 = [x - r * 0.62 + dv(0.08) * r, y + r * 0.30 + dv(0.06) * r], w2 = [x + r * 0.66 + dv(0.08) * r, y + r * 0.24 + dv(0.06) * r];
    ring(...[(w1[0] - x) / r, (w1[1] - y) / r], 0.52, 0.055, a, 0.95); ring(...[(w2[0] - x) / r, (w2[1] - y) / r], 0.44, 0.05, mix(a, dark, 0.3), 0.9);
    C.paint(rotRect(C.mask(), x + dv(0.1) * r, y - r * 0.22 + dv(0.08) * r, r * 0.78, r * 0.055, -0.45 + dv(0.12)), gold, 0.95);
    solid(P([[-0.14 + dv(0.08), -0.62], [0.16 + dv(0.08), -0.62], [0.02 + dv(0.08), -0.34]]), b); C.paint(E(0.45 + dv(0.1), -0.72 + dv(0.06), 0.1, 0.05), dark, 0.9); }
  else if (t === "car") { solid(rotRect(C.mask(), x + dv(0.06) * r, y - r * 0.05, r * 0.85, r * 0.22, dv(0.05)), a);
    solid(mul(E(-0.2 + dv(0.12), -0.42 + dv(0.06), 0.4, 0.34), B(-1, -1, 1, -0.2)), mix(a, pale, 0.35));
    C.paint(E(-0.5 + dv(0.08), 0.5 + dv(0.05), 0.2), dark, 0.95); C.paint(E(0.56 + dv(0.14), 0.54 + dv(0.05), 0.2), dark, 0.95); C.paint(E(0.97, 0.02, 0.07), gold, 1); }
  else if (t === "motorbike") { ring(-0.72 + dv(0.06), 0.34 + dv(0.05), 0.5, 0.1, dark, 0.95); ring(0.74 + dv(0.06), 0.3 + dv(0.05), 0.42, 0.09, mix(dark, a, 0.4), 0.95);
    solid(rotRect(C.mask(), x + dv(0.08) * r, y + r * 0.02, r * 0.66, r * 0.17, -0.12 + dv(0.06)), a);
    C.paint(stroke(C.mask(), x + r * 0.5, y - r * 0.18, r * 0.42, r * 0.38, -2.9, -0.9, r * 0.055, { caps: true }), gold, 0.95);
    C.paint(E(-0.06 + dv(0.06), -0.42 + dv(0.05), 0.17, 0.1), mix(a, ink, 0.3), 0.9); }
  else if (t === "scooter") { ring(-0.55 + dv(0.06), 0.6, 0.3, 0.07, a, 0.95); ring(0.6 + dv(0.06), 0.62, 0.26, 0.06, mix(a, dark, 0.3), 0.95);
    solid(rotRect(C.mask(), x + dv(0.05) * r, y + r * 0.42, r * 0.5, r * 0.07, dv(0.04)), dark);
    C.paint(rotRect(C.mask(), x + r * 0.5 + dv(0.06) * r, y - r * 0.12, r * 0.07, r * 0.62, 0.12 + dv(0.05)), a, 0.95); solid(rotRect(C.mask(), x + r * 0.44, y - r * 0.72, r * 0.26, r * 0.06, 0.02), gold); }
  else if (t === "glass") { solid(P([[-0.48, -0.75], [0.48, -0.75], [0.36, 0.9], [-0.36, 0.9]]), mix(pale, d, 0.1), 0.9); solid(P([[-0.44, -0.38], [0.44, -0.38], [0.34, 0.84], [-0.34, 0.84]]), mix(gold, a, 0.2), 0.96);
    solid(E(-0.24, -0.5, 0.2), pale); solid(E(0.08, -0.56, 0.25), pale); solid(E(0.34, -0.48, 0.17), pale); C.paint(B(-0.24, -0.2, -0.14, 0.66), WHITE, 0.4); }
  else if (t === "cup") { ring(0.62, 0.12, 0.3, 0.11, a); solid(mul(E(0, -0.28, 0.66, 1.0), B(-1, -0.28, 1, 1)), a); solid(B(-0.86, 0.74, 0.86, 0.86), dark);
    for (const k of [-0.25, 0.1]) ln([[k, -0.42], [k + 0.12, -0.6], [k - 0.04, -0.78], [k + 0.1, -0.98]], ink, 1, 0.45); }
  else if (t === "chair") { solid(P([[-0.55, -0.95], [-0.25, -0.95], [-0.2, 0.28], [-0.55, 0.28]]), a); solid(B(-0.55, 0.1, 0.62, 0.34), mix(a, ink, 0.2)); solid(B(-0.52, 0.34, -0.42, 0.95), dark); solid(B(0.48, 0.34, 0.58, 0.95), dark); solid(E(-0.4, -0.95, 0.15), gold); }
  else if (t === "book") { solid(P([[-0.95, -0.4], [0, -0.18], [0, 0.62], [-0.95, 0.4]]), a); solid(P([[0.95, -0.4], [0, -0.18], [0, 0.62], [0.95, 0.4]]), mix(pale, a, 0.12)); for (const k of [0, 0.18, 0.36]) ln([[0.14, 0.0 + k], [0.78, -0.16 + k]], ink, 0.8, 0.45); }
  else if (t === "ball") { const m = E(0, 0, 0.72); solid(m, pale); C.paint(mul(m, half(C, x, y, r * 0.72, -0.7)), a, 0.85); ring(0, 0, 0.34, 0.06, ink, 0.6); }
  else if (t === "car") { solid(mul(E(0, -0.02, 0.56, 0.55), B(-1, -1, 1, 0.02)), mix(pale, b, 0.35)); solid(B(-0.98, 0.0, 0.98, 0.4), a); for (const k of [-0.56, 0.56]) { solid(E(k, 0.44, 0.25), dark); C.paint(E(k, 0.44, 0.1), gold, 1); } ln([[0, -0.52], [0, 0.0]]); }
  else if (t === "motorbike") { for (const k of [-0.58, 0.58]) { ring(k, 0.34, 0.42, 0.09, dark); C.paint(E(k, 0.34, 0.08), gold, 1); } solid(mul(E(0, 0.02, 0.5, 0.3), B(-1, -1, 1, 0.12)), a); solid(P([[-0.72, 0.12], [0.72, 0.12], [0.5, 0.34], [-0.5, 0.34]]), a); solid(B(-0.34, -0.42, 0.1, -0.24), dark); ln([[0.32, -0.26], [0.52, -0.6], [0.7, -0.66]], ink, 2.4); ln([[-0.2, -0.24], [-0.38, -0.56], [-0.6, -0.6]], ink, 2.4); }
  else if (t === "bicycle") { for (const k of [-0.58, 0.58]) { ring(k, 0.34, 0.42, 0.075, dark); C.paint(E(k, 0.34, 0.07), gold, 1); } ln([[-0.58, 0.34], [-0.16, -0.28], [0.44, -0.28], [0.58, 0.34], [0.08, 0.34], [-0.16, -0.28]], a, 2.6, 0.95); ln([[-0.58, 0.34], [-0.44, -0.34], [-0.58, -0.4]], a, 2.6, 0.95); ln([[0.44, -0.28], [0.3, -0.56], [0.52, -0.62]], a, 2.6, 0.95); solid(E(-0.5, -0.42, 0.14, 0.05), ink); }
  else if (t === "scooter") { ring(-0.6, 0.5, 0.26, 0.07, dark); ring(0.62, 0.5, 0.26, 0.07, dark); solid(B(-0.4, 0.42, 0.34, 0.56), a); ln([[0.34, 0.49], [0.6, -0.5]], a, 2.8, 0.95); ln([[0.36, -0.66], [0.84, -0.66]], a, 2.8, 0.95); C.paint(E(-0.6, 0.5, 0.06), gold, 1); C.paint(E(0.62, 0.5, 0.06), gold, 1); }
  else if (t === "mobile") { solid(B(-0.34, -0.72, 0.34, 0.72), dark); solid(B(-0.27, -0.58, 0.27, 0.5), mix(pale, b, 0.25)); solid(B(-0.27, -0.58, 0.27, -0.28), a); C.paint(E(0, 0.61, 0.06), pale, 1); C.paint(stroke(C.mask(), x + r * 0.5, y - r * 0.85, r * 0.22, r * 0.22, -2.4, -0.6, r * 0.05, { caps: true }), gold, 0.95); C.paint(stroke(C.mask(), x + r * 0.62, y - r * 0.97, r * 0.38, r * 0.38, -2.4, -0.6, r * 0.05, { caps: true }), gold, 0.7); }
  else if (t === "tablet") { solid(rotRect(C.mask(), x, y, r * 0.78, r * 0.58, 0.12), dark); solid(rotRect(C.mask(), x, y, r * 0.66, r * 0.46, 0.12), mix(pale, b, 0.2)); solid(rotRect(C.mask(), x - r * 0.18, y - r * 0.1, r * 0.26, r * 0.2, 0.12), a); solid(rotRect(C.mask(), x + r * 0.26, y + r * 0.02, r * 0.16, r * 0.26, 0.12), gold); }
  else if (t === "laptop") { solid(P([[-0.62, -0.62], [0.58, -0.62], [0.62, 0.1], [-0.66, 0.1]]), dark); solid(P([[-0.54, -0.52], [0.5, -0.52], [0.54, 0.0], [-0.58, 0.0]]), mix(pale, b, 0.25)); solid(P([[-0.5, -0.46], [0.1, -0.46], [0.1, -0.2], [-0.48, -0.2]]), a); ln([[-0.44, -0.1], [0.42, -0.1]], mix(a, ink, 0.2), 1, 0.7); solid(P([[-0.66, 0.1], [0.62, 0.1], [0.78, 0.4], [-0.82, 0.4]]), mix(dark, pale, 0.3)); solid(B(-0.2, 0.16, 0.18, 0.26), pale); }
  else if (t === "boat") { solid(P([[-0.95, 0.34], [0.95, 0.34], [0.6, 0.8], [-0.66, 0.8]]), a); solid(P([[0.04, -0.98], [0.04, 0.24], [0.78, 0.24]]), pale); solid(P([[-0.06, -0.66], [-0.06, 0.24], [-0.58, 0.24]]), b); ln([[-0.01, -1], [-0.01, 0.34]], ink, 1.4); }
  else if (t === "train") { solid(B(-0.95, -0.36, 0.5, 0.4), a); solid(mul(E(0.5, 0.02, 0.48, 0.38), B(0.5, -1, 1, 1)), a); for (const k of [-0.76, -0.38, 0.0]) solid(B(k, -0.2, k + 0.26, 0.06), pale); for (const k of [-0.62, -0.1, 0.42]) solid(E(k, 0.46, 0.15), dark); ln([[-1, 0.66], [1, 0.66]], ink, 1.3); }
  else if (t === "plane") { solid(P([[-0.95, 0.34], [0.98, -0.5], [0.1, 0.24]]), pale); solid(P([[0.1, 0.24], [0.98, -0.5], [0.26, 0.7]]), a); ln([[-1, 0.8], [-0.5, 0.66], [-0.1, 0.5]], ink, 1, 0.4); }
  else if (t === "paw") { solid(E(0, 0.3, 0.46, 0.38), a); for (const [u, v] of [[-0.56, -0.12], [-0.2, -0.46], [0.2, -0.46], [0.56, -0.12]]) solid(E(u, v, 0.17, 0.22), a); }
  else if (t === "cake") { solid(B(-0.8, 0.2, 0.8, 0.72), a); solid(B(-0.52, -0.22, 0.52, 0.2), mix(pale, a, 0.2)); for (const k of [-0.3, 0, 0.3]) { solid(B(k - 0.04, -0.56, k + 0.04, -0.22), b); C.paint(E(k, -0.68, 0.07, 0.12), gold, 1); } }
  else if (t === "balloon") { solid(E(-0.3, -0.3, 0.36, 0.44), a); solid(E(0.34, -0.46, 0.34, 0.42), gold); ln([[-0.3, 0.14], [-0.1, 0.5], [0, 0.98]], ink, 0.9, 0.6); ln([[0.34, -0.04], [0.16, 0.4], [0, 0.98]], ink, 0.9, 0.6); }
  else if (t === "fire") { solid(P([[-0.5, 0.5], [-0.62, -0.1], [-0.3, 0.06], [0.0, -0.95], [0.32, 0.0], [0.6, -0.2], [0.5, 0.5]]), mix(a, rgb("#c8442f"), 0.5)); solid(P([[-0.24, 0.5], [0.0, -0.28], [0.26, 0.5]]), gold); solid(rotRect(C.mask(), x, y + r * 0.64, r * 0.72, r * 0.08, 0.16), dark); solid(rotRect(C.mask(), x, y + r * 0.64, r * 0.72, r * 0.08, -0.16), dark); }
  else if (t === "hill") { solid(P([[-1, 0.7], [-0.3, -0.5], [0.4, 0.7]]), mix(b, ground, 0.15)); solid(P([[-0.3, 0.7], [0.36, -0.85], [1.05, 0.7]]), a); solid(P([[0.14, -0.33], [0.36, -0.85], [0.6, -0.33], [0.36, -0.48]]), pale); }
  else if (t === "tent") { solid(P([[-0.95, 0.66], [0, -0.7], [0.95, 0.66]]), a); solid(P([[-0.26, 0.66], [0, -0.2], [0.26, 0.66]]), dark); ln([[-1.05, 0.66], [1.05, 0.66]], ink, 1.3); }
  else if (t === "home") { solid(B(-0.6, -0.1, 0.6, 0.8), mix(pale, b, 0.18)); solid(P([[-0.84, -0.08], [0, -0.85], [0.84, -0.08]]), a); solid(B(-0.15, 0.3, 0.15, 0.8), dark); C.paint(B(0.28, 0.1, 0.48, 0.32), gold, 1); }
  else if (t === "table") { solid(B(-0.95, -0.02, 0.95, 0.14), a); solid(B(-0.74, 0.14, -0.62, 0.86), dark); solid(B(0.62, 0.14, 0.74, 0.86), dark); solid(mul(E(-0.2, -0.04, 0.34, 0.26), B(-1, -1, 1, -0.02)), gold); solid(B(0.34, -0.46, 0.5, -0.02), b); }
  else if (t === "fish") { solid(E(-0.14, 0, 0.66, 0.34), a); solid(P([[0.4, 0], [0.95, -0.38], [0.95, 0.38]]), a); C.paint(E(-0.5, -0.08, 0.07), ground, 1); ring(-0.1, 0, 0.18, 0.04, ink, 0.4); }
  else if (t === "hat") { solid(E(0, 0.34, 0.95, 0.2), a); solid(P([[-0.48, 0.3], [-0.4, -0.42], [0.4, -0.42], [0.48, 0.3]]), a); solid(B(-0.47, 0.06, 0.47, 0.24), dark); }
  else if (t === "letter") { solid(B(-0.85, -0.52, 0.85, 0.56), pale); ln([[-0.85, -0.52], [0, 0.14], [0.85, -0.52]], ink, 1.4); solid(E(0, 0.16, 0.15), a); }
  else if (t === "clock") { solid(E(0, 0, 0.78), pale); ring(0, 0, 0.78, 0.1, a); ln([[0, 0], [0, -0.5]], ink, 2); ln([[0, 0], [0.34, 0.2]], ink, 2); C.paint(E(0, 0, 0.07), gold, 1); }
  else if (t === "tools") { solid(rotRect(C.mask(), x + r * 0.05, y + r * 0.12, r * 0.85, r * 0.09, -0.9), mix(gold, ink, 0.25)); solid(rotRect(C.mask(), x + r * 0.5, y - r * 0.56, r * 0.42, r * 0.17, 0.67), a); }
  else if (t === "camera") { solid(B(-0.85, -0.4, 0.85, 0.6), a); solid(B(-0.3, -0.62, 0.3, -0.4), a); solid(E(0, 0.1, 0.36), pale); C.paint(E(0, 0.1, 0.2), dark, 0.95); C.paint(E(0.62, -0.2, 0.07), gold, 1); }
  else if (t === "tall") { solid(B(-0.2, -1.5, 0.2, 1.0), a); solid(E(0, -1.78, 0.25), gold); C.paint(B(-0.2, -1.5, -0.06, 1.0), WHITE, 0.25); for (const k of [-0.62, 0.62]) { solid(B(k - 0.1, 0.35, k + 0.1, 1.0), mix(b, ground, 0.25)); solid(E(k, 0.2, 0.13), mix(b, ground, 0.25)); } }
  else if (t === "church") { solid(B(-0.1, -0.1, 0.85, 0.85), mix(pale, b, 0.2)); solid(P([[-0.2, -0.08], [0.1, -0.42], [0.66, -0.42], [0.95, -0.08]]), a); solid(B(-0.62, -0.3, -0.1, 0.85), mix(pale, b, 0.1)); solid(P([[-0.7, -0.28], [-0.36, -1.05], [-0.02, -0.28]]), a); solid(mul(E(-0.36, 0.5, 0.15, 0.3), B(-1, -1, 1, 0.85)), dark); for (const k of [0.16, 0.5]) solid(B(k, 0.2, k + 0.14, 0.52), gold); }
  else if (t === "guitar") { solid(rotRect(C.mask(), x + r * 0.42, y - r * 0.48, r * 0.55, r * 0.07, -0.85), dark); solid(E(-0.34, 0.42, 0.46), a); solid(E(0.02, 0.02, 0.32), a); C.paint(E(-0.18, 0.2, 0.15), ink, 0.9); ln([[-0.5, 0.55], [0.74, -0.85]], pale, 1, 0.8); solid(rotRect(C.mask(), x + r * 0.78, y - r * 0.9, r * 0.17, r * 0.11, -0.85), gold); }
  else if (t === "piano") { solid(B(-0.9, -0.62, 0.9, 0.06), a); solid(B(-0.98, 0.06, 0.98, 0.34), pale); for (let k = 1; k < 9; k++) C.paint(B(-0.98 + k * 0.218 - 0.05, 0.06, -0.98 + k * 0.218 + 0.05, 0.22), ink, 0.9); for (const k of [-0.9, 0.74]) solid(B(k, 0.34, k + 0.16, 0.9), a); }
  else if (t === "radio") { solid(B(-0.9, -0.35, 0.9, 0.62), a); ln([[0.6, -0.35], [0.9, -1.0]], ink, 1.6); solid(E(-0.42, 0.14, 0.32), pale); ring(-0.42, 0.14, 0.18, 0.04, ink, 0.6); solid(B(0.1, -0.16, 0.74, 0.08), pale); for (const k of [0.24, 0.58]) solid(E(k, 0.36, 0.1), gold); }
  else if (t === "phone") { solid(mul(E(0, 0.15, 0.95, 0.8), B(-1, -0.66, 1, -0.2)), a); solid(P([[-0.5, -0.25], [0.5, -0.25], [0.78, 0.7], [-0.78, 0.7]]), mix(a, pale, 0.25)); solid(E(0, 0.24, 0.3), pale); C.paint(E(0, 0.24, 0.11), dark, 1); }
  else if (t === "heart") { const m = E(-0.37, -0.22, 0.42); E(0, 0, 0); el(m, x + 0.37 * r, y - 0.22 * r, 0.42 * r); m.polygon([[-0.72, 0.02], [0.72, 0.02], [0, 0.86]].map(([u, v]) => [x + u * r, y + v * r])); solid(m, a); C.paint(mul(m, B(0, -1, 1, 1)), mix(a, ink, 0.25), 0.7); }
  else if (t === "flower") { ln([[0, -0.1], [0.05, 0.98]], mix(rgb("#5b7f5e"), ink, 0.2), 2.2, 1); solid(P([[0.03, 0.62], [0.5, 0.24], [0.42, 0.62]]), rgb("#5b7f5e")); for (let k = 0; k < 6; k++) solid(E(0.36 * cos(k * PI / 3), -0.38 + 0.36 * sin(k * PI / 3), 0.23), k % 2 ? a : mix(a, pale, 0.25)); solid(E(0, -0.38, 0.2), gold); }
  else if (t === "gift") { solid(B(-0.7, -0.15, 0.7, 0.8), a); solid(B(-0.8, -0.38, 0.8, -0.1), mix(a, ink, 0.15)); solid(B(-0.12, -0.38, 0.12, 0.8), gold); solid(E(-0.24, -0.56, 0.24, 0.17), gold); solid(E(0.24, -0.56, 0.24, 0.17), gold); }
  else if (t === "fir") { const gr = mix(rgb("#4f6f45"), b, 0.12); solid(B(-0.1, 0.6, 0.1, 0.95), dark); for (let k = 0; k < 3; k++) solid(P([[-0.78 + k * 0.17, 0.66 - k * 0.42], [0, -0.1 - k * 0.38], [0.78 - k * 0.17, 0.66 - k * 0.42]]), gr); for (const [u, v] of [[-0.3, 0.5], [0.25, 0.36], [-0.1, 0.06], [0.16, -0.25]]) C.paint(E(u, v, 0.08), a, 1); solid(E(0, -0.92, 0.12), gold); }
  else if (t === "desk") { solid(B(-0.98, 0.16, 0.98, 0.3), a); solid(B(-0.86, 0.3, -0.74, 0.92), dark); solid(B(0.4, 0.3, 0.86, 0.92), mix(a, ink, 0.2)); solid(B(-0.45, -0.5, 0.35, 0.08), dark); C.paint(B(-0.37, -0.42, 0.27, 0.0), mix(pale, b, 0.2), 1); ln([[0.72, 0.16], [0.72, -0.4], [0.5, -0.6]], ink, 1.8); solid(E(0.48, -0.6, 0.13), gold); }
  else if (t === "city") { [[-0.95, 0.36, 0.3], [-0.62, 1.0, 0.32], [-0.28, 0.66, 0.3], [0.04, 1.45, 0.28], [0.34, 0.85, 0.3], [0.66, 0.5, 0.3]].forEach(([u, h, w], k) => { solid(B(u, 0.8 - h, u + w, 0.8), [a, b, pale, a, gold, b][k]); for (let q = 0; q < h / 0.24 - 1; q++) C.paint(B(u + w * 0.35, 0.72 - h + 0.2 + q * 0.24 - 0.06, u + w * 0.65, 0.72 - h + 0.2 + q * 0.24 + 0.04), k % 2 ? pale : ink, 0.55); }); ln([[0.18, -0.65], [0.18, -1.0]], ink, 1.5); }
  else if (t === "bed") { solid(B(-0.98, -0.45, -0.84, 0.72), dark); solid(B(-0.84, 0.06, 0.95, 0.44), a); solid(E(-0.5, -0.04, 0.3, 0.16), pale); solid(B(0.84, -0.1, 0.96, 0.72), dark); }
  else if (t === "key") { C.shadow(E(-0.5, 0, 0.3), ink, 0.1, r * 0.06, r * 0.03, r * 0.03); ring(-0.5, 0, 0.4, 0.15, gold, 1); solid(B(-0.14, -0.08, 0.92, 0.08), gold); solid(B(0.5, 0.08, 0.62, 0.34), gold); solid(B(0.76, 0.08, 0.88, 0.28), gold); }
  else if (t === "nurse") { solid(E(0, 0, 0.82), pale); solid(B(-0.17, -0.52, 0.17, 0.52), a); solid(B(-0.52, -0.17, 0.52, 0.17), a); }
  else if (t === "bag") { ring(0, -0.5, 0.26, 0.09, dark); solid(B(-0.85, -0.42, 0.85, 0.72), a); for (const k of [-0.5, 0.36]) solid(B(k, -0.42, k + 0.14, 0.72), gold); }
  else if (t === "umbrella") { ln([[0, -0.3], [0, 0.72], [0.12, 0.88], [0.27, 0.76]], ink, 2); const m = mul(E(0, 0.06, 0.92, 0.9), B(-1, -1, 1, 0.06)); solid(m, a); C.paint(mul(m, E(0, 0.06, 0.34, 0.9)), b, 0.85); solid(E(0, -0.88, 0.06), gold); }
  else if (t === "icecream") { solid(P([[-0.4, 0.0], [0.4, 0.0], [0, 1.0]]), mix(gold, pale, 0.2)); solid(E(-0.22, -0.2, 0.34), a); solid(E(0.24, -0.2, 0.34), pale); solid(E(0, -0.6, 0.34), b); }
  else if (t === "castle") { const sd = mix(gold, pale, 0.3); solid(B(-0.9, -0.1, -0.36, 0.72), sd); solid(B(0.36, -0.1, 0.9, 0.72), sd); solid(B(-0.4, -0.42, 0.4, 0.72), mix(sd, ink, 0.07)); for (const u of [-0.9, -0.54, 0.36, 0.72]) solid(B(u, -0.28, u + 0.18, -0.1), sd); for (const u of [-0.4, -0.1, 0.22]) solid(B(u, -0.6, u + 0.18, -0.42), sd); solid(mul(E(0, 0.5, 0.2, 0.34), B(-1, -1, 1, 0.72)), dark); ln([[0, -0.6], [0, -1.05]], ink, 1.3); solid(P([[0, -1.05], [0.36, -0.92], [0, -0.78]]), a); }
  else if (t === "horse") { solid(P([[-0.72, 0.95], [-0.5, -0.2], [-0.12, -0.72], [0.02, -1.0], [0.14, -0.7], [0.72, -0.12], [0.64, 0.16], [0.36, 0.16], [0.06, 0.0], [0.24, 0.95]]), a); C.paint(P([[-0.72, 0.95], [-0.5, -0.2], [-0.12, -0.72], [-0.2, -0.2], [-0.42, 0.95]]), dark, 0.9); C.paint(E(0.14, -0.38, 0.06), ink, 1); }
  else if (t === "medal") { solid(P([[-0.5, -0.95], [-0.14, -0.95], [0.2, 0.0], [-0.1, 0.1]]), a); solid(P([[0.5, -0.95], [0.14, -0.95], [-0.2, 0.0], [0.1, 0.1]]), b); solid(E(0, 0.38, 0.48), gold); ring(0, 0.38, 0.34, 0.05, ink, 0.5); }
  else if (t === "boot") { for (const k of [-0.5, 0.34]) { solid(P([[k - 0.3, -0.5], [k + 0.1, -0.5], [k + 0.12, 0.16], [k + 0.56, 0.34], [k + 0.56, 0.6], [k - 0.3, 0.6]]), k < 0 ? a : mix(a, ink, 0.12)); solid(B(k - 0.32, 0.6, k + 0.58, 0.72), dark); ln([[k - 0.06, -0.25], [k + 0.12, -0.25]], pale, 1.4, 1); ln([[k - 0.06, -0.02], [k + 0.12, -0.02]], pale, 1.4, 1); } }
  else if (t === "wool") { ln([[-0.9, -0.85], [0.5, 0.6]], gold, 3, 1); ln([[0.9, -0.85], [-0.5, 0.6]], gold, 3, 1); solid(E(0, 0.28, 0.62), a); for (const k of [0.24, 0.42]) { C.paint(stroke(C.mask(), x, y + 0.28 * r, k * r, 0.58 * r, -1.5, 1.5, r * 0.04), pale, 0.7); C.paint(stroke(C.mask(), x, y + 0.28 * r, 0.58 * r, k * r, 0.1, 3.0, r * 0.04), pale, 0.6); } }
  else if (t === "game") { solid(rotRect(C.mask(), x - r * 0.32, y, r * 0.38, r * 0.58, -0.22), pale); solid(rotRect(C.mask(), x + r * 0.3, y, r * 0.38, r * 0.58, 0.18), pale); solid(P([[-0.34, -0.26], [-0.12, 0.0], [-0.3, 0.26], [-0.52, 0.02]]), a); solid(E(0.3, 0, 0.2), b); }
  else if (t === "bread") { const m = B(-0.66, -0.2, 0.66, 0.72); el(m, x - 0.34 * r, y - 0.24 * r, 0.42 * r, 0.36 * r); el(m, x + 0.34 * r, y - 0.24 * r, 0.42 * r, 0.36 * r); solid(m, mix(gold, rgb("#7a5234"), 0.25)); C.paint(B(-0.5, -0.2, 0.5, 0.58), mix(pale, gold, 0.2), 0.95); solid(rotRect(C.mask(), x + 0.05 * r, y + 0.12 * r, r * 0.2, r * 0.2, 0.3), gold); }
  else if (t === "pan") { solid(B(-0.68, -0.1, 0.68, 0.62), a); solid(B(-0.8, -0.24, 0.8, -0.08), dark); solid(mul(E(0, -0.24, 0.62, 0.3), B(-1, -1, 1, -0.24)), mix(a, pale, 0.3)); solid(E(0, -0.6, 0.09), gold); for (const k of [-0.95, 0.68]) solid(B(k, 0.08, k + 0.27, 0.2), dark); }
  else if (t === "moon") { solid(sub(E(0, 0, 0.8), E(0.36, -0.14, 0.68)), gold); for (const [u, v, q] of [[0.5, -0.4, 0.1], [0.74, 0.16, 0.07], [0.3, 0.1, 0.06]]) C.paint(E(u, v, q), pale, 1); }
  else if (t === "tele") { ln([[-0.4, -0.98], [0, -0.52], [0.4, -0.98]], ink, 1.8); solid(B(-0.9, -0.52, 0.9, 0.6), a); solid(B(-0.74, -0.38, 0.42, 0.46), mix(pale, b, 0.35)); for (const k of [-0.2, 0.14]) solid(E(0.66, k, 0.09), gold); for (const k of [-0.6, 0.5]) solid(B(k, 0.6, k + 0.1, 0.85), dark); }
  else if (t === "pram") { solid(mul(E(0, -0.08, 0.76, 0.66), B(-1, -0.08, 1, 1)), a); solid(mul(E(0, -0.08, 0.76, 0.78), B(-1, -1, 0, -0.08)), b); ln([[0.72, -0.1], [1.0, -0.55]], ink, 2.2); for (const k of [-0.42, 0.42]) { ring(k, 0.7, 0.24, 0.08, dark); C.paint(E(k, 0.7, 0.06), gold, 1); } }
  else if (t === "dress") { solid(P([[-0.26, -0.9], [0.26, -0.9], [0.2, -0.2], [0.85, 0.92], [-0.85, 0.92], [-0.2, -0.2]]), mix(pale, a, 0.16)); solid(B(-0.22, -0.26, 0.22, -0.13), a); for (const k of [-0.4, 0, 0.4]) ln([[k * 0.3, -0.1], [k * 1.3, 0.9]], ink, 0.8, 0.3); }
  else if (t === "wheel") { ring(0, -0.15, 0.78, 0.07, a); for (let k = 0; k < 4; k++) ln([[0.74 * cos(k * PI / 4), -0.15 + 0.74 * sin(k * PI / 4)], [-0.74 * cos(k * PI / 4), -0.15 - 0.74 * sin(k * PI / 4)]], ink, 1, 0.6); ln([[-0.45, 0.95], [0, -0.15], [0.45, 0.95]], ink, 2); for (let k = 0; k < 8; k++) solid(E(0.76 * cos(k * PI / 4), -0.15 + 0.76 * sin(k * PI / 4), 0.14), [gold, b, a, pale][k % 4]); }
  else if (t === "glasses") { for (const k of [-0.48, 0.48]) { C.paint(E(k, 0, 0.4), mix(pale, b, 0.2), 0.8); ring(k, 0, 0.42, 0.09, a, 1); } ln([[-0.1, -0.06], [0.1, -0.06]], a, 3, 1); }
  else if (t === "pipe") { solid(rotRect(C.mask(), x + r * 0.3, y - r * 0.05, r * 0.62, r * 0.07, -0.35), dark); solid(B(-0.66, -0.12, -0.1, 0.6), a); for (const k of [0, 1]) ln([[-0.4 + k * 0.12, -0.26], [-0.28 + k * 0.12, -0.5], [-0.46 + k * 0.12, -0.72], [-0.3 + k * 0.12, -0.98]], ink, 1, 0.45); }
  else if (t === "plant") { solid(P([[-0.48, 0.3], [0.48, 0.3], [0.34, 0.92], [-0.34, 0.92]]), a); ln([[0, 0.3], [0, -0.6]], rgb("#4f6f45"), 2.2, 1); for (const [u, v, q] of [[-0.3, -0.1, 1], [0.3, -0.3, -1], [0, -0.72, 0]]) solid(E(u, v, q ? 0.28 : 0.2, q ? 0.16 : 0.28), mix(rgb("#5b7f5e"), ground, 0.1)); C.paint(E(0.3, 0.06, 0.12), b, 1); }
  else if (t === "paint") { ln([[-0.6, 0.95], [0, -0.8], [0.6, 0.95]], dark, 2.2, 0.9); solid(B(-0.72, -0.62, 0.72, 0.44), pale); solid(E(-0.24, -0.16, 0.24), gold); C.paint(P([[-0.72, 0.44], [0.1, -0.05], [0.72, 0.44]]), a, 0.9); C.paint(P([[0.0, 0.44], [0.5, 0.1], [0.72, 0.3], [0.72, 0.44]]), b, 0.9); }
  else if (t === "people") { [[-0.66, 0.9, a], [-0.16, 1.2, b], [0.34, 1.0, gold], [0.76, 0.62, d]].forEach(([u, h, col]) => { solid(mul(E(u, 0.85, 0.22, h), B(-1.2, -1, 1.2, 0.85)), col); solid(E(u, 0.85 - h - 0.1, 0.16), mix(col, pale, 0.35)); }); }
  else if (t === "laugh") { const c2 = [a, gold, b]; for (let k = 0; k < 5; k++) { const u = [-0.62, 0.1, 0.72, -0.24, 0.46][k], v = [-0.3, -0.66, -0.16, 0.36, 0.58][k], s = [0.34, 0.3, 0.24, 0.3, 0.22][k];
      C.paint(stroke(C.mask(), x + u * r, y + v * r, s * r, s * r, 0.25, PI - 0.25, r * 0.11, { caps: true }), c2[k % 3], 0.95); } }
}

// Put the things where there is room: the free corners and edges, never on the moment itself.
// The first thing they named, large, as the heart of the picture: his chair, her guitar, the tent.
export function heroThing(c, t) {
  const { C, R, fx, fy, ink, ground, gold, ss, solid, vr, cols } = c, [a, b, d] = c.two, q = Math.min(R * 1.05, C.h * 0.30), y = Math.min(fy, C.h * 0.90 - q), k = int(vr.u() * 4), tilt = vr.u() < 0.5 ? 1 : -1;
  const back = [mix(gold, ground, 0.45), mix(b, ground, 0.5), mix(mix(d, b, 0.5), ground, 0.5)][int(vr.u() * 3)];
  if (k === 0) solid(el(C.mask(), fx + tilt * q * 0.3, y - q * 0.2, q * 1.25), back, 0.95);
  else if (k === 1) { solid(C.mask().pieslice([fx - q * 1.5, y + q - q * 1.5 * 1, fx + q * 1.5, y + q + q * 1.5], 180, 360), back, 0.95); C.paint(C.mask().pieslice([fx - q * 1.15, y + q - q * 1.15, fx + q * 1.15, y + q + q * 1.15], 180, 360), mix(back, WHITE, 0.35), 0.9); }
  else if (k === 2) solid(C.mask().rectangle([fx - q * 1.15, y - q * 0.4, fx + q * 1.15, y + q]).pieslice([fx - q * 1.15, y - q * 1.45, fx + q * 1.15, y + q * 0.75], 180, 360), back, 0.95);
  else { solid(el(C.mask(), fx - q * 0.55, y - q * 0.1, q * 0.95), back, 0.95); solid(el(C.mask(), fx + q * 0.55, y - q * 0.1, q * 0.95), mix(mix(b, ground, 0.5), WHITE, 0.15), 0.9); }
  C.paint(C.mask().line([[fx - q * 2, y + q], [fx + q * 2, y + q]], Math.max(1, int(1.8 * ss))), ink, 0.75);
  drawOne(C, t, fx, y, q * (t === "tall" ? 0.62 : t === "city" ? 1.1 : 0.98), { ...c, a: c.tint ? mix(rgb(c.tint), a, 0.15) : a, b, d });
}
// A number, built from plain strokes so it is the same on every device. Half of all pictures are flipped at the end, so it is
// drawn flipped to begin with in those, and always reads the right way round.
const DIG = { 0: [[.5, 0], [.85, .15], [1, .5], [.85, .85], [.5, 1], [.15, .85], [0, .5], [.15, .15], [.5, 0]], 1: [[.15, .22], [.55, 0], [.55, 1]], 2: [[.05, .25], [.3, .02], [.7, .02], [.95, .27], [.8, .55], [.05, 1], [1, 1]], 3: [[.05, .12], [.4, 0], [.85, .1], [.88, .38], [.45, .48], [.9, .6], [.9, .88], [.45, 1], [.03, .88]],
  4: [[.72, 1], [.72, 0], [0, .7], [1, .7]], 5: [[.92, 0], [.15, 0], [.08, .44], [.55, .38], [.95, .62], [.85, .92], [.45, 1], [.03, .88]], 6: [[.85, .05], [.4, .15], [.05, .6], [.2, .93], [.6, 1], [.95, .78], [.8, .5], [.4, .45], [.08, .66]], 7: [[0, 0], [1, 0], [.4, 1]], 8: [[.5, .47], [.12, .28], [.3, .02], [.7, .02], [.88, .28], [.5, .47], [.02, .74], [.25, 1], [.75, 1], [.98, .74], [.5, .47]], 9: [[.92, .34], [.6, .55], [.2, .5], [.05, .22], [.4, 0], [.8, .07], [.95, .4], [.6, .85], [.15, .95]] };
function bigNumber(c, n) {
  const { C, R, fx, fy, ink, ground, gold, ss, solid, vr } = c, [a, b, d] = c.two, s = String(n), h = R * 1.7, w = h * 0.62, gap = h * 0.28, x0 = fx - (s.length * w + (s.length - 1) * gap) / 2, y0 = fy - h / 2, th = h * 0.2;
  solid(el(C.mask(), fx, fy, R * 1.5), mix(b, ground, 0.6), 0.95); C.paint(el(C.mask(), fx + R * 0.3, fy + R * 0.25, R * 1.1), mix(ground, WHITE, 0.45), 0.6);
  [...s].forEach((ch, i) => { const X = x0 + i * (w + gap), pts = DIG[ch].map(([u, v]) => [c.mirror ? 2 * fx - (X + u * w) : X + u * w, y0 + v * h]), m = C.mask().line(pts, th, "curve"); for (const e of [pts[0], pts[pts.length - 1]]) el(m, e[0], e[1], th / 2); solid(m, i % 2 ? b : a, 0.98); });
  for (let k = 0; k < 14; k++) { const t = -PI + (k + 0.5) * PI / 14, q = R * vr.r(1.65, 1.95); C.paint(k % 2 ? el(C.mask(), fx + q * cos(t), fy + q * sin(t), R * 0.06) : rotRect(C.mask(), fx + q * cos(t), fy + q * sin(t), R * 0.07, R * 0.035, t), [a, gold, b][k % 3], 0.95); }
}
const peg = (c, x, gy, h, w, col) => { const { C, solid, ground } = c; solid(mul(el(C.mask(), x, gy, w, h), C.mask().rectangle([0, 0, C.w, gy])), col); solid(el(C.mask(), x, gy - h - w * 0.5, w * 0.62), mix(col, mix(ground, WHITE, 0.5), 0.4)); };
const floor = (c, gy, w = 2) => c.C.paint(c.C.mask().line([[c.fx - c.R * w, gy], [c.fx + c.R * w, gy]], Math.max(1, int(1.8 * c.ss))), c.ink, 0.75);
function underArch(c) {   // the two of them under an arch of flowers
  const { C, R, fx, fy, ground, gold, solid, er } = c, [a, b, d] = c.two, gy = fy + R * 1.3;
  C.paint(C.mask().rectangle([fx - R * 1.1, fy - R * 0.1, fx + R * 1.1, gy]).pieslice([fx - R * 1.1, fy - R * 1.2, fx + R * 1.1, fy + R], 180, 360), mix(mix(gold, ground, 0.55), WHITE, 0.25), 0.9);
  for (let k = 0; k <= 22; k++) { const t = k / 22; let x, y; if (t < 0.25) { x = fx - R * 1.1; y = gy - (gy - fy + R * 0.1) * t / 0.25; } else if (t > 0.75) { x = fx + R * 1.1; y = fy - R * 0.1 + (gy - fy + R * 0.1) * (t - 0.75) / 0.25; } else { const q = PI + PI * (t - 0.25) / 0.5; x = fx + R * 1.1 * cos(q); y = fy - R * 0.1 + R * 1.1 * sin(q); } solid(el(C.mask(), x, y, R * er.r(0.09, 0.17)), [a, mix(rgb("#5b7f5e"), ground, 0.15), gold, b, mix(ground, WHITE, 0.5)][k % 5]); }
  peg(c, fx - R * 0.30, gy, R * 1.0, R * 0.30, mix(c.ink, b, 0.35)); solid(C.mask().polygon([[fx + R * 0.18, gy - R * 0.85], [fx + R * 0.42, gy - R * 0.85], [fx + R * 0.78, gy], [fx - R * 0.02, gy]]), mix(ground, WHITE, 0.7)); solid(el(C.mask(), fx + R * 0.30, gy - R * 1.0, R * 0.18), mix(a, WHITE, 0.45)); floor(c, gy);
}
function twoHalves(c) {   // a heart made of two different halves
  const { C, R, fx, fy, ground, gold, solid } = c, [a, b] = c.two, m = el(C.mask(), fx - R * 0.55, fy - R * 0.4, R * 0.66); el(m, fx + R * 0.55, fy - R * 0.4, R * 0.66); m.polygon([[fx - R * 1.1, fy - R * 0.03], [fx + R * 1.1, fy - R * 0.03], [fx, fy + R * 1.15]]);
  solid(mul(m, C.mask().rectangle([0, 0, fx, C.h])), a); const rt = mul(m, C.mask().rectangle([fx, 0, C.w, C.h])); solid(rt, b); for (let k = 0; k < 6; k += 2) C.paint(mul(rt, C.mask().rectangle([fx, fy - R + k * R * 0.34, C.w, fy - R + (k + 1) * R * 0.34])), mix(b, WHITE, 0.3), 0.8);
  C.paint(mul(m, el(C.mask(), fx - R * 0.7, fy - R * 0.5, R * 0.34)), mix(a, WHITE, 0.35), 0.6); C.paint(stroke(C.mask(), fx, fy - R * 0.05, R * 0.3, R * 0.3, 0.3, 6.0, R * 0.09), gold, 1);
}
function moonCradle(c) {   // a crescent moon holding someone new
  const { C, R, fx, fy, ground, gold, solid, er } = c, [a, b] = c.two, m = sub(el(C.mask(), fx, fy, R * 1.25), el(C.mask(), fx + R * 0.1, fy - R * 0.55, R * 1.02)); solid(m, mix(gold, a, 0.15));
  solid(el(C.mask(), fx + R * 0.02, fy + R * 0.22, R * 0.62, R * 0.27), mix(b, ground, 0.1)); solid(el(C.mask(), fx - R * 0.36, fy - R * 0.06, R * 0.24), mix(mix(a, ground, 0.55), WHITE, 0.4)); C.paint(stroke(C.mask(), fx + R * 0.05, fy + R * 0.22, R * 0.5, R * 0.2, 3.4, 6.0, R * 0.035), WHITE, 0.6);
  for (let k = 0; k < 5; k++) { const x = fx + R * (-0.8 + 0.42 * k), y = fy - R * er.r(0.85, 1.35); C.paint(C.mask().line([[x, fy - R * 1.7], [x, y]], 2), c.ink, 0.35); const q = R * 0.1; solid(C.mask().polygon([[x, y - q], [x + q * .3, y - q * .3], [x + q, y], [x + q * .3, y + q * .3], [x, y + q], [x - q * .3, y + q * .3], [x - q, y], [x - q * .3, y - q * .3]]), k % 2 ? a : gold); }
}
function smallHand(c) {   // three together: two tall forms and a small bright one between them
  const { C, R, fx, fy, ground, gold, solid } = c, [a, b] = c.two, gy = fy + R * 1.25; solid(mul(el(C.mask(), fx, gy, R * 1.55), C.mask().rectangle([0, 0, C.w, gy])), mix(mix(gold, ground, 0.55), WHITE, 0.2));
  peg(c, fx - R * 0.62, gy, R * 1.45, R * 0.42, a); peg(c, fx + R * 0.62, gy, R * 1.25, R * 0.42, b); peg(c, fx, gy, R * 0.5, R * 0.24, gold); floor(c, gy);
}
function openRoad(c) {   // a road climbing to a bright door of a day
  const { C, R, fx, fy, ink, ground, gold, solid } = c, [a, b, d] = c.two, hz = fy - R * 0.1, gy = fy + R * 1.45; solid(mul(el(C.mask(), fx, hz, R * 0.95), C.mask().rectangle([0, 0, C.w, hz])), gold);
  for (let k = 0; k < 9; k++) { const t = PI + (k + 0.5) * PI / 9; C.paint(C.mask().line([[fx + R * 1.1 * cos(t), hz + R * 1.1 * sin(t)], [fx + R * 1.38 * cos(t), hz + R * 1.38 * sin(t)]], R * 0.06), k % 2 ? a : gold, 0.95); }
  solid(C.mask().polygon([[fx - R * 1.9, gy], [fx - R * 1.9, hz + R * 0.3], [fx - R * 0.5, hz], [fx + R * 0.5, hz], [fx + R * 1.9, hz + R * 0.3], [fx + R * 1.9, gy]]), mix(b, ground, 0.35)); solid(C.mask().polygon([[fx - R * 0.14, hz], [fx + R * 0.14, hz], [fx + R * 0.95, gy], [fx - R * 0.95, gy]]), mix(ink, d, 0.25));
  for (let k = 0; k < 5; k++) { const t = Math.pow((k + 0.3) / 5, 1.5), y = hz + (gy - hz) * t; C.paint(C.mask().rectangle([fx - R * (0.01 + 0.05 * t), y, fx + R * (0.01 + 0.05 * t), y + R * (0.06 + 0.16 * t)]), WHITE, 0.9); }
}
function houseAndKey(c) {
  const { C, R, fx, fy, ink, ground, gold, solid } = c, [a, b, d] = c.two, gy = fy + R * 1.2, x = fx - R * 0.15; solid(C.mask().rectangle([x + R * 0.5, fy - R * 1.0, x + R * 0.72, fy]), mix(ink, b, 0.3)); solid(C.mask().rectangle([x - R * 0.95, fy - R * 0.1, x + R * 0.95, gy]), mix(mix(ground, WHITE, 0.55), b, 0.14)); solid(C.mask().polygon([[x - R * 1.25, fy - R * 0.08], [x, fy - R * 1.2], [x + R * 1.25, fy - R * 0.08]]), a);
  solid(C.mask().rectangle([x - R * 0.2, fy + R * 0.42, x + R * 0.2, gy]), b); for (const u of [-0.62, 0.62]) { solid(C.mask().rectangle([x + (u - 0.2) * R, fy + R * 0.16, x + (u + 0.2) * R, fy + R * 0.54]), mix(gold, WHITE, 0.25)); C.paint(C.mask().line([[x + u * R, fy + R * 0.16], [x + u * R, fy + R * 0.54]], R * 0.03), ink, 0.8); } solid(el(C.mask(), x, fy - R * 0.5, R * 0.16), mix(gold, WHITE, 0.25)); floor(c, gy); drawOne(C, "key", fx + R * 1.38, gy - R * 0.28, R * 0.42, { ...c, a, b, d });
}
function boxesAndLamp(c) {   // everything they own, in boxes, with one lamp already on
  const { C, R, fx, fy, ink, ground, gold, solid, er } = c, [a, b, d] = c.two, gy = fy + R * 1.3, card = mix(rgb("#c99a63"), ground, 0.15);
  [[-1.1, 0, 0.85, 0.72], [-0.2, 0, 0.95, 0.6], [-0.85, 0.72, 0.7, 0.55], [-0.05, 0.6, 0.62, 0.66], [-0.5, 1.28, 0.55, 0.42]].forEach(([u, v, w, h], k) => { solid(C.mask().rectangle([fx + u * R, gy - (v + h) * R, fx + (u + w) * R, gy - v * R]), [card, mix(a, card, 0.35), mix(card, WHITE, 0.25), mix(b, card, 0.35), card][k]); C.paint(C.mask().rectangle([fx + (u + w * 0.43) * R, gy - (v + h) * R, fx + (u + w * 0.57) * R, gy - v * R]), mix(card, WHITE, 0.5), 0.8); });
  const lx = fx + R * 1.3; C.paint(el(C.mask(), lx, gy - R * 1.45, R * 0.8).blur(R * 0.3), mix(gold, WHITE, 0.3), 0.7); C.paint(C.mask().line([[lx, gy], [lx, gy - R * 1.35]], R * 0.05), ink, 0.9); solid(C.mask().polygon([[lx - R * 0.2, gy - R * 1.8], [lx + R * 0.2, gy - R * 1.8], [lx + R * 0.4, gy - R * 1.3], [lx - R * 0.4, gy - R * 1.3]]), gold); floor(c, gy);
}
function bookStack(c) {   // the work, stacked, and the cap on top
  const { C, R, fx, fy, ink, ground, gold, solid, er } = c, [a, b, d] = c.two; let y = fy + R * 1.25; floor(c, y); [a, mix(ground, WHITE, 0.5), b, gold, mix(d, ground, 0.2)].forEach((col, k) => { const h = R * er.r(0.22, 0.32), w = R * er.r(0.8, 1.15), o = R * er.r(-0.12, 0.12); solid(C.mask().rectangle([fx - w + o, y - h, fx + w + o, y]), col); C.paint(C.mask().rectangle([fx - w * 0.75 + o, y - h, fx - w * 0.62 + o, y]), k % 2 ? a : mix(ground, WHITE, 0.6), 0.85); y -= h; });
  solid(C.mask().polygon([[fx - R * 0.42, y - R * 0.42], [fx + R * 0.42, y - R * 0.42], [fx + R * 0.36, y], [fx - R * 0.36, y]]), mix(ink, b, 0.15)); solid(C.mask().polygon([[fx - R * 0.95, y - R * 0.5], [fx, y - R * 0.82], [fx + R * 0.95, y - R * 0.5], [fx, y - R * 0.2]]), mix(ink, b, 0.1)); C.paint(C.mask().line([[fx, y - R * 0.5], [fx + R * 0.72, y - R * 0.42], [fx + R * 0.72, y - R * 0.05]], R * 0.045), gold, 1); solid(el(C.mask(), fx + R * 0.72, y, R * 0.09), gold);
}
function yearsTree(c) {   // one leaf or blossom for each year, up to sixty
  const { C, R, fx, fy, ink, ground, gold, solid, er } = c, [a, b, d] = c.two, gy = fy + R * 1.35, n = Math.min(60, Math.max(5, c.feat.count || 12)); solid(C.mask().polygon([[fx - R * 0.2, gy], [fx - R * 0.07, fy], [fx + R * 0.07, fy], [fx + R * 0.2, gy]]), mix(ink, rgb("#7a5234"), 0.5));
  for (const [u, v] of [[-0.75, -0.55], [0.75, -0.6], [-0.35, -1.0], [0.4, -1.0]]) C.paint(C.mask().line([[fx, fy + R * 0.25], [fx + u * R, fy + v * R]], R * 0.07), mix(ink, rgb("#7a5234"), 0.5), 0.95);
  C.paint(el(C.mask(), fx, fy - R * 0.5, R * 1.15, R * 0.95), mix(mix(a, ground, 0.6), WHITE, 0.2), 0.45); const q = R * (n > 30 ? 0.10 : n > 14 ? 0.14 : n > 7 ? 0.2 : 0.3);
  for (let k = 0; k < n; k++) { const t = k * 2.39996, f = Math.sqrt((k + 0.5) / n); solid(el(C.mask(), fx + R * 1.05 * f * cos(t), fy - R * 0.5 + R * 0.85 * f * sin(t), q * er.r(0.85, 1.15)), [a, gold, b, mix(a, WHITE, 0.3)][k % 4]); } floor(c, gy);
}
function celebrate(c) { const { C, R, fx, fy, gold, solid, ink, ground } = c, [a, b, d] = c.two, gy = fy + R * 1.2, pale = mix(ground, WHITE, 0.6), cols = [a, pale, b]; [[1.25, 0.72], [0.9, 0.62], [0.56, 0.5]].reduce((y, [w, h], k) => { solid(C.mask().rectangle([fx - w * R, y - h * R, fx + w * R, y]), cols[k]); for (let q = 0; q < 7 - k; q++) solid(mul(el(C.mask(), fx - w * R + w * R * 2 * (q + 0.5) / (7 - k), y - h * R, w * R / (7 - k)), C.mask().rectangle([0, y - h * R, C.w, y])), [gold, a, pale][k]); return y - h * R; }, gy);
  const n = Math.min(9, c.feat.count >= 2 && c.feat.count <= 9 ? c.feat.count : 3), ty = gy - R * 1.84; for (let k = 0; k < n; k++) { const x = fx + (k - (n - 1) / 2) * R * 0.98 / Math.max(n, 3); solid(C.mask().rectangle([x - R * 0.03, ty - R * 0.28, x + R * 0.03, ty]), k % 2 ? b : a); C.paint(el(C.mask(), x, ty - R * 0.38, R * 0.05, R * 0.09), gold, 1); } floor(c, gy); }
// moods and plain moments, when no one thing was named
function goodDay(c) { const { C, R, fx, fy, solid, gold, ground } = c, [a, b, d] = c.two, gy = fy + R * 0.95; [a, gold, mix(ground, WHITE, 0.5), b, mix(d, ground, 0.2)].forEach((col, k) => solid(C.mask().pieslice([fx - R * (1.6 - 0.27 * k), gy - R * (1.6 - 0.27 * k), fx + R * (1.6 - 0.27 * k), gy + R * (1.6 - 0.27 * k)], 180, 360), col)); solid(el(C.mask(), fx + R * 1.1, fy - R * 1.0, R * 0.36), gold); floor(c, gy); }
function quietMoon(c) { const { C, R, fx, fy, solid, gold, ground } = c, [a, b, d] = c.two; solid(sub(el(C.mask(), fx, fy - R * 0.25, R * 0.98), el(C.mask(), fx + R * 0.45, fy - R * 0.45, R * 0.84)), mix(gold, WHITE, 0.15)); for (let k = 0; k < 5; k++) { const y = fy + R * (0.78 + 0.15 * k), w = R * (1.7 - 0.24 * k); C.paint(C.mask().rectangle([fx - w, y, fx + w, y + R * 0.08]), k % 2 ? a : b, 0.85 - 0.08 * k); } for (const [u, v] of [[0.55, -0.5], [0.85, 0.0], [1.15, -0.8]]) C.paint(el(C.mask(), fx + u * R, fy + v * R, R * 0.06), gold, 1); }
function stormCloud(c) { const { C, R, fx, fy, solid, gold, ink, ground } = c, [a, b, d] = c.two; solid(C.mask().polygon([[fx + R * 0.1, fy], [fx - R * 0.5, fy + R * 0.85], [fx - R * 0.08, fy + R * 0.8], [fx - R * 0.35, fy + R * 1.5], [fx + R * 0.55, fy + R * 0.55], [fx + R * 0.1, fy + R * 0.58], [fx + R * 0.5, fy]]), gold); [[-0.75, -0.1, 0.5], [0.8, -0.12, 0.48], [-0.3, -0.5, 0.62], [0.4, -0.42, 0.56], [0, -0.05, 0.55]].forEach(([u, v, q], k) => solid(el(C.mask(), fx + u * R, fy + v * R, q * R), mix([a, b, mix(a, ink, 0.3), b, a][k], ink, 0.2))); for (let k = 0; k < 5; k++) C.paint(C.mask().line([[fx - R * 1.2 + k * R * 0.55, fy + R * 0.65], [fx - R * 1.38 + k * R * 0.55, fy + R * 1.2]], R * 0.045), b, 0.7); }
function twoOfUs(c) { const { C, R, fx, fy, solid, gold, ground, vr } = c, [a, b, d] = c.two, gy = fy + R * 1.2, u = vr.r(0.36, 0.46); solid(el(C.mask(), fx, fy - R * 0.15, R * 1.3), mix(mix(gold, ground, 0.5), WHITE, 0.1)); peg(c, fx - u * R, gy, R * vr.r(1.15, 1.4), R * 0.46, a); peg(c, fx + u * R, gy, R * vr.r(1.0, 1.3), R * 0.46, b); solid(mul(el(C.mask(), fx - u * R, gy, R * 0.46, R * 1.0), mul(el(C.mask(), fx + u * R, gy, R * 0.46, R * 1.0), C.mask().rectangle([0, 0, C.w, gy]))), gold); floor(c, gy); }
/** The main picture. Every kind of moment has several, and the words decide between them wherever they can. */
export function mainPicture(c, mtype, things, usual, free) {
  const vr = c.vr, w = c.words, big = things.find(t => !["people", "laugh"].includes(t)), n = c.feat.count; c = { ...c, R: Math.min(c.R, (c.fy - c.C.h * 0.05) / 1.35, (c.C.h * 0.95 - c.fy) / 1.5) };
  c.fx = Math.max(c.R * 1.85, Math.min(c.C.w - c.R * 1.85, c.fx));
  const among = (...fs) => { const f = vr.pick(fs); (f || usual)(f ? c : { ...c }); return f; };
  if (mtype === "wedding") return among(null, underArch, twoHalves), 0;
  if (mtype === "new_baby") return among(null, moonCradle, smallHand), 0;
  if (mtype === "new_job") { if (big && vr.u() < 0.5) { heroThing(c, big); return big; } return among(null, openRoad), 0; }
  if (mtype === "moving_home") return among(null, houseAndKey, boxesAndLamp), 0;
  if (mtype === "graduation") return among(null, bookStack), 0;
  if (mtype === "anniversary") { if (n >= 2 && vr.u() < 0.4) { bigNumber(c, n); return 0; } return among(null, yearsTree, yearsTree, null, twoHalves), 0; }
  if (mtype === "milestone") { if (n >= 2 && vr.u() < 0.6) { bigNumber(c, n); return 0; } return among(null, celebrate), 0; }
  if (mtype === "custom" && free) {
    if (big && vr.u() < 0.75) { heroThing(c, big); return big; }
    if (hasWord(w, "angry anger furious argued argument row fight shouting shouted stormed slammed frustrated stressed")) { stormCloud(c); return 0; }
    if (hasWord(w, "tired sad lonely quiet sleepy low flat exhausted alone missing night calm peaceful numb")) { quietMoon(c); return 0; }
    if (hasWord(w, "happy joy great brilliant excited proud hopeful wonderful amazing good best sunny grateful")) { goodDay(c); return 0; }
    if (hasWord(w, "we us our he she him her met together friends friend")) { among(twoOfUs, twoOfUs, null); return 0; }
    return among(null, goodDay, quietMoon), 0;
  }
  usual(c); return 0;
}

// C (1 Jan 2027): ONE emblem at most, woven into the picture on its own backing form, standing on the
// ground line, in the picture's own colours. The scattered little objects are gone: they read as
// stickers and cheapened the art. Never more than this one, never loose in a corner.
// "his red car", "the little blue bike": a colour within a few words of the emblem colours the emblem
const TINT = { red: "#c2452d", blue: "#2f5d8a", green: "#5b7f5e", yellow: "#e2a73b", orange: "#d9822b", purple: "#6d4f8a", pink: "#cf7462", golden: "#d9a441", gold: "#d9a441", silver: "#aab0b8", grey: "#8a8f98", gray: "#8a8f98", black: "#2a2b31", white: "#e9e4d8", brown: "#7a5234", cream: "#e6d5b2", turquoise: "#4f8a8b" };
export function emblemTint(text, type) {
  const em = emblemOf(text, type); if (!em) return null;
  const ws = keptWords(featureWords(text || "")).filter(Boolean), mine = ws.map((w, i) => [w, i]).filter(([w]) => find(w) === em).map(([, i]) => i);
  let best = null, dist = 5;
  for (let i = 0; i < ws.length; i++) if (TINT[ws[i]]) for (const j of mine) if (Math.abs(i - j) < dist) { dist = Math.abs(i - j); best = TINT[ws[i]]; }
  return best;
}
export const emblemOf = (text, type) => { const ts = thingsOf(text, type), vague = ["people", "laugh", "heart", "tall"]; return ts.find(t => !vague.includes(t)) || ts.find(t => t !== "people") || null; };
export function sideEmblem(c, t) {
  const { C, R, fx, fy, ink, ground, gold, ss, solid, vr } = c, [a, b, d] = c.two, W = C.w, H = C.h;
  const q = Math.min(C.h, C.w) * vr.r(0.155, 0.175) * (t === "tall" ? 0.8 : 1);
  const side = fx > W / 2 ? -1 : 1, x = fx + side * (R * 1.85 + q * 1.35), cx = Math.max(q * 1.6, Math.min(W - q * 1.6, x));
  const gy = Math.min(H * 0.92, fy + R * 1.42), y = gy - q * (t === "tall" ? 1.9 : 1.05);
  const back = [mix(b, ground, 0.55), mix(gold, ground, 0.6), mix(d, ground, 0.55)][int(vr.u() * 3)], k = int(vr.u() * 3);
  if (k === 0) solid(el(C.mask(), cx, y, q * 1.5), back, 0.9);
  else if (k === 1) solid(C.mask().rectangle([cx - q * 1.35, y - q * 0.25, cx + q * 1.35, gy]).pieslice([cx - q * 1.35, y - q * 1.6, cx + q * 1.35, y + q * 1.1], 180, 360), back, 0.9);
  else solid(C.mask().pieslice([cx - q * 1.55, gy - q * 1.55, cx + q * 1.55, gy + q * 1.55], 180, 360), back, 0.9);
  C.paint(C.mask().line([[cx - q * 1.9, gy], [cx + q * 1.9, gy]], Math.max(1, int(1.6 * ss))), ink, 0.6);
  drawOne(C, t, cx, t === "tall" ? gy - q * 1.5 : y, q, { ...c, a: c.tint ? mix(rgb(c.tint), a, 0.15) : a, b, d });
}
export function drawThings(C, things, vr, fx, fy, R, W, H, U, p, wide = false) {
  if (!things.length) return;
  const room = Math.max(R, 0);
  const far = (x, y) => Math.hypot((x - fx) / 1.0, (y - fy) * 1.15);
  const spots = [[0.11, 0.30], [0.11, 0.70], [0.27, 0.74], [0.73, 0.74], [0.89, 0.70], [0.89, 0.30], [0.27, 0.25], [0.73, 0.25]].map(([u, v]) => [u * W, v * H]).filter(([x, y]) => wide ? Math.abs(x - fx) > R * 1.5 + U * 0.14 : far(x, y) > room * 1.5 + (wide ? 0 : U * 0.03));
  const order = vr.shuffled(spots), used = [], r0 = U * 0.13;
  things.slice().sort((a, b) => (b === "tall") - (a === "tall")).forEach((t, i) => {
    const sp = order.find(s => !used.some(u => u[2] ? Math.abs(u[0] - s[0]) < r0 * 2.2 : Math.hypot(u[0] - s[0], u[1] - s[1]) < r0 * 2.7)); if (!sp) return; used.push([...sp, t === "tall"]);
    const col = p.pick(i);
    const r = r0 * vr.r(0.92, 1.16) * (t === "tall" ? 1.02 : 1), y = t === "tall" ? H * 0.56 : sp[1] + vr.r(-0.02, 0.02) * H;
    drawOne(C, t, sp[0] + vr.r(-0.012, 0.012) * W, y, r, { ...p, a: col, b: p.pick(i + 1), d: p.pick(i + 2) });
  });
}

// The big quiet shapes behind the moment. Six kinds of stage and five kinds of backdrop give thirty settings.
export function drawSetting(C, vr, fx, fy, R, W, H, U, cols, ink, ground, gold, ss, dk) {
  const soft = (m, col, a) => C.paint(m, col, a), t0 = mix(cols[int(vr.u() * 4)], ground, 0.45), t1 = mix(cols[int(vr.u() * 4)], ground, 0.35);
  const bd = int(vr.u() * 5), sgn = vr.u() < 0.5 ? 1 : -1;
  if (bd === 0) { const x = W * vr.r(0.30, 0.42); soft(C.mask().rectangle(sgn > 0 ? [0, 0, x, H] : [W - x, 0, W, H]), t0, 0.42); }
  else if (bd === 1) { const a = W * vr.r(0.1, 0.35), b = W * vr.r(0.55, 0.9); soft(C.mask().polygon(sgn > 0 ? [[0, 0], [b, 0], [a, H], [0, H]] : [[W, 0], [W - b, 0], [W - a, H], [W, H]]), t0, 0.38); }
  else if (bd === 2) { const y = H * vr.r(0.52, 0.70); soft(C.mask().rectangle([0, y, W, H]), t0, 0.45); }
  else if (bd === 3) { const r = H * vr.r(0.7, 0.95); soft(el(C.mask(), sgn > 0 ? W * 0.04 : W * 0.96, H * 0.98, r), t0, 0.42); soft(el(C.mask(), sgn > 0 ? W * 0.04 : W * 0.96, H * 0.98, r * 0.66), t1, 0.35); }
  else { const n = 3 + int(vr.u() * 2); for (let k = 0; k < n; k++) { const w = W / (n * 2 + 1); soft(C.mask().rectangle([w * (2 * k + 1), 0, w * (2 * k + 2), H]), k % 2 ? t1 : t0, 0.26); } }
  const st = int(vr.u() * 6), pale = mix(ground, WHITE, 0.55), lw = Math.max(1, int(1.1 * ss)), la = 0.30 * (1 - 0.3 * dk), q = R * 2.0;
  const both = (mk) => { C.paint(mk(), pale, 0.55); C.paint(mk({ outline: 255, width: lw }), ink, la); };
  if (st === 0) both(o => el(C.mask(), fx, fy, q * 1.08, null, o));
  else if (st === 1) { C.paint(C.mask().rectangle([fx - q * 0.8, fy - q * 0.3, fx + q * 0.8, H]).pieslice([fx - q * 0.8, fy - q * 1.1, fx + q * 0.8, fy + q * 0.5], 180, 360), pale, 0.55); }
  else if (st === 2) both(o => C.mask().rectangle([fx - q * 0.85, fy - q * 0.85, fx + q * 0.85, fy + q * 0.85], o));
  else if (st === 3) { const pts = [[0, -1.15], [1.15, 0], [0, 1.15], [-1.15, 0]].map(([u, v]) => [fx + u * q, fy + v * q]); both(o => C.mask().polygon(pts, o)); }
  else if (st === 4) { both(o => el(C.mask(), fx - q * 0.42, fy, q * 0.82, null, o)); both(o => el(C.mask(), fx + q * 0.42, fy, q * 0.82, null, o)); }
  else both(o => C.mask().rectangle([fx - q * 0.55, -10, fx + q * 0.55, H + 10], o));
}

// ---------------- remembrance: four more ways, beside the broken ring ----------------
function lightLeftOn(c) {   // a doorway with the light still on
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c, a = c.two[0], b = c.two[1], gy = fy + R * 1.25, w = R * 0.62, top = fy - R * 1.15, s = er.u() < 0.5 ? 1 : -1;
  const glow = mix(gold, WHITE, 0.45);
  C.paint(C.mask().polygon([[fx - w, gy], [fx + w, gy], [fx + w + s * R * 1.5, gy + R * 0.62], [fx - w + s * R * 0.9, gy + R * 0.62]]).blur(R * 0.03), glow, 0.75);
  solid(C.mask().rectangle([fx - w * 1.28, top - R * 0.16, fx + w * 1.28, gy]), mix(a, ink, 0.1));
  C.paint(C.mask().rectangle([fx - w, top, fx + w, gy]), glow, 0.97);
  C.paint(C.mask().ellipse([fx - w * 0.7, fy - R * 0.5 - w * 0.7, fx + w * 0.7, fy - R * 0.5 + w * 0.7]), mix(gold, a, 0.15), 0.9);
  solid(C.mask().polygon(s > 0 ? [[fx - w, top], [fx - w * 0.35, top + R * 0.2], [fx - w * 0.35, gy + R * 0.16], [fx - w, gy]] : [[fx + w, top], [fx + w * 0.35, top + R * 0.2], [fx + w * 0.35, gy + R * 0.16], [fx + w, gy]]), b);
  solid(el(C.mask(), fx - s * w * 0.47, fy + R * 0.25, R * 0.05), gold);
  C.paint(C.mask().line([[fx - R * 2.1, gy], [fx + R * 2.1, gy]], Math.max(1, int(1.8 * ss))), ink, 0.7);
}
function lastLeaves(c) {   // a tree, and one leaf carried off
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c, a = c.two[0], b = c.two[1], gy = fy + R * 1.4, s = er.u() < 0.5 ? 1 : -1;
  solid(C.mask().polygon([[fx - R * 0.13, gy], [fx - R * 0.06, fy - R * 0.3], [fx + R * 0.06, fy - R * 0.3], [fx + R * 0.13, gy]]), mix(ink, b, 0.3));
  const cs = [mix(a, ground, 0.1), b, mix(a, gold, 0.5), mix(b, ground, 0.35), mix(gold, ground, 0.1)];
  const blob = [[-0.55, -0.35, 0.52], [0.5, -0.45, 0.56], [0, -0.85, 0.62], [-0.15, -0.3, 0.44], [0.3, -0.05, 0.34]];
  blob.forEach(([u, v, r], k) => solid(el(C.mask(), fx + (u + er.r(-0.08, 0.08)) * R, fy + (v + er.r(-0.06, 0.06)) * R, r * R * er.r(0.92, 1.1)), cs[k % 5], 0.9));
  for (let k = 0; k < 6; k++) { const t = (k + 1) / 6, x = fx + s * R * (0.9 + 1.5 * t), y = fy - R * 0.2 + R * (0.2 * sin(t * 6) - 0.5 * t), r = R * (0.17 - 0.015 * k), m = C.mask().pieslice([x - r, y - r, x + r, y + r], 40 * k, 40 * k + 180); solid(m, cs[k % 5], 0.95); }
  C.paint(C.mask().line([[fx - R * 1.8, gy], [fx + R * 1.8, gy]], Math.max(1, int(1.8 * ss))), ink, 0.7);
}
function roadOn(c) {   // stones along a way, going on towards a low sun
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c, a = c.two[0], b = c.two[1], s = er.u() < 0.5 ? 1 : -1, hz = fy - R * 0.15, sx = fx + s * R * 0.55;
  const sun = el(C.mask(), sx, hz, R * 0.92), up = C.mask().rectangle([0, 0, C.w, hz]);
  C.paint(mul(el(C.mask(), sx, hz, R * 1.3), up), mix(gold, ground, 0.5), 0.6); solid(mul(sun, up), mix(gold, a, 0.35));
  C.paint(C.mask().line([[fx - R * 2.3, hz], [fx + R * 2.3, hz]], Math.max(1, int(2 * ss))), ink, 0.8);
  solid(C.mask().polygon([[sx - R * 0.10, hz], [sx + R * 0.10, hz], [fx - s * R * 0.2, fy + R * 1.5], [fx - s * R * 1.7, fy + R * 1.5]]), mix(ground, WHITE, 0.5), 0.9);
  for (let k = 0; k < 7; k++) { const t = Math.pow(k / 6, 1.5), x = sx + (fx - s * R * 0.95 - sx) * t, y = hz + R * 0.06 + R * 1.4 * t, r = R * (0.035 + 0.15 * t); solid(el(C.mask(), x, y, r * 1.5, r * 0.6), k % 2 ? a : b); }
}
function letGo(c) {   // a bright disc rising from its thread
  const { C, R, fx, fy, cols, ink, ground, gold, er, U, ss, solid } = c, a = c.two[0], b = c.two[1], s = er.u() < 0.5 ? 1 : -1, gy = fy + R * 1.45, x = fx + s * R * 0.35, y = fy - R * 0.5, r = R * 0.82;
  const m = el(C.mask(), x, y, r); C.paint(el(C.mask(), x, y, r * 1.5).blur(R * 0.3), mix(gold, WHITE, 0.3), 0.45); solid(m, a);
  C.paint(mul(m, el(C.mask(), x - s * r * 0.42, y + r * 0.30, r * 1.02)), mix(a, gold, 0.35), 0.9);
  C.paint(mul(m, el(C.mask(), x - s * r * 0.80, y + r * 0.58, r)), mix(b, WHITE, 0.15), 0.9);
  const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40; pts.push([x + (fx - s * R * 0.5 - x) * t + R * 0.13 * sin(t * 8), y + r + (gy - y - r) * t]); }
  C.paint(C.mask().line(pts, Math.max(1.5, 1.6 * ss), "curve"), ink, 0.75);
  [[-0.5, 0.20], [-0.95, 0.14], [0.0, 0.11]].forEach(([u, q], k) => solid(sub(el(C.mask(), fx + s * u * R, gy, q * R), C.mask().rectangle([0, gy, C.w, gy + R])), [b, mix(a, ground, 0.3), gold][k]));
  C.paint(C.mask().line([[fx - R * 2, gy], [fx + R * 2, gy]], Math.max(1, int(1.8 * ss))), ink, 0.7);
}
const LOSS_HINT = [["window door room house home light kitchen stairs", 1], ["garden tree trees woods flowers roses autumn leaves allotment walk walks", 2], ["road drive car motorbike bike travel journey sea beach boat sailing fishing", 3], ["young laugh laughing laughed personality fun party friend smile sky", 4]];
export function remembrance(c, ring, things) {
  const big = things.find(t => !["people", "laugh", "tall"].includes(t));
  if (big && c.vr.u() < 0.45) { heroThing({ ...c, R: Math.min(c.R, c.C.h * 0.3) }, big); return big; }   // the chair, the guitar, the fishing: theirs, and large
  c = { ...c, R: Math.min(c.R, (c.fy - c.C.h * 0.05) / 1.45, (c.C.h * 0.94 - c.fy) / 1.5) };
  const all = [ring, lightLeftOn, lastLeaves, roadOn, letGo], fit = LOSS_HINT.filter(([ws]) => hasWord(c.words, ws)).map(([, i]) => i);
  const i = fit.length && c.vr.u() < 0.6 ? c.vr.pick(fit) : c.vr.pick([0, 1, 2, 3, 4]); all[i](c); return 0;
}

// ---------------- holiday: hills, and a town by the water, beside the open horizon ----------------
function highGround(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, ss, solid } = c, a = c.two[0], b = c.two[1], base = fy + R * 1.1, W = C.w;
  solid(el(C.mask(), fx + R * er.r(-0.9, 0.9), fy - R * 0.55, R * 0.62), mix(gold, a, 0.25));
  for (const [u, h, w, col] of [[-1.5, 1.2, 1.5, mix(b, ground, 0.35)], [1.45, 1.45, 1.6, mix(a, ground, 0.3)], [-0.35, 1.9, 1.6, a], [0.75, 1.15, 1.2, mix(b, ink, 0.1)]]) {
    const x = fx + u * R, y = base - h * R; solid(C.mask().polygon([[x - w * R, base], [x, y], [x + w * R, base]]), col); if (h > 1.3) solid(C.mask().polygon([[x - w * R * 0.24, y + h * R * 0.24], [x, y], [x + w * R * 0.24, y + h * R * 0.24], [x + w * R * 0.06, y + h * R * 0.17]]), mix(ground, WHITE, 0.6)); }
  for (let k = 0; k < 3; k++) C.paint(C.mask().rectangle([0, base + R * 0.24 * k, W, base + R * (0.24 * k + 0.13)]), mix(k % 2 ? a : b, ground, 0.35 + 0.1 * k), 0.7);
  C.paint(C.mask().line([[0, base], [W, base]], Math.max(1, int(1.7 * ss))), ink, 0.75);
}
function oldTown(c) {
  const { C, R, fx, fy, cols, ink, ground, gold, er, ss, solid } = c, a = c.two[0], b = c.two[1], base = fy + R * 0.8, W = C.w, pal = [a, mix(ground, WHITE, 0.5), b, mix(gold, ground, 0.2), mix(a, ground, 0.35), mix(b, ground, 0.3)];
  solid(el(C.mask(), fx + R * er.r(-1.2, 1.2), fy - R * 0.95, R * 0.42), gold);
  let x = fx - R * 1.55; for (let k = 0; k < 5; k++) { const w = R * er.r(0.55, 0.8), h = R * er.r(0.8, 1.75), col = pal[k]; solid(C.mask().rectangle([x, base - h, x + w, base]), col);
    if (k % 3 === 0) solid(C.mask().polygon([[x, base - h], [x + w / 2, base - h - R * 0.3], [x + w, base - h]]), mix(col, ink, 0.2)); else if (k % 3 === 1) solid(mul(el(C.mask(), x + w / 2, base - h, w / 2), C.mask().rectangle([0, 0, W, base - h])), pal[(k + 2) % 6]);
    const q = w * 0.26; C.paint(C.mask().rectangle([x + w / 2 - q, base - q * 2.2, x + w / 2 + q, base]).pieslice([x + w / 2 - q, base - q * 3.2, x + w / 2 + q, base - q * 1.2], 180, 360), mix(ink, b, 0.3), 0.85); x += w; }
  for (let k = 0; k < 4; k++) C.paint(C.mask().rectangle([fx - R * (2.3 - 0.3 * k), base + R * (0.12 + 0.17 * k), fx + R * (2.2 - 0.35 * k), base + R * (0.18 + 0.17 * k)]), k % 2 ? a : mix(rgb("#2f6b9a"), ground, 0.2), 0.7);
  C.paint(C.mask().line([[0, base], [W, base]], Math.max(1, int(1.7 * ss))), ink, 0.75);
}
export function holidayScene(c, horizon) {
  c = { ...c, R: Math.min(c.R, (c.fy - c.C.h * 0.03) / 1.3) };
  const hills = hasWord(c.words, "mountain mountains hill hills camping camped tent hike hiking ski skiing climb climbed lake forest"), town = hasWord(c.words, "city town village market square restaurant cafe streets lisbon paris rome venice barcelona london museum cathedral");
  const sea = hasWord(c.words, "sea beach ocean island harbour cruise boat waves swim swimming sunset sunrise");
  (hills ? highGround : town ? oldTown : sea ? c.vr.pick([horizon, horizon, oldTown]) : c.vr.pick([horizon, highGround, oldTown]))(c);
}
