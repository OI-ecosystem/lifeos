// Alpha333 share strip (Spread Layer, Wave 1B, 30 Dec 2026).
// Any element with class "share-strip" and data-from="<page>" gets a Share button (where the phone or
// browser can share) and a Copy link button. The link shared is this page's own address with
// ?ref=share&from=<page>. It never carries a partner tag, a name or anything the visitor typed.
// Nothing is stored on the device.
(function () {
  "use strict";
  var css = ".share-strip{margin:36px 0 8px;padding:18px 20px;border:1px solid rgba(0,0,0,.12);border-radius:6px;text-align:center}" +
    ".share-strip p{margin:0 0 12px;font-size:16px}" +
    ".share-strip button{font:inherit;font-size:15px;padding:9px 18px;margin:4px 6px;border-radius:3px;cursor:pointer;" +
    "border:1px solid currentColor;background:transparent;color:inherit}" +
    ".share-strip button:hover{background:rgba(0,0,0,.05)}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function linkFor(from) {
    var c = document.querySelector('link[rel="canonical"]');
    var base = (c && c.href) || (location.origin + location.pathname);
    return base.split("#")[0].split("?")[0] + "?ref=share&from=" + encodeURIComponent(from);
  }

  document.querySelectorAll(".share-strip[data-from]").forEach(function (box) {
    var from = box.getAttribute("data-from"), url = linkFor(from);
    var title = box.getAttribute("data-title") || document.title;
    var share = box.querySelector('[data-act="share"]'), copy = box.querySelector('[data-act="copy"]');
    if (share) {
      if (navigator.share) {
        share.addEventListener("click", function () { navigator.share({ title: title, url: url }).catch(function () {}); });
      } else { share.hidden = true; }
    }
    if (copy) {
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "Link copied"; setTimeout(function () { copy.textContent = "Copy link"; }, 2500); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () { window.prompt("Copy this link:", url); });
        } else { window.prompt("Copy this link:", url); }
      });
    }
  });
})();
