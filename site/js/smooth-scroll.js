// ─── Smooth scroll (lerp) ─────────────────────────────────────────
// Extracted from main-page.js; works on all site pages.
(function () {
  var targetY  = window.scrollY;
  var currentY = window.scrollY;
  var ease     = 0.10;
  var running  = false;

  function step() {
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      running = false;
      return;
    }
    currentY += diff * ease;
    window.scrollTo(0, currentY);
    requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (document.body.classList.contains('modal-open')) return;
    e.preventDefault();
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 40;
    if (e.deltaMode === 2) delta *= window.innerHeight;
    targetY = Math.max(0, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      targetY + delta
    ));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });
})();
