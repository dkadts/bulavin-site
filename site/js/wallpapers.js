// ─── Wallpapers page ─────────────────────────────────────────────
// Detail view is the ONLY view (overview was removed). Direct entry
// from any nav link opens the default collection (waves). External
// callers can still open a specific collection via window.wpShowDetail(id).
// ────────────────────────────────────────────────────────────────

(function () {
  var data          = window.WALLPAPERS_DATA;
  var detailEl      = document.getElementById('wpDetail');
  var detailNav     = document.getElementById('wpDetailNav');
  var detailHeading = document.getElementById('wpDetailHeading');
  var grid          = document.getElementById('wpGrid');
  var backBtn       = document.getElementById('wpBackBtn');
  if (!data || !detailEl || !grid) return;

  // Video cache map — initialised HERE (not later) so warmCollectionCache
  // called from showDetail() at init time doesn't hit a TypeError reading
  // properties of undefined.
  var _wpVideoCache = Object.create(null);   // colId -> [<video>...]

  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  // Static poster per collection — carousel now uses images, not videos, so first
  // paint is instant (7 JPGs << 7 video metadata fetches + decode).
  // Files at site/data/wallpaper-posters/wprv-N.jpg already exist (reused from
  // main-page.js — do NOT touch that block per user constraint).
  var POSTER_BY_COL = {
    'waves':        'data/wallpaper-posters/wprv-4.jpg',
    'spheres':      'data/wallpaper-posters/wprv-2.jpg',
    'astro':        'data/wallpaper-posters/wprv-0.jpg',
    'solaris':      'data/wallpaper-posters/wprv-8.jpg',
    'urban':        'data/wallpaper-posters/wprv-1.jpg',
    'alien-puddle': 'data/wallpaper-posters/wprv-10.jpg',
    'bubbles':      'data/wallpaper-posters/wprv-3.jpg'
  };

  // Shared cursor + role helpers (per-media state to avoid stale roles)
  var psCursor = document.getElementById('psCursor');

  // ─── Mode toggle ───────────────────────────────────────────────
  var currentFilter = 'waves';

  function showDetail(colId, opts) {
    opts = opts || {};
    // Warmup is opt-in. External callers (hover, click, product-modal wpShowDetail)
    // want a hot cache immediately. The init call passes { warm: false } — waving
    // .load() on 5 waves videos at page start hogs the connection pool and
    // blocks the metadata fetches for the visible carousel cards.
    if (opts.warm !== false && typeof warmCollectionCache === 'function') {
      warmCollectionCache(colId);
    }
    applyFilter(colId);
    setDetailNavActive(colId);
    // Force layout flush so detailNav.offsetWidth is non-zero before dnComputeX reads it.
    void detailNav.offsetHeight;
    dnCenterCol(colId, false);
    // Instant scroll on external switch — smooth scroll here fights with the
    // concurrent layout change (filter re-render) and produces jumps.
    window.scrollTo(0, 0);
  }
  // Expose for product-modal.js (DWC carousel click → jump to a specific collection's detail view)
  window.wpShowDetail = showDetail;


  // ═══════════════════════════════════════════════════════════════
  // Shared: collection list — used by DETAIL nav + cache warmup below
  // ═══════════════════════════════════════════════════════════════

  var cols = data.collections;
  var N    = cols.length;


  // ═══════════════════════════════════════════════════════════════
  // DETAIL — collection nav carousel (mirrors ps-col-nav)
  // ═══════════════════════════════════════════════════════════════

  var dnTrack  = null;
  var dnCurPos = 0;
  var dnN      = N;
  var dnBuf    = Math.min(4, N);   /* need 4 clones per side to fill visible area on both flanks */

  function buildDetailNav() {
    if (!detailNav) return;
    detailNav.innerHTML = '';

    var dnCursorRole = '{open}';
    // Track mouse position + hide cursor label on leave (once per detailNav)
    detailNav.onmousemove = function (e) {
      if (psCursor) { psCursor.style.left = e.clientX + 'px'; psCursor.style.top = e.clientY + 'px'; }
    };
    detailNav.onmouseleave = function () {
      if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
    };

    dnCurPos = dnBuf;
    dnTrack  = document.createElement('div');
    dnTrack.className = 'wp-detail-nav__track';

    var dnArr = [];
    for (var i = dnN - dnBuf; i < dnN; i++) dnArr.push(i);
    for (var i = 0; i < dnN; i++)           dnArr.push(i);
    for (var i = 0; i < dnBuf; i++)         dnArr.push(i);

    for (var ti = 0; ti < dnArr.length; ti++) {
      (function (col, realIdx) {
        var card = document.createElement('div');
        card.className = 'wp-detail-nav__card';
        card.setAttribute('data-col', col.id);
        // Stagger fade-in by real collection index (clones share a delay,
        // so the reveal looks continuous across buffer clones).
        card.style.animationDelay = (realIdx * 0.06) + 's';

        var media = document.createElement('div');
        media.className = 'wp-detail-nav__media';

        // Static <img> instead of <video> — one JPG poster per collection.
        // No metadata fetches, no decode, first paint is basically instant
        // once the ~30-80KB image loads.
        var img = document.createElement('img');
        img.className = 'wp-detail-nav__img';
        img.alt       = col.label;
        img.decoding  = 'async';
        img.loading   = 'eager';   /* carousel is above-the-fold — no benefit to lazy */
        img.src       = POSTER_BY_COL[col.id] || '';

        media.appendChild(img);

        // Collection name is NOT rendered inside the card any more — moved to
        // the separate .wp-detail-heading element below the carousel to match
        // print-shop and avoid the scale(1.04)+overflow-clip cutoff bug.
        card.appendChild(media);
        dnTrack.appendChild(card);

        function updateRole() {
          var sR = detailNav.getBoundingClientRect();
          var mR = media.getBoundingClientRect();
          // Edge cards keep custom {previous}/{next} label (OS cursor hidden).
          // Center card: no label, but restore OS pointer so hover reads as clickable.
          if (mR.left <= sR.left + mR.width * 0.5) {
            dnCursorRole = '{previous}';
            media.style.cursor = 'none';
            card.style.cursor  = 'none';
          } else if (mR.right >= sR.right - mR.width * 0.5) {
            dnCursorRole = '{next}';
            media.style.cursor = 'none';
            card.style.cursor  = 'none';
          } else {
            dnCursorRole = '';
            media.style.cursor = 'pointer';
            card.style.cursor  = 'pointer';
          }
        }

        function applyCursor() {
          if (!psCursor) return;
          if (dnCursorRole) {
            psCursor.textContent = dnCursorRole;
            psCursor.classList.add('pmod__cursor--visible');
          } else {
            psCursor.classList.remove('pmod__cursor--visible');
          }
        }

        // Card now shows a static image — no video play/pause. Only cursor
        // role bookkeeping remains for the {previous}/{next} hint labels.
        media.addEventListener('mouseenter', function () {
          updateRole();
          applyCursor();
        });
        media.addEventListener('mousemove', function () {
          updateRole();
          applyCursor();
        });
        media.addEventListener('mouseleave', function () {
          if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
        });

        card.addEventListener('click', function (e) {
          e.stopPropagation();
          // SEQUENTIAL: slide picked card to center -> then apply filter -> then smooth scroll.
          // Concurrent applyFilter + scroll caused height changes mid-scroll and visible jumps.
          if (typeof warmCollectionCache === 'function') warmCollectionCache(col.id);
          setDetailNavActive(col.id);

          var realIdx = 0;
          for (var i = 0; i < cols.length; i++) {
            if (cols[i].id === col.id) { realIdx = i; break; }
          }
          var curReal = ((dnCurPos - dnBuf) % dnN + dnN) % dnN;

          var openAndScroll = function () {
            // Lazy-render swap: wipe previous collection's DOM, build the new
            // one. Only the ~5 cards of the picked collection exist, so no
            // observer bookkeeping is needed. Carousel stays at top.
            applyFilter(col.id);
          };

          if (realIdx === curReal) {
            // Already centered — no slide needed, open + scroll immediately.
            openAndScroll();
            return;
          }

          // Off-center click: start slide, then open + scroll AFTER the slide transition ends.
          dnGoTo(col.id);
          var onSlideEnd = function (evt) {
            if (evt.target !== dnTrack || evt.propertyName !== 'transform') return;
            dnTrack.removeEventListener('transitionend', onSlideEnd);
            openAndScroll();
          };
          dnTrack.addEventListener('transitionend', onSlideEnd);
        });
      }(cols[dnArr[ti]], dnArr[ti]));
    }

    detailNav.appendChild(dnTrack);

    dnTrack.addEventListener('transitionend', function (e) {
      if (e.target !== dnTrack || e.propertyName !== 'transform') return;
      var jumped = false;
      if (dnCurPos < dnBuf)                { dnCurPos += dnN; jumped = true; }
      else if (dnCurPos >= dnBuf + dnN)    { dnCurPos -= dnN; jumped = true; }
      if (jumped) {
        dnTrack.style.transition = 'none';
        dnTrack.style.transform  = 'translateX(' + dnComputeX(dnCurPos) + 'px)';
        dnTrack.offsetHeight;
      }
    });

    requestAnimationFrame(function () { dnSetPos(dnBuf, false); });
  }

  function dnGetCardW() { return dnTrack && dnTrack.firstChild ? dnTrack.firstChild.offsetWidth : 0; }
  function dnGetGap()   { return dnTrack ? (parseFloat(window.getComputedStyle(dnTrack).columnGap) || 0) : 0; }
  function dnComputeX(pos) {
    var navW = detailNav ? detailNav.offsetWidth : 0;
    var cw   = dnGetCardW();
    var g    = dnGetGap();
    return navW / 2 - pos * (cw + g) - cw / 2;
  }
  function dnSetPos(pos, animate) {
    if (!dnTrack) return;
    dnCurPos = pos;
    dnTrack.style.transition = animate ? 'transform 0.6s ease' : 'none';
    dnTrack.style.transform  = 'translateX(' + dnComputeX(pos) + 'px)';
  }
  function dnGoTo(colId) {
    var realIdx = 0;
    for (var i = 0; i < cols.length; i++) { if (cols[i].id === colId) { realIdx = i; break; } }
    var cur = ((dnCurPos - dnBuf) % dnN + dnN) % dnN;
    if (realIdx === cur) return;
    var fwd = ((realIdx - cur) % dnN + dnN) % dnN;
    var bwd = dnN - fwd;
    dnSetPos((fwd <= bwd) ? dnCurPos + fwd : dnCurPos - bwd, true);
  }
  // Center a specific collection card without animation (used on initial detail-view show)
  function dnCenterCol(colId, animate) {
    var realIdx = 0;
    for (var i = 0; i < cols.length; i++) { if (cols[i].id === colId) { realIdx = i; break; } }
    dnSetPos(dnBuf + realIdx, !!animate);
  }

  function setDetailNavActive(colId) {
    if (!detailNav) return;
    // Update external heading with active collection label (mirrors ps-col-heading).
    if (detailHeading) {
      for (var ci = 0; ci < cols.length; ci++) {
        if (cols[ci].id === colId) { detailHeading.textContent = cols[ci].label; break; }
      }
    }
    detailNav.querySelectorAll('.wp-detail-nav__card').forEach(function (c) {
      c.classList.toggle('wp-detail-nav__card--active', c.getAttribute('data-col') === colId);
    });
  }

  buildDetailNav();
  window.addEventListener('resize', function () { dnSetPos(dnCurPos, false); });


  // ═══════════════════════════════════════════════════════════════
  // CATALOG GRID — LAZY render per collection.
  // Old approach built all 33 <article> up front (~330 DOM nodes) and
  // used IntersectionObserver to defer video src. Even that was slower
  // than print-shop because 33 <video preload="metadata"> siblings hold
  // state the browser tracks even when hidden. Now we build ONLY the
  // 4-6 cards of the current collection; switching a collection wipes
  // and re-renders. DOM stays tiny, first paint matches print-shop.
  // ═══════════════════════════════════════════════════════════════

  var _isFirstGridRender = true;

  function renderGridCollection(colId) {
    currentFilter = colId;

    grid.innerHTML = '';   // wipe previous collection

    var isFirst   = _isFirstGridRender;
    var baseDelay = isFirst ? 0.10 : 0;
    var perCard   = isFirst ? 0.03 : 0.02;
    _isFirstGridRender = false;

    var visibleIdx = 0;
    for (var i = 0; i < data.items.length; i++) {
      var item = data.items[i];
      if (item.collection !== colId) continue;

      var article = document.createElement('article');
      article.className = 'wp-card';
      article.setAttribute('data-collection', item.collection);
      article.setAttribute('data-id', item.id);
      article.style.animationDelay = (baseDelay + visibleIdx * perCard) + 's';
      visibleIdx++;

      var cardMedia = document.createElement('div');
      cardMedia.className = 'wp-card__media';

      var video = document.createElement('video');
      video.className = 'wp-card__video';
      video.muted     = true;
      video.loop      = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('preload', 'metadata');
      video.src = encodePath(item.video);
      cardMedia.appendChild(video);

      var foot = document.createElement('footer');
      foot.className = 'wp-card__foot';

      var row1 = document.createElement('div');
      row1.className = 'wp-card__row';
      row1.innerHTML =
        '<span class="wp-card__title">' + item.title + '</span>' +
        '<span class="wp-card__price">' + item.price + '</span>';

      var row2 = document.createElement('div');
      row2.className = 'wp-card__row';
      row2.innerHTML =
        '<span class="wp-card__coll">collection: ' + item.collection + '</span>' +
        (item.badge ? '<span class="wp-badge">' + item.badge + '</span>' : '');

      foot.appendChild(row1);
      foot.appendChild(row2);
      article.appendChild(cardMedia);
      article.appendChild(foot);
      grid.appendChild(article);

      (function (v, it) {
        cardMedia.addEventListener('mouseenter', function () {
          v.play().catch(function () {});
        });
        cardMedia.addEventListener('mouseleave', function () {
          v.pause();
          v.currentTime = 0;
        });
        article.addEventListener('click', function () {
          if (typeof window.openProductModal === 'function') {
            window.openProductModal(it);
          }
        });
      }(video, item));
    }
  }

  // Thin adapter kept for existing call sites (showDetail + carousel click
  // handler both call applyFilter). Real work is in renderGridCollection.
  function applyFilter(filter) {
    renderGridCollection(filter);
  }

  // Back-to-collections button — smooth scroll to the top of the carousel
  // (mirrors print-shop .ps-back-btn behaviour).
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (detailNav) detailNav.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Initial state — detail view is the ONLY view now, so open the default
  // collection (waves) immediately on page load. showDetail wires up filter,
  // active nav card, centering. warm:false at init so the heavy .load() calls
  // don't compete with the grid metadata fetches; hover/click on a collection
  // still warms its videos on demand.
  showDetail('waves', { warm: false });


  // ─── Per-collection eager cache — adapted from main-page.js wallpapers ───
  // main-page warms all 13 videos in one shot because it only has one active
  // stream at a time. Detail-view here has 33 items across 7 collections, so
  // warming everything up front competes for bandwidth with initial paint.
  //
  // Strategy: prime the CURRENT collection immediately (its grid + carousel
  // card will need it first), warm remaining collections progressively on
  // idle, and let hover intent jump the queue.
  // (_wpVideoCache initialised at the top of this IIFE so showDetail() at
  //  init time can call warmCollectionCache before this section runs.)

  function warmCollectionCache(colId) {
    if (_wpVideoCache[colId]) return;
    var bucket = [];
    _wpVideoCache[colId] = bucket;
    for (var i = 0; i < data.items.length; i++) {
      if (data.items[i].collection !== colId) continue;
      var pv = document.createElement('video');
      pv.muted   = true;
      pv.preload = 'auto';
      pv.src     = encodePath(data.items[i].video);
      try { pv.load(); } catch (e) {}
      bucket.push(pv);   // keep reference so the pending fetch is not GC'd
    }
  }

  // Background prime-all-collections REMOVED. It was scheduling 33 heavy
  // preload="auto" + .load() calls (5-6 per collection × 7 collections),
  // starting at window.load + 1200ms — running for many seconds and
  // hammering the connection pool while the user was already interacting.
  // Grid videos load via IntersectionObserver only for what's actually
  // visible; other collections warm up on hover intent (below) or click.
  // warmCollectionCache is still defined and called by user-driven paths.

  // Hover-intent priority: when the user hovers a collection card in the
  // detail-nav carousel, immediately warm that collection's videos so the
  // click that follows finds a hot cache.
  function attachHoverPrime(root) {
    if (!root) return;
    root.addEventListener('mouseover', function (e) {
      var card = e.target.closest('.wp-detail-nav__card');
      if (!card) return;
      var colId = card.getAttribute('data-col');
      if (colId) warmCollectionCache(colId);
    });
  }
  attachHoverPrime(detailNav);
}());


// ─── Header hide/show on scroll ──────────────────────────────────
(function () {
  var header = document.getElementById('siteHeader');
  if (!header) return;

  var lastY   = window.scrollY;
  var trigger = 200; // fixed px trigger — no more wp-header dependency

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
