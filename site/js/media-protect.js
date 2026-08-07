/* Casual download protection for <video> and <img>:
   - blocks right-click "Save as…" (contextmenu)
   - blocks drag-to-desktop / drag-to-download (dragstart)
   Delegated on document → works for elements injected later (popup, carousel).

   NOT real DRM. Full paid videos live in a private R2 bucket (`bulavin-wallpapers/full/`)
   and are only reachable via short-lived presigned URLs issued by api/verify-payment.js
   after a verified PayPal transaction. Server-side privacy is what actually protects revenue;
   this file just raises the bar for casual "right-click → save" users. */
(function () {
  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'VIDEO' || t.tagName === 'IMG')) e.preventDefault();
  }, false);

  document.addEventListener('dragstart', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'VIDEO' || t.tagName === 'IMG')) e.preventDefault();
  }, false);
})();
