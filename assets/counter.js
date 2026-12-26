(function () {
  // Keep the real, server-rendered numbers in the DOM at every moment.
  // Only animate their visual presentation; no false zero or live-region churn.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = document.querySelectorAll('.stat-num');
  if (!els.length || !('IntersectionObserver' in window)) return;

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      observer.unobserve(el);
      if (typeof el.animate !== 'function') return;
      el.animate(
        [{ transform: 'translateY(4px)' }, { transform: 'translateY(0)' }],
        { duration: 450, easing: 'ease-out' }
      );
    });
  }, { threshold: 0.5 });

  els.forEach(function (el) { observer.observe(el); });
})();
