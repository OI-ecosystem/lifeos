// Life in Shapes / Paw in Time — partner tag   VERSION 2.0 (22 Dec 2026)
// A link credits the visit it was clicked in, exactly as the partner terms say: a valid ?ref=p-...
// in the page address is kept in memory for this page visit only and passed to checkout. NOTHING is
// stored on the device - no cookies, no local storage - so there is nothing to consent to under PECR.
// Only tags that start "p-" and contain nothing but lowercase letters, numbers and hyphens
// (40 characters at most) count; every other value (for example ref=acis-email) is ignored.
// Buyers without a tag are completely unaffected.
(function () {
  "use strict";
  var OK = /^p-[a-z0-9-]{1,38}$/;   // "p-" + 1..38 more = 40 characters at most
  var tag = "";
  try { localStorage.removeItem("lis-partner"); } catch (e) { }   // tidy away any tag the short-lived 22 Dec version stored
  try {
    var v = new URLSearchParams(location.search).get("ref") || "";
    if (OK.test(v)) tag = v;   // in memory only; gone when the page is closed
  } catch (e) { }
  // The visit's tag, or "" when the visitor didn't arrive through a partner link.
  window.lisPartner = function () { return tag; };
})();
