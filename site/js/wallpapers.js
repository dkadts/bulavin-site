// ─── Wallpapers page ─────────────────────────────────────────────
// Detail view only.
//  Upper carousel: CSS scroll-snap keeps native wheel/touch scrolling.
//    On card CLICK a custom rAF-driven scroll animation replicates
//    print-shop's `transition: transform 0.6s ease` timing exactly.
//    Click is locked for the full 600ms animation.
//    Click on the already-active card scrolls the page down to grid.
//    Infinite loop: after user-driven scroll settles (150ms), if the
//    viewport centre is outside the real block, scrollLeft is snapped
//    by ±realWidth — clones are pixel-identical, jump is invisible.
//  Grid: per-item stop-frame poster where a curated JPG exists.
//    Otherwise <video preload="metadata"> shows the video's own first
//    frame. Video only plays on hover.
// External callers: window.wpShowDetail(colId).
// ────────────────────────────────────────────────────────────────

(function () {
  var data          = window.WALLPAPERS_DATA;
  var detailNav     = document.getElementById('wpDetailNav');
  var detailHeading = document.getElementById('wpDetailHeading');
  var grid          = document.getElementById('wpGrid');
  var backBtn       = document.getElementById('wpBackBtn');
  var siteHeader    = document.getElementById('siteHeader');
  if (!data || !detailNav || !grid) return;

  var COLL_POSTER = {
    'waves':        'data/wallpaper-posters/wprv-4.jpg',
    'spheres':      'data/wallpaper-posters/wprv-2.jpg',
    'astro':        'data/wallpaper-posters/wprv-0.jpg',
    'solaris':      'data/wallpaper-posters/wprv-8.jpg',
    'urban':        'data/wallpaper-posters/wprv-1.jpg',
    'alien-puddle': 'data/wallpaper-posters/wprv-10.jpg',
    'bubbles':      'data/wallpaper-posters/wprv-3.jpg'
  };

  var FRAMES_BASE = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/frames/';
  var FRAME_BY_ID = {
    'at01': 'aurora_I', 'at02': 'aurora_II', 'at03': 'moon',
    'sl01': 'lava_I',   'sl02': 'lava_II',   'sl03': 'solaris_I', 'sl04': 'solaris_II',
    'ur01': 'city17',   'ur02': 'firework',
    'ur03': 'neon_I',   'ur04': 'neon_II',   'ur05': 'neon_III'
  };

  function encodePath(raw) {
    // Full URL (R2, любой абсолютный) — не кодируем, иначе https:// ломается на https%3A//
    if (/^https?:\/\//i.test(raw)) return raw;
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  var currentFilter = null;


  // ═══════════════════════════════════════════════════════════════
  // CAROUSEL — timing constants + state
  // ═══════════════════════════════════════════════════════════════

  var N_COLS       = data.collections.length;
  var CAROUSEL_DUR = 900;        // ms — smoother/slower slide (было 600)
  var WRAP_SETTLE  = 250;        // ms — scroll-idle before wrap check (iOS snap-anim tail)
  var _realStart   = 0;
  var _realWidth   = 0;
  var _animating   = false;      // programmatic slide in flight (click lockout)
  var _wrapping    = false;      // wrap self-scroll (ignore in scroll handler)
  var _scrollTimer = null;

  // Cubic-bezier(0.25, 0.1, 0.25, 1) — this is what CSS `ease` maps to.
  // Newton-Raphson to invert x(t) then evaluate y — matches CSS transition
  // timing exactly for a 1:1 feel with print-shop's `transition ... ease`.
  var _bez = (function () {
    var x1 = 0.25, y1 = 0.1, x2 = 0.25, y2 = 1;
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function bx_t(t) { return ((ax * t + bx) * t + cx) * t; }
    function by_t(t) { return ((ay * t + by) * t + cy) * t; }
    function bxd_t(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function ease(x) {
      var t = x;
      for (var i = 0; i < 6; i++) {
        var dx = bx_t(t) - x;
        if (Math.abs(dx) < 1e-6) break;
        t -= dx / bxd_t(t);
      }
      return by_t(t);
    };
  }());

  function smoothScrollTo(target, done) {
    var start = detailNav.scrollLeft;
    var change = target - start;
    if (Math.abs(change) < 0.5) { if (done) done(); return; }
    var startTime = performance.now();
    _animating = true;
    function step(now) {
      var t = Math.min((now - startTime) / CAROUSEL_DUR, 1);
      detailNav.scrollLeft = start + change * _bez(t);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        _animating = false;
        if (done) done();
      }
    }
    requestAnimationFrame(step);
  }


  // ═══════════════════════════════════════════════════════════════
  // CAROUSEL — DOM build (real + 2× clones for infinite loop)
  // ═══════════════════════════════════════════════════════════════

  function makeCard(col, isClone) {
    var card = document.createElement('button');
    card.type      = 'button';
    card.className = 'wp-detail-nav__card';
    card.setAttribute('data-col', col.id);
    card.setAttribute('aria-label', col.label);
    if (isClone) card.setAttribute('data-clone', '');

    var img = document.createElement('img');
    img.className = 'wp-detail-nav__img';
    img.loading   = 'lazy';
    img.decoding  = 'async';
    img.alt       = col.label;
    img.src       = COLL_POSTER[col.id] || '';
    card.appendChild(img);

    card.addEventListener('click', onCardClick);
    return card;
  }

  function onCardClick(e) {
    if (_animating) return;                      // 600ms lockout
    var card = e.currentTarget;
    var colId = card.getAttribute('data-col');
    if (colId === currentFilter) {
      scrollPageToGrid();                        // click on active → jump to grid
      return;
    }
    showDetail(colId, true);
  }

  function buildCarousel() {
    detailNav.innerHTML = '';
    var frag = document.createDocumentFragment(), i;
    for (i = 0; i < N_COLS; i++) frag.appendChild(makeCard(data.collections[i], true));
    for (i = 0; i < N_COLS; i++) frag.appendChild(makeCard(data.collections[i], false));
    for (i = 0; i < N_COLS; i++) frag.appendChild(makeCard(data.collections[i], true));
    detailNav.appendChild(frag);
  }

  function measureCarousel() {
    var cards = detailNav.querySelectorAll('.wp-detail-nav__card');
    if (cards.length < N_COLS * 2 + 1) return;
    var firstReal = cards[N_COLS];
    var cardW = firstReal.offsetWidth;
    var gap   = parseFloat(getComputedStyle(detailNav).columnGap
                        || getComputedStyle(detailNav).gap) || 0;
    _realStart = firstReal.offsetLeft;
    _realWidth = N_COLS * (cardW + gap);
  }

  function findRealCard(colId) {
    var reals = detailNav.querySelectorAll('.wp-detail-nav__card:not([data-clone])');
    for (var i = 0; i < reals.length; i++) {
      if (reals[i].getAttribute('data-col') === colId) return reals[i];
    }
    return null;
  }

  function centerCollection(colId, animate) {
    var target = findRealCard(colId);
    if (!target) return;
    var targetLeft = target.offsetLeft - (detailNav.clientWidth - target.offsetWidth) / 2;
    if (animate) {
      smoothScrollTo(targetLeft);
    } else {
      _wrapping = true;
      detailNav.scrollLeft = targetLeft;
      requestAnimationFrame(function () { _wrapping = false; });
    }
  }

  function setActive(colId) {
    var cards = detailNav.querySelectorAll('.wp-detail-nav__card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle(
        'wp-detail-nav__card--active',
        cards[i].getAttribute('data-col') === colId && !cards[i].hasAttribute('data-clone')
      );
    }
  }


  // ═══════════════════════════════════════════════════════════════
  // INFINITE LOOP — wrap after scroll settles (150 ms idle)
  //   Waiting for settle avoids fighting the browser's own snap /
  //   momentum and eliminates the visible "return to start" glitch.
  // ═══════════════════════════════════════════════════════════════

  function performWrap() {
    if (_animating || _wrapping || !_realWidth) return;
    var viewportCenter = detailNav.scrollLeft + detailNav.clientWidth / 2;
    var rel = viewportCenter - _realStart;
    if (rel < 0) {
      _wrapping = true;
      detailNav.scrollLeft += _realWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { _wrapping = false; });
      });
    } else if (rel >= _realWidth) {
      _wrapping = true;
      detailNav.scrollLeft -= _realWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { _wrapping = false; });
      });
    }
  }

  /* После свайпа — активной становится карточка, ближайшая к центру viewport.
     Обновляем heading + grid без повторного скролла (пользователь уже сам
     остановился в нужной позиции — второй скролл был бы визуально резким). */
  function updateActiveFromScroll() {
    if (_animating || _wrapping || !_realWidth) return;
    var viewportMid = detailNav.scrollLeft + detailNav.clientWidth / 2;
    var reals = detailNav.querySelectorAll('.wp-detail-nav__card:not([data-clone])');
    var closest = null, minDist = Infinity;
    for (var i = 0; i < reals.length; i++) {
      var c = reals[i];
      var mid = c.offsetLeft + c.offsetWidth / 2;
      var d = Math.abs(mid - viewportMid);
      if (d < minDist) { minDist = d; closest = c; }
    }
    if (!closest) return;
    var colId = closest.getAttribute('data-col');
    if (colId === currentFilter) return;
    currentFilter = colId;
    setActive(colId);
    updateHeading(colId);
    renderGrid(colId);
  }

  function onScroll() {
    if (_animating || _wrapping) return;
    if (_scrollTimer) clearTimeout(_scrollTimer);
    _scrollTimer = setTimeout(function () {
      /* Порядок важен: performWrap синхронно ставит _wrapping = true,
         из-за чего updateActiveFromScroll ретёрнится. Сначала active. */
      updateActiveFromScroll();
      performWrap();
    }, WRAP_SETTLE);
  }


  // ═══════════════════════════════════════════════════════════════
  // GRID — lazy per-collection render
  //   Curated frame present → preload="none" + poster JPG.
  //   No curated frame     → preload="metadata" + src (browser paints
  //                          the video's own first frame, unique per
  //                          item, ~50 KB fetch).
  //   Hover                → set src (if lazy), play().
  //   Leave                → pause + rewind.
  // ═══════════════════════════════════════════════════════════════

  /* Lazy loader — src/poster подставляются только при приближении к viewport.
     Верх страницы (nav-карусель, первые карточки грида) грузится сразу,
     остальное — по мере прокрутки. rootMargin 400px даёт запас на быстрый скролл. */
  var lazyIO = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          if (!e.isIntersecting) continue;
          var v = e.target;
          if (v.dataset.pendingPoster && !v.getAttribute('poster')) {
            v.setAttribute('poster', v.dataset.pendingPoster);
          }
          if (v.dataset.pendingSrc && !v.getAttribute('src')) {
            v.setAttribute('src', v.dataset.pendingSrc);
            try { v.load(); } catch (err) {}
          }
          lazyIO.unobserve(v);
        }
      }, { rootMargin: '400px 0px' })
    : null;

  function renderGrid(colId) {
    grid.innerHTML = '';
    var frag = document.createDocumentFragment();
    var pendingObserve = [];

    for (var i = 0; i < data.items.length; i++) {
      var item = data.items[i];
      if (item.collection !== colId) continue;

      var article = document.createElement('article');
      article.className = 'wp-card';
      article.setAttribute('data-id', item.id);

      var cardMedia = document.createElement('div');
      cardMedia.className = 'wp-card__media';

      var video = document.createElement('video');
      video.className = 'wp-card__video';
      video.muted     = true;
      video.loop      = true;
      video.setAttribute('playsinline', '');

      var videoUrl = encodePath(item.video);
      video.dataset.src = videoUrl;

      var frameKey = FRAME_BY_ID[item.id];
      if (frameKey) {
        video.setAttribute('preload', 'none');
        /* Poster deferred → IntersectionObserver назначит при подходе к viewport */
        video.dataset.pendingPoster = encodePath(FRAMES_BASE + frameKey + '.jpg');
      } else {
        /* Нет curated frame — уникальный первый кадр каждого видео через seek
           на 0.1s. Collection poster НЕ используем как fallback: иначе все
           карточки коллекции показывают одну и ту же картинку.
           TODO: сгенерировать per-item постеры для оставшихся коллекций
           (spheres/waves/alien-puddle/bubbles) — тогда убрать currentTime seek. */
        video.setAttribute('preload', 'metadata');
        /* Src deferred → IO подставит + вызовет .load(); seek после metadata */
        video.dataset.pendingSrc = videoUrl;
        video.addEventListener('loadedmetadata', function () {
          try { video.currentTime = 0.1; } catch (e) {}
        });
      }
      pendingObserve.push(video);

      cardMedia.appendChild(video);

      var foot = document.createElement('footer');
      foot.className = 'wp-card__foot';
      foot.innerHTML =
        '<div class="wp-card__row">' +
          '<span class="wp-card__title">' + item.title + '</span>' +
          '<span class="wp-card__price">' + item.price + '</span>' +
        '</div>' +
        '<div class="wp-card__row">' +
          '<span class="wp-card__coll">collection: ' + item.collection + '</span>' +
          (item.badge ? '<span class="wp-badge">' + item.badge + '</span>' : '') +
        '</div>';

      article.appendChild(cardMedia);
      article.appendChild(foot);
      frag.appendChild(article);

      (function (v, cm, a, it) {
        function playVid() {
          if (!v.getAttribute('src') && v.dataset.src) {
            v.setAttribute('src', v.dataset.src);
            try { v.load(); } catch (e) {}
          }
          v.play().catch(function () {});
        }
        function pauseVid() {
          v.pause();
          try { v.currentTime = 0; } catch (e) {}
        }
        cm.addEventListener('mouseenter', playVid);
        cm.addEventListener('mouseleave', pauseVid);
        /* Touch: тактильный hover — палец на карточке = play, отпустил = pause.
           Пауза-и-восстановление первого кадра, тап открывает модал (обычный click). */
        cm.addEventListener('touchstart', playVid, { passive: true });
        cm.addEventListener('touchend',   pauseVid, { passive: true });
        cm.addEventListener('touchcancel', pauseVid, { passive: true });
        a.addEventListener('click', function () {
          if (typeof window.openProductModal === 'function') window.openProductModal(it);
        });
      }(video, cardMedia, article, item));
    }

    grid.appendChild(frag);

    /* Observe after DOM insertion (elements must be in tree for IO to fire).
       Fallback: если IO не поддерживается — eager-fill сразу. */
    if (lazyIO) {
      for (var k = 0; k < pendingObserve.length; k++) lazyIO.observe(pendingObserve[k]);
    } else {
      for (var k = 0; k < pendingObserve.length; k++) {
        var v = pendingObserve[k];
        if (v.dataset.pendingPoster) v.setAttribute('poster', v.dataset.pendingPoster);
        if (v.dataset.pendingSrc)    { v.setAttribute('src', v.dataset.pendingSrc); try { v.load(); } catch (e) {} }
      }
    }

    /* v32: bulletproof card-media equalizer. iOS Safari игнорирует aspect-ratio
       вместе с contain: layout paint → карточки разного размера. Меряем реальную
       ширину первой карточки и применяем 9:16 height inline ко всем media. */
    requestAnimationFrame(equalizeMedia);
  }

  function equalizeMedia() {
    if (!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches)) return;
    var medias = grid.querySelectorAll('.wp-card__media');
    if (!medias.length) return;
    var w = medias[0].offsetWidth;
    if (!w) return;
    var h = Math.round(w * 16 / 9);
    for (var i = 0; i < medias.length; i++) {
      medias[i].style.height = h + 'px';
    }
  }
  window.addEventListener('resize', function () { setTimeout(equalizeMedia, 150); });


  // ═══════════════════════════════════════════════════════════════
  // Public API + helpers
  // ═══════════════════════════════════════════════════════════════

  function updateHeading(colId) {
    if (!detailHeading) return;
    for (var i = 0; i < data.collections.length; i++) {
      if (data.collections[i].id === colId) {
        detailHeading.textContent = data.collections[i].label;
        return;
      }
    }
  }

  function scrollPageToGrid() {
    var headerH = siteHeader ? siteHeader.offsetHeight : 0;
    var top = grid.getBoundingClientRect().top + window.scrollY - headerH;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  function showDetail(colId, animate) {
    currentFilter = colId;
    setActive(colId);
    updateHeading(colId);
    renderGrid(colId);
    centerCollection(colId, !!animate);
  }
  window.wpShowDetail = showDetail;

  if (backBtn) {
    backBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }


  // ═══════════════════════════════════════════════════════════════
  // Init
  // ═══════════════════════════════════════════════════════════════

  buildCarousel();
  requestAnimationFrame(function () {
    measureCarousel();
    detailNav.addEventListener('scroll', onScroll, { passive: true });
    // Debounced via main-page's global 150ms resize dispatcher.
    // Fallback: if main-page.js isn't loaded (e.g. direct visit to wallpapers.html),
    // register a local debouncer with same 150ms delay.
    var onResize = window.__onResize;
    if (!onResize) {
      var _t = null;
      onResize = function (fn) {
        window.addEventListener('resize', function () {
          if (_t) clearTimeout(_t);
          _t = setTimeout(function () { _t = null; fn(); }, 150);
        }, { passive: true });
      };
    }
    onResize(function () {
      measureCarousel();
      centerCollection(currentFilter, false);
    });
    /* Hash-роутинг:
       #<collection_id>  → открыть коллекцию (напр. wallpapers.html#waves)
       #<item_id>        → открыть коллекцию + popup для товара (напр. #wv01)
       (item ids уникальные, ищем в data.items) */
    var validIds = data.collections.map(function (c) { return c.id; });
    function applyHash(animate) {
      var h = (window.location.hash || '').slice(1);
      if (!h) { if (currentFilter !== 'waves') showDetail('waves', false); return; }
      /* 1) matches collection id → open collection */
      if (validIds.indexOf(h) !== -1) {
        if (h !== currentFilter) showDetail(h, animate);
        return;
      }
      /* 2) matches item id → find its collection, open collection + popup */
      var item = null;
      for (var i = 0; i < data.items.length; i++) {
        if (data.items[i].id === h) { item = data.items[i]; break; }
      }
      if (item) {
        if (item.collection !== currentFilter) showDetail(item.collection, false);
        setTimeout(function () {
          if (window.openProductModal) window.openProductModal(item);
        }, 200);
        return;
      }
      /* 3) unknown → fallback */
      if (currentFilter !== 'waves') showDetail('waves', false);
    }
    applyHash(false);
    window.addEventListener('hashchange', function () { applyHash(true); });
  });
}());


// ─── Header hide/show on scroll ──────────────────────────────────
(function () {
  var header = document.getElementById('siteHeader');
  if (!header) return;

  var lastY   = window.scrollY;
  var trigger = 200;

  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (y < trigger) {
      header.classList.remove('header--hidden');
      header.classList.add('header--scrolled');
    } else if (y < lastY) {
      header.classList.remove('header--hidden');
      header.classList.add('header--scrolled');
    } else {
      header.classList.add('header--hidden');
    }
    lastY = y;
  }, { passive: true });
}());
