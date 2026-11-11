// ─── Wallpapers page ─────────────────────────────────────────────
// Detail view only.
//  Upper carousel: JS-driven translateX (mirrors print-shop .ps-col-nav).
//    Inner .wp-detail-nav__track is translated via transform with
//    `transition: transform 0.6s ease` — identical feel to print-shop.
//    Infinite loop via ±BUF_nav clones at each end; when transitionend
//    lands outside [BUF_nav, BUF_nav + N_nav), curNavPos is snapped
//    back by ±N_nav with `transition: none` — pixel-identical clones
//    make the jump invisible.
//    Click on the already-active card scrolls the page down to grid.
//    Touch swipe (mobile): dx > 25px → next/prev collection.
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
    'waves':        'data/collection-preview/waves.jpg',
    'spheres':      'data/collection-preview/spheres.jpg',
    'astro':        'data/collection-preview/astro.jpg',
    'solaris':      'data/collection-preview/solaris.jpg',
    'urban':        'data/collection-preview/urban.jpg',
    'alien-puddle': 'data/collection-preview/alien-puddle.jpg',
    'bubbles':      'data/collection-preview/bubbles.jpg',
    'sve-mir':      'data/collection-preview/sve-mir.jpg'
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

  /* Dynamic price display: per-collection base (6 € or 8 € — read from data);
     if cart has ≥1 item AND this item is not in cart yet, show <base> struck
     through + <base × 0.75 rounded>. Kept in sync via cart:change. */
  function itemBasePrice(itemId) {
    if (!data || !data.items) return 0;
    for (var i = 0; i < data.items.length; i++) {
      if (data.items[i].id === itemId) {
        var s = String(data.items[i].price).replace(/[^0-9.]/g, '');
        return parseInt(s, 10) || 0;
      }
    }
    return 0;
  }
  function priceMarkupFor(itemId) {
    var base = itemBasePrice(itemId);
    if (base === 0) return 'Free';
    var cart = window.CART;
    var cartHas    = cart && cart.count() > 0;
    var thisInCart = cart && cart.has(itemId);
    if (cartHas && !thisInCart) {
      var discounted = Math.max(0, base - 2);   /* 8→6, 6→4 */
      return '<span class="wp-card__price-old">' + base + ' €</span>' +
             '<span class="wp-card__price-new">' + discounted + ' €</span>';
    }
    return base + ' €';
  }
  function refreshAllPrices() {
    var nodes = document.querySelectorAll('.wp-card__price[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].innerHTML = priceMarkupFor(nodes[i].getAttribute('data-id'));
    }
  }
  window.addEventListener('cart:change', refreshAllPrices);

  var currentFilter = null;


  // ═══════════════════════════════════════════════════════════════
  // CAROUSEL — JS-driven translateX with infinite clones
  //   Mirrors print-shop.js .ps-col-nav mechanics:
  //   inner track is translated; on transitionend if we're outside
  //   [BUF_nav, BUF_nav + N_nav) we jump back by ±N_nav — clones
  //   are pixel-identical so the reset is invisible.
  // ═══════════════════════════════════════════════════════════════

  var N_nav        = data.collections.length;
  /* Card 12.5vw + gap 1.04vw ≈ 13.54vw per slot (matches print-shop
     .ps-col-nav). Half viewport = 50vw → ~4 cards each side of centre;
     BUF_nav=4 covers that with safety. */
  var BUF_nav      = Math.min(4, data.collections.length);
  var navTrack     = null;
  var curNavPos    = 0;
  var lastNavClick = 0;               // debounce guard between clicks

  function getNavCardW() {
    return (navTrack && navTrack.children[0]) ? navTrack.children[0].offsetWidth : 0;
  }
  function getNavGap() {
    return navTrack ? (parseFloat(getComputedStyle(navTrack).columnGap) || 0) : 0;
  }
  function computeNavX(pos) {
    var navW  = detailNav ? detailNav.offsetWidth : 0;
    var cardW = getNavCardW();
    var gap   = getNavGap();
    return navW / 2 - pos * (cardW + gap) - cardW / 2;
  }
  function setNavPos(pos, animate) {
    if (!navTrack) return;
    curNavPos = pos;
    navTrack.style.transition = animate ? 'transform 0.6s ease' : 'none';
    navTrack.style.transform  = 'translateX(' + computeNavX(pos) + 'px)';
  }
  function goToNavCard(realIdx) {
    realIdx = ((realIdx % N_nav) + N_nav) % N_nav;
    var cur = ((curNavPos - BUF_nav) % N_nav + N_nav) % N_nav;
    if (realIdx === cur) return;
    var fwd = ((realIdx - cur) % N_nav + N_nav) % N_nav;
    var bwd = N_nav - fwd;
    setNavPos((fwd <= bwd) ? curNavPos + fwd : curNavPos - bwd, true);
  }

  function makeCard(col) {
    var card = document.createElement('button');
    card.type      = 'button';
    card.className = 'wp-detail-nav__card';
    card.setAttribute('data-col', col.id);
    card.setAttribute('aria-label', col.label);

    var imgWrap = document.createElement('div');
    imgWrap.className = 'wp-detail-nav__img-wrap';

    var img = document.createElement('img');
    img.className = 'wp-detail-nav__img';
    img.loading   = 'lazy';
    img.decoding  = 'async';
    img.alt       = col.label;
    img.src       = COLL_POSTER[col.id] || '';
    imgWrap.appendChild(img);

    /* Collection name overlay — visible on inactive cards; fades out when active */
    var name = document.createElement('span');
    name.className   = 'wp-detail-nav__name';
    name.textContent = col.label;
    if (col.id === 'sve-mir') name.style.textTransform = 'uppercase';
    imgWrap.appendChild(name);

    card.appendChild(imgWrap);

    card.addEventListener('click', function () {
      var now = Date.now();
      if (now - lastNavClick < 200) return;
      lastNavClick = now;
      if (col.id === currentFilter) {
        scrollPageToGrid();
        return;
      }
      showDetail(col.id, true);
    });
    return card;
  }

  function buildCarousel() {
    detailNav.innerHTML = '';
    navTrack = document.createElement('div');
    navTrack.className = 'wp-detail-nav__track';

    /* [last BUF clones] + [all real] + [first BUF clones].
       Modulo-safe: works when BUF_nav > N_nav (extra clones wrap around). */
    var arr = [], i;
    for (i = 0; i < BUF_nav; i++) arr.push(((N_nav - BUF_nav + i) % N_nav + N_nav) % N_nav);
    for (i = 0; i < N_nav;   i++) arr.push(i);
    for (i = 0; i < BUF_nav; i++) arr.push(i % N_nav);
    for (i = 0; i < arr.length; i++) {
      navTrack.appendChild(makeCard(data.collections[arr[i]]));
    }
    detailNav.appendChild(navTrack);

    navTrack.addEventListener('transitionend', function (e) {
      if (e.target !== navTrack || e.propertyName !== 'transform') return;
      var jumped = false;
      if (curNavPos < BUF_nav)                { curNavPos += N_nav; jumped = true; }
      else if (curNavPos >= BUF_nav + N_nav)  { curNavPos -= N_nav; jumped = true; }
      if (jumped) {
        navTrack.style.transition = 'none';
        navTrack.style.transform  = 'translateX(' + computeNavX(curNavPos) + 'px)';
        navTrack.offsetHeight;  /* force reflow so next animate starts clean */
      }
    });

    curNavPos = BUF_nav;
  }

  function setActive(colId) {
    if (!navTrack) return;
    var cards = navTrack.querySelectorAll('.wp-detail-nav__card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle(
        'wp-detail-nav__card--active',
        cards[i].getAttribute('data-col') === colId
      );
    }
  }

  function centerCollection(colId, animate) {
    var idx = -1;
    for (var i = 0; i < N_nav; i++) {
      if (data.collections[i].id === colId) { idx = i; break; }
    }
    if (idx === -1) return;
    if (animate) {
      goToNavCard(idx);
    } else {
      setNavPos(BUF_nav + idx, false);
    }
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
      /* Discount pricing: if cart already has ≥1 item AND this one isn't in it yet,
         show ~~€5~~ €3. Otherwise show base €5. data-id lets a cart:change
         listener update the price without re-rendering the whole grid. */
      foot.innerHTML =
        '<div class="wp-card__row">' +
          '<span class="wp-card__title">' + item.title + '</span>' +
          '<span class="wp-card__price" data-id="' + item.id + '">' + priceMarkupFor(item.id) + '</span>' +
        '</div>' +
        '<div class="wp-card__row">' +
          '<span class="wp-card__coll">collection: ' + (item.freeDownload ? '<span style="text-transform:uppercase">SVE MIR</span>' : item.collection) + '</span>' +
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
        /* PERF: predictive prefetch — на hover уже начинаем тянуть длинную версию
           через <link rel="prefetch">. Клик по карточке → поп-ап открывает
           уже кэшированное видео → первый кадр мгновенно.
           Prefetch делаем один раз per item (guard через dataset.prefetched). */
        function prefetchFull() {
          if (a.dataset.prefetched === '1') return;
          if (!it.videoFull) return;
          a.dataset.prefetched = '1';
          try {
            var l = document.createElement('link');
            l.rel = 'prefetch'; l.as = 'video'; l.href = encodePath(it.videoFull);
            document.head.appendChild(l);
          } catch (e) {}
        }
        cm.addEventListener('mouseenter', function () { prefetchFull(); playVid(); });
        cm.addEventListener('mouseleave', pauseVid);
        /* Touch: тактильный hover — палец на карточке = play, отпустил = pause.
           Пауза-и-восстановление первого кадра, тап открывает модал (обычный click). */
        cm.addEventListener('touchstart', function () { prefetchFull(); playVid(); }, { passive: true });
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
        /* Capitalize each word: "alien puddle" → "Alien Puddle" */
        var name = data.collections[i].label.replace(/\b\w/g, function (c) {
          return c.toUpperCase();
        });
        /* Fade out → swap text → fade in.  Sync w/ card __name fade (0.4s). */
        if (detailHeading.textContent === name) return;
        detailHeading.classList.add('wp-detail-heading--fading');
        setTimeout(function () {
          detailHeading.textContent = name;
          detailHeading.classList.remove('wp-detail-heading--fading');
        }, 400);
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
    setNavPos(curNavPos, false);   /* initial layout — position track at BUF_nav */

    /* Touch swipe on nav — port from print-shop.js, dx > 25px → next/prev.
       Tracks max |dx| over the whole gesture to catch fast/arced swipes. */
    (function () {
      var startX = 0, startY = 0, maxDx = 0, tracking = false;
      detailNav.addEventListener('touchstart', function (e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        maxDx = 0;
        tracking = true;
      }, { passive: true });
      detailNav.addEventListener('touchmove', function (e) {
        if (!tracking) return;
        var d = e.touches[0].clientX - startX;
        if (Math.abs(d) > Math.abs(maxDx)) maxDx = d;
      }, { passive: true });
      detailNav.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var dxEnd = e.changedTouches[0].clientX - startX;
        var dyEnd = e.changedTouches[0].clientY - startY;
        var dx = Math.abs(maxDx) >= Math.abs(dxEnd) ? maxDx : dxEnd;
        if (Math.abs(dx) < 25) return;
        if (Math.abs(dx) * 1.3 < Math.abs(dyEnd)) return;
        var cur = ((curNavPos - BUF_nav) % N_nav + N_nav) % N_nav;
        var next = (cur + (dx < 0 ? 1 : -1) + N_nav) % N_nav;
        showDetail(data.collections[next].id, true);
      }, { passive: true });
    }());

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
      setNavPos(curNavPos, false);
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
