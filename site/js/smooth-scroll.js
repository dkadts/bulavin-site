// ─── Smooth scroll (lerp) — anti-drift + priority mode ────────────
// Used by: media.html, print-shop.html, cart.html, wallpapers.html (via main-page.js inline copy)
// main-page.js has its own inline copy kept in sync with this.
//
// Two known bugs this replaces:
// 1) `ignoreScroll` counter drifted whenever window.scrollTo(x, y) didn't
//    emit a scroll event (position unchanged) — subsequent real scrolls got
//    swallowed instead of syncing targetY, so state pulled the page back
//    to an old position. Replaced with an `expectedY` compare: if scrollY
//    differs from what we last wrote by > 2px, treat as user-initiated.
// 2) Programmatic scrollTo({behavior:'smooth'}) fought this lerp: browser
//    animation + wheel add-to-targetY sent the user back down. Now expose
//    window.smoothScrollTo(y, {priority:true}) — priority-mode scroll
//    suppresses wheel input until the lerp settles.
(function () {
  var targetY   = window.scrollY;
  var currentY  = window.scrollY;
  var expectedY = window.scrollY;
  var ease      = 0.08;             // was 0.10 — slightly slower for a smoother feel
  var running   = false;
  var priority  = false;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function step() {
    if (!running) return;
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY  = targetY;
      expectedY = Math.round(currentY);
      window.scrollTo(0, currentY);
      running  = false;
      priority = false;
      return;
    }
    currentY += diff * ease;
    expectedY = Math.round(currentY);
    window.scrollTo(0, currentY);
    requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (document.body.classList.contains('modal-open')) return;
    if (priority) { e.preventDefault(); return; }   // ignore wheel while priority scroll runs
    e.preventDefault();
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 40;
    if (e.deltaMode === 2) delta *= window.innerHeight;
    targetY = Math.max(0, Math.min(maxScroll(), targetY + delta));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });

  // Sync when a scroll happens that we didn't originate.
  // Anti-drift: compare scrollY to expectedY. Own scrollTo call -> match.
  // User scrollbar/keys/touch -> mismatch -> sync state.
  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - expectedY) < 2) return;
    currentY  = window.scrollY;
    targetY   = window.scrollY;
    expectedY = window.scrollY;
    running   = false;
    priority  = false;
  }, { passive: true });

  // Public API — programmatic smooth scroll.
  // opts.priority = true: wheel input is ignored until this scroll completes.
  window.smoothScrollTo = function (y, opts) {
    opts = opts || {};
    targetY = Math.max(0, Math.min(maxScroll(), y | 0));
    if (opts.priority) priority = true;
    if (!running) { running = true; requestAnimationFrame(step); }
  };
}());
