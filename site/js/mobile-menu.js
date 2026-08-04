(function () {
  'use strict';

  var burger = document.querySelector('.header__burger');
  var menu = document.querySelector('.header__mobile-menu');
  if (!burger || !menu) return;

  var body = document.body;

  /* v30: × кнопка закрытия меню — вставляется первым элементом,
     позиционируется слева выключкой над "home". Клик закрывает меню. */
  var closeBtn = document.createElement('button');
  closeBtn.className = 'header__mobile-menu-close';
  closeBtn.setAttribute('aria-label', 'Close menu');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  menu.insertBefore(closeBtn, menu.firstChild);
  closeBtn.addEventListener('click', function () { closeMenu(); });

  function openMenu() {
    menu.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-hidden', 'false');
    body.classList.add('is-menu-open');
  }

  function closeMenu() {
    menu.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-menu-open');
  }

  function toggleMenu() {
    if (menu.classList.contains('is-open')) closeMenu();
    else openMenu();
  }

  burger.addEventListener('click', function (e) {
    e.stopPropagation();
    toggleMenu();
  });

  menu.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu();
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 768 && menu.classList.contains('is-open')) closeMenu();
  });
})();


/* ─── Active nav highlight — mark current page's nav-line as .nav-line--active ─── */
(function () {
  var path = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  /* Homepage — no active state per design */
  if (path === '' || path === 'index.html') return;
  var links = document.querySelectorAll('.header__nav .nav-line');
  for (var i = 0; i < links.length; i++) {
    var href = (links[i].getAttribute('href') || '').toLowerCase();
    /* Exact filename match; hash-anchors like index.html#contacts never match a page path */
    if (href === path) links[i].classList.add('nav-line--active');
  }
}());
