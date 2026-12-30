// Life in Shapes / Paw in Time - Spread Layer   VERSION 1.0 (30 Dec 2026)
// Shared by /moments/ and /paw/. Three jobs, none of which stores or sends anything personal:
//  1. count(name): anonymous GoatCounter events (no cookies). Names are fixed words such as "paw-made";
//     never a pet's name, a person's name, their words or a date. Early events wait in memory until
//     the counter script has loaded.
//  2. arrival(): a visitor who opened a shared link (?ref=share) sees one line at the top, is counted
//     once, and the ref/from words are then taken out of the address so a reload does not count again.
//  3. card(src, opts): the free share card, drawn on this device from last.clean (never from #pic).
//     The picture on the card is at most 900 pixels wide, and the web address is drawn along the
//     bottom edge of the picture itself, so every shared copy says where it came from.
//     No ctx.filter anywhere (iPhones do not have it).
(function () {
  "use strict";
  var queue = [], timer = null;
  function flush() {
    var gc = window.goatcounter;
    if (!gc || typeof gc.count !== "function") return false;
    while (queue.length) { var n = queue.shift(); try { gc.count({ path: n, title: n, event: true }); } catch (e) { } }
    return true;
  }
  function count(name) {
    queue.push(name);
    if (flush()) return;
    if (!timer) {
      var tries = 0;
      timer = setInterval(function () { if (flush() || ++tries > 60) { clearInterval(timer); timer = null; } }, 500);
    }
  }

  function shareLink(product) {   // product: "paw" or "moments". Never a partner tag, never a name.
    return "https://alpha333.org/" + product + "/?ref=share&from=" + product;
  }

  function arrival(product, line) {
    var p; try { p = new URLSearchParams(location.search); } catch (e) { return; }
    if (p.get("ref") !== "share") return;
    var from = (p.get("from") || "").replace(/[^a-z0-9-]/g, "").slice(0, 60) || "unknown";
    count(product + "-share-arrival");
    count(product + "-share-arrival-from-" + from);
    var bar = document.createElement("div");
    bar.className = "spread-arrival";
    bar.innerHTML = '<a href="#make"></a>';
    bar.firstChild.textContent = line;
    bar.setAttribute("style", "background:#14213d;color:#fff;text-align:center;padding:11px 16px;font:16px Georgia,serif");
    bar.firstChild.setAttribute("style", "color:#fff;text-decoration:underline;text-underline-offset:3px");
    document.body.insertBefore(bar, document.body.firstChild);
    try {   // tidy the address: a reload or a copy of it is not a second arrival
      p.delete("ref"); p.delete("from");
      var q = p.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) { }
  }

  function fitFont(g, text, maxW, size, style) {
    var s = size; g.font = style.replace("%s", s);
    while (g.measureText(text).width > maxW && s > 30) { s -= 2; g.font = style.replace("%s", s); }
    if (g.measureText(text).width > maxW) {   // still too long (a very long name): shorten with an ellipsis
      var t = text; while (t.length > 4 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1);
      return t + "…";
    }
    return text;
  }

  // opts: { headline, sub, footer, address }
  function card(src, opts) {
    var W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    var maxW = 900, maxH = 760, k = Math.min(maxW / src.width, maxH / src.height, 1);
    var pw = Math.round(src.width * k), ph = Math.round(src.height * k);
    var block = 120 + ph + 120, top = Math.round((H - 130 - block) / 2) + 20;   // headline + picture + line, centred above the footer
    var px = Math.round((W - pw) / 2), py = top + 120;
    g.fillStyle = "#f5f0e6"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#14213d"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    var head = fitFont(g, opts.headline, 980, 58, "italic %spx Georgia, serif");
    g.fillText(head, W / 2, top + 60);
    g.save(); g.shadowColor = "rgba(0,0,0,0.18)"; g.shadowBlur = 24; g.shadowOffsetY = 8;
    g.drawImage(src, px, py, pw, ph); g.restore();
    // the web address, small, along the bottom edge of the picture itself (in its own paper margin)
    var u = ph, band = 0.115 * u, ay = py + ph - band * 0.42;
    g.font = Math.max(14, Math.round(u * 0.026)) + "px Georgia, serif";
    g.fillStyle = "rgba(20,33,61,0.78)"; g.fillText(opts.address, W / 2, ay);
    if (opts.sub) { g.fillStyle = "#14213d"; g.font = "36px Georgia, serif"; g.fillText(fitFont(g, opts.sub, 980, 36, "%spx Georgia, serif"), W / 2, py + ph + 80); }
    g.fillStyle = "#b8913b"; g.font = "32px Georgia, serif";
    g.fillText(fitFont(g, opts.footer, 1000, 32, "%spx Georgia, serif"), W / 2, H - 95);
    return new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.9); });
  }

  // share(blob, fileName, headline, product, gentle): native share with the card and the link where the device can;
  // otherwise reveal the Save and Copy buttons. Returns "shared", "cancelled" or "fallback".
  async function share(blob, fileName, headline, product, gentle) {
    var url = shareLink(product), file = new File([blob], fileName, { type: "image/jpeg" });
    var data = { files: [file], title: headline, text: gentle ? headline + "\n" + url : headline + "\nMake yours free: " + url };   // no sales line next to a memory
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share(data); return "shared"; }
    } catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    return "fallback";
  }

  window.lisSpread = { count: count, arrival: arrival, card: card, share: share, shareLink: shareLink };
})();
