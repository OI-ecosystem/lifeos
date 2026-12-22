// Life in Shapes / Paw in Time — partner tag   VERSION 1.0 (22 Dec 2026)
// If the address carries ?ref=p-..., remember it on this device for 30 days,
// so a later purchase can be credited to that partner. Only tags that start "p-" and contain
// nothing but lowercase letters, numbers and hyphens (40 characters at most) are kept; every
// other value (for example ref=acis-email) is ignored. Nothing else about the page changes,
// and buyers without a tag are completely unaffected.
(function () {
  "use strict";
  var OK = /^p-[a-z0-9-]{1,38}$/;            // "p-" + 1..38 more = 40 characters at most
  var KEY = "lis-partner";
  var DAYS30 = 30 * 24 * 60 * 60 * 1000;
  try {
    var q = new URLSearchParams(location.search);
    var tag = q.get("ref") || "";   // strict: ?ref= only (Garry, 22 Dec) - partner links are always ?ref=p-...
    if (OK.test(tag)) localStorage.setItem(KEY, JSON.stringify({ t: tag, exp: Date.now() + DAYS30 }));
  } catch (e) { /* storage blocked: the page works exactly as before, just without partner credit */ }
  // The current tag, or "" if none was ever saved or the 30 days are up.
  window.lisPartner = function () {
    try {
      var r = JSON.parse(localStorage.getItem(KEY) || "null");
      if (r && typeof r.t === "string" && OK.test(r.t) && Date.now() < r.exp) return r.t;
      localStorage.removeItem(KEY);
    } catch (e) { }
    return "";
  };
})();
