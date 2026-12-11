/* Phones: a bar pinned to the bottom of a game page with the page's own
   "check your account" link to the Telegram bot. It reuses the page's
   button (same localized text, same deep link), shows only after the reader
   has scrolled past the first screen, and hides while another bot button is
   already on screen. No popup, nothing over the first screen. Styles live
   here so a cached older stylesheet can never leave the bar unstyled. */
(function () {
  var src = document.querySelector(".report-cta .btn-primary") || document.querySelector(".g-exact .btn-primary");
  if (!src || !("IntersectionObserver" in window)) return;

  var css = document.createElement("style");
  css.textContent =
    ".gav-sbar{position:fixed;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:150;" +
    "display:none;opacity:0;transform:translateY(12px);transition:opacity .2s ease,transform .2s ease}" +
    ".gav-sbar a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:10px 16px;" +
    "border-radius:14px;background:linear-gradient(135deg,#0E7490,#1D4ED8);color:#fff;font-weight:800;font-size:16px;" +
    "line-height:1.2;text-align:center;text-decoration:none;box-shadow:0 10px 30px rgba(0,0,0,.55)}" +
    "@media (max-width:860px){.gav-sbar{display:block}.gav-sbar.on{opacity:1;transform:none}" +
    ".gav-sbar:not(.on){pointer-events:none;visibility:hidden}" +
    "body.gav-sbar-on .fresh-news-fab{bottom:calc(84px + env(safe-area-inset-bottom))}" +
    "body.gav-sbar-on{padding-bottom:76px}}" +
    "@media (prefers-reduced-motion:reduce){.gav-sbar{transition:none}}";
  document.head.appendChild(css);

  var bar = document.createElement("div");
  bar.className = "gav-sbar";
  var a = document.createElement("a");
  a.href = src.href;
  a.rel = "noopener noreferrer";
  a.setAttribute("data-event", "cta_to_bot_bar");
  a.textContent = "📸 " + src.textContent.trim();
  bar.appendChild(a);
  document.body.appendChild(bar);

  var shown = {}, scrolled = false;
  var update = function () {
    var onScreen = false;
    for (var k in shown) if (shown[k]) onScreen = true;
    var on = scrolled && !onScreen;
    bar.classList.toggle("on", on);
    document.body.classList.toggle("gav-sbar-on", on);
    a.tabIndex = on ? 0 : -1;
  };

  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { shown[e.target.dataset.gavSbar] = e.isIntersecting; });
    update();
  });
  var i = 0;
  document.querySelectorAll(".btn-primary[href*='t.me/'], .vc-sliders, footer").forEach(function (el) {
    el.dataset.gavSbar = String(i++);
    io.observe(el);
  });

  var onScroll = function () {
    var s = window.scrollY > window.innerHeight * 0.9;
    if (s !== scrolled) { scrolled = s; update(); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
