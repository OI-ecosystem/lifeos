// Draws pictures away from the page, so the page never stops answering (1 Jan 2027). Nothing leaves the device.
import { renderFromSeed } from "./render.js";
onmessage = async ({ data: { args, jpeg } }) => {
  try {
    const r = await renderFromSeed(args), info = { code: r.code, hidden: r.hidden, focal: r.focal, palette: r.palette };
    if (jpeg) postMessage({ ok: 1, info, blob: await r.canvas.convertToBlob({ type: "image/jpeg", quality: 0.93 }) });
    else { const bitmap = r.canvas.transferToImageBitmap(); postMessage({ ok: 1, info, bitmap }, [bitmap]); }
  } catch (e) { postMessage({ error: String(e && e.message || e) }); }
};
