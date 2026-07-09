// ─── Smooth scroll (lerp) ─────────────────────────────────────────
// Used by: media.html, print-shop.html, cart.html
// main-page.js has its own inline copy kept in sync with this.
(function () {
  var targetY  = window.scrollY;
  var currentY = window.scrollY;
  var ease     = 0.10;
  var running  = false;
  var ignoreScroll = 0;  // counts pending scroll events we triggered ourselves

  function step() {
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      ignoreScroll++;
      window.scrollTo(0, currentY);
      running = false;
      return;
    }
    currentY += diff * ease;
    ignoreScroll++;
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

  // Sync when native scroll occurs (scrollbar drag, keyboard arrows, touch swipe)
  window.addEventListener('scroll', function () {
    if (ignoreScroll > 0) { ignoreScroll--; return; }
    currentY = window.scrollY;
    targetY  = window.scrollY;
    running  = false;
  }, { passive: true });
}());
