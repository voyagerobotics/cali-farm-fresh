// Google tag (gtag.js) — deferred until browser is idle to avoid blocking LCP/INP
window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
window.gtag = gtag;
gtag("js", new Date());
gtag("config", "G-2NBDKNYY39", { transport_type: "beacon" });

(function () {
  var loaded = false;
  function loadGA() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=G-2NBDKNYY39";
    document.head.appendChild(s);
  }

  if ("requestIdleCallback" in window) {
    requestIdleCallback(loadGA, { timeout: 4000 });
  } else {
    window.addEventListener("load", function () {
      setTimeout(loadGA, 1500);
    });
  }

  // Also load on first user interaction (covers fast bounces)
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, loadGA, { once: true, passive: true });
  });
})();
