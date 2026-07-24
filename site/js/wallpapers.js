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

  var FRAMES_BASE = '../visual/video wallpapers/frames/';
  var FRAME_BY_ID = {
    'at01': 'aurora_I', 'at02': 'aurora_II', 'at03': 'moon',
    'sl01': 'lava_I',   'sl02': 'lava_II',   'sl03': 'solaris_I', 'sl04': 'solaris_II',
    'ur01': 'city17',   'ur02': 'firework',
    'ur03': 'neon_I',   'ur04': 'neon_II',   'ur05': 'neon_III'
  };

  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  var currentFilter = 'waves';


  // ═══════════════════════════════════════════════════════════════
  // CAROUSEL — timing constants + state
  // ═══════════════════════════════════════════════════════════════

  var N_COLS       = data.collections.length;
  var CAROUSEL_DUR = 600;        // ms — matches print-shop ps-col-nav__track
  var WRAP_SETTLE  = 150;        // ms — scroll-idle before wrap check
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

  function onScroll() {
    if (_animating || _wrapping) return;
    if (_scrollTimer) clearTimeout(_scrollTimer);
    _scrollTimer = setTimeout(performWrap, WRAP_SETTLE);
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

  function renderGrid(colId) {
    grid.innerHTML = '';
    var frag = document.createDocumentFragment();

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
        video.poster = encodePath(FRAMES_BASE + frameKey + '.jpg');
      } else {
        video.setAttribute('preload', 'metadata');
        video.src = videoUrl;
      }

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
        cm.addEventListener('mouseenter', function () {
          if (!v.getAttribute('src') && v.dataset.src) {
            v.setAttribute('src', v.dataset.src);
            try { v.load(); } catch (e) {}
          }
          v.play().catch(function () {});
        });
        cm.addEventListener('mouseleave', function () {
          v.pause();
          try { v.currentTime = 0; } catch (e) {}
        });
        a.addEventListener('click', function () {
          if (typeof window.openProductModal === 'function') window.openProductModal(it);
        });
      }(video, cardMedia, article, item));
    }

    grid.appendChild(frag);
  }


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
      if (detailNav) detailNav.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    showDetail('waves', false);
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
