import fs from "fs";
import { computeFit, markMatrix, markDecode } from "../fit/core.js";
const cases = JSON.parse(fs.readFileSync(new URL("./core-cases.json", import.meta.url)));
let bad = 0;
for (const c of cases) {
  const f = await computeFit(c.person, c.text, c.type, c.date, c.scores);
  const m = await markMatrix(f.code);
  const ok = f.code === c.code && f.print_reference === c.ref && JSON.stringify(m) === JSON.stringify(c.mark) && markDecode(m) === c.code;
  if (!ok) { bad++; console.log("MISMATCH", c.slug, f.code, c.code, f.print_reference, c.ref); }
}
console.log(`${cases.length - bad}/${cases.length} match the Python reference exactly`);
