// ─── Page transition — white overlay slides in/out between pages ───
(function () {
  var overlay = document.createElement('div');
  overlay.className = 'page-trans';
  document.body.appendChild(overlay);

  // Entrance: overlay starts covering page (from bottom), then slides away upward
  overlay.classList.add('page-trans--in');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      overlay.classList.remove('page-trans--in');
      overlay.classList.add('page-trans--out');
    });
  });

  // On link click: slide overlay in from bottom, then navigate
  document.addEventListener('click', function (e) {
    var anchor = e.target.closest('a[href]');
    if (!anchor) return;
    var href = anchor.getAttribute('href');
    if (!href || href.charAt(0) === '#' || anchor.target === '_blank') return;
    if (/^(https?:|mailto:|tel:)/.test(href)) return;
    e.preventDefault();
    overlay.classList.remove('page-trans--out');
    overlay.classList.add('page-trans--in');
    setTimeout(function () { window.location.href = href; }, 480);
  });
}());
