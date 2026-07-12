// ─── Wallpapers page ─────────────────────────────────────────────
// Overview mode : collection carousel + dots. Videos show first frame
//                 on load, play only on hover.
// Detail  mode  : nav carousel (7 collection cards, ps-col-nav style
//                 with vertical 9:16 videos) + grid.
// ────────────────────────────────────────────────────────────────

(function () {
  var data       = window.WALLPAPERS_DATA;
  var navEl      = document.getElementById('wpColNav');
  var dotsEl     = document.getElementById('wpColDots');
  var detailEl   = document.getElementById('wpDetail');
  var detailNav  = document.getElementById('wpDetailNav');
  var grid       = document.getElementById('wpGrid');
  if (!data || !navEl || !detailEl || !grid) return;

  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  function firstItemForCol(colId) {
    for (var i = 0; i < data.items.length; i++) {
      if (data.items[i].collection === colId) return data.items[i];
    }
    return null;
  }

  // Shared cursor + role helpers (per-media state to avoid stale roles)
  var psCursor = document.getElementById('psCursor');

  // ─── Mode toggle ───────────────────────────────────────────────
  var currentFilter = 'waves';

  function showDetail(colId) {
    applyFilter(colId);
    setDetailNavActive(colId);
    navEl.style.display    = 'none';
    if (dotsEl) dotsEl.style.display = 'none';
    detailEl.style.display = '';
    // Force layout flush so detailNav.offsetWidth is non-zero before dnComputeX reads it.
    // Setting display='' alone doesn't commit layout — reading offsetHeight does.
    void detailNav.offsetHeight;
    dnCenterCol(colId, false);
    // Instant scroll on overview→detail (mode switch, not a within-view navigation).
    // Smooth scroll here fights with the concurrent layout change and produces jumps.
    window.scrollTo(0, 0);
  }
  // Expose for product-modal.js (DWC carousel click → jump to a specific collection's detail view)
  window.wpShowDetail = showDetail;


  // ═══════════════════════════════════════════════════════════════
  // OVERVIEW — collection carousel (7 cards, 5 visible at a time)
  // ═══════════════════════════════════════════════════════════════

  var cols   = data.collections;
  var N      = cols.length;
  var BUF    = Math.min(4, N);
  var curPos = BUF;

  var track = document.createElement('div');
  track.className = 'wp-col-nav__track';

  var arr = [];
  for (var i = N - BUF; i < N; i++) arr.push(i);
  for (var i = 0; i < N; i++)       arr.push(i);
  for (var i = 0; i < BUF; i++)     arr.push(i);

  for (var t = 0; t < arr.length; t++) {
    (function (col, realIdx) {
      var firstItem = firstItemForCol(col.id);

      var card = document.createElement('div');
      card.className = 'wp-col-nav__card';
      // Stagger fade-up entrance based on real collection index (all clones of same collection share delay)
      card.style.animationDelay = (realIdx * 0.08) + 's';

      var media = document.createElement('div');
      media.className = 'wp-col-nav__media';

      var vid = null;
      if (firstItem) {
        vid = document.createElement('video');
        vid.className = 'wp-col-nav__video';
        vid.muted     = true;
        vid.loop      = true;
        vid.setAttribute('playsinline', '');
        // Only metadata (few KB) — first frame renders quickly, no full download until hover
        vid.preload   = 'metadata';
        vid.src = encodePath(firstItem.video);
        vid.addEventListener('loadeddata', function () {
          try { vid.currentTime = 0.1; } catch (e) {}
        });
        media.appendChild(vid);
      }

      var foot = document.createElement('div');
      foot.className = 'wp-col-nav__foot';
      foot.innerHTML = '<span class="wp-col-nav__name">' + col.label + '</span>';

      card.appendChild(media);
      card.appendChild(foot);
      track.appendChild(card);

      var localRole = '{open}';
      function updateRole() {
        var sR = navEl.getBoundingClientRect();
        var mR = media.getBoundingClientRect();
        if (mR.left <= sR.left + mR.width * 0.5)        localRole = '{previous}';
        else if (mR.right >= sR.right - mR.width * 0.5) localRole = '{next}';
        else                                              localRole = '{open}';
        if (psCursor) psCursor.textContent = localRole;
      }

      media.addEventListener('mouseenter', function () {
        if (vid) vid.play().catch(function () {});
        updateRole();
        if (psCursor) { psCursor.textContent = localRole; psCursor.classList.add('pmod__cursor--visible'); }
      });
      media.addEventListener('mousemove', function () {
        updateRole();
        if (psCursor) psCursor.textContent = localRole;
      });
      media.addEventListener('mouseleave', function () {
        if (vid) { vid.pause(); try { vid.currentTime = 0.1; } catch (e) {} }
        if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
      });

      card.addEventListener('click', function (e) {
        e.stopPropagation();
        if (localRole === '{previous}') { setPos(curPos - 1, true); return; }
        if (localRole === '{next}')     { setPos(curPos + 1, true); return; }
        showDetail(col.id);
      });
    }(cols[arr[t]], arr[t]));
  }

  navEl.appendChild(track);

  navEl.onmousemove = function (e) {
    if (psCursor) { psCursor.style.left = e.clientX + 'px'; psCursor.style.top = e.clientY + 'px'; }
  };
  navEl.onmouseleave = function () {
    if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
  };

  // Build dots — one per collection
  if (dotsEl) {
    dotsEl.innerHTML = '';
    for (var d = 0; d < N; d++) {
      (function (idx) {
        var dot = document.createElement('span');
        dot.className = 'mp-dot' + (idx === 0 ? ' mp-dot--active' : '');
        dot.addEventListener('click', function () { goTo(idx); });
        dotsEl.appendChild(dot);
      }(d));
    }
  }

  function updateDots() {
    if (!dotsEl) return;
    var real = ((curPos - BUF) % N + N) % N;
    var dotNodes = dotsEl.querySelectorAll('.mp-dot');
    for (var i = 0; i < dotNodes.length; i++) {
      dotNodes[i].classList.toggle('mp-dot--active', i === real);
    }
  }

  function goTo(realIdx) {
    realIdx = ((realIdx % N) + N) % N;
    var cur = ((curPos - BUF) % N + N) % N;
    if (realIdx === cur) return;
    var fwd = ((realIdx - cur) % N + N) % N;
    var bwd = N - fwd;
    setPos((fwd <= bwd) ? curPos + fwd : curPos - bwd, true);
  }

  function getCardW() { return track.firstChild ? track.firstChild.offsetWidth : 0; }
  function getGap()   { return parseFloat(window.getComputedStyle(track).columnGap) || 0; }
  function computeX(pos) {
    var padL = 5.208 / 100 * navEl.offsetWidth;
    return padL - pos * (getCardW() + getGap());
  }
  function setPos(pos, animate) {
    curPos = pos;
    track.style.transition = animate ? 'transform 0.6s ease' : 'none';
    track.style.transform  = 'translateX(' + computeX(pos) + 'px)';
    updateDots();
  }

  track.addEventListener('transitionend', function (e) {
    if (e.target !== track || e.propertyName !== 'transform') return;
    var jumped = false;
    if (curPos < BUF)           { curPos += N; jumped = true; }
    else if (curPos >= BUF + N) { curPos -= N; jumped = true; }
    if (jumped) {
      track.style.transition = 'none';
      track.style.transform  = 'translateX(' + computeX(curPos) + 'px)';
      track.offsetHeight;
    }
    updateDots();
  });

  requestAnimationFrame(function () { setPos(BUF, false); });
  window.addEventListener('resize', function () { setPos(curPos, false); });


  // ═══════════════════════════════════════════════════════════════
  // DETAIL — collection nav carousel (mirrors ps-col-nav)
  // ═══════════════════════════════════════════════════════════════

  var dnTrack  = null;
  var dnCurPos = 0;
  var dnN      = N;
  var dnBuf    = Math.min(4, N);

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
      (function (col) {
        var firstItem = firstItemForCol(col.id);

        var card = document.createElement('div');
        card.className = 'wp-detail-nav__card';
        card.setAttribute('data-col', col.id);

        var media = document.createElement('div');
        media.className = 'wp-detail-nav__media';

        var vid = null;
        if (firstItem) {
          vid = document.createElement('video');
          vid.className = 'wp-detail-nav__video';
          vid.muted     = true;
          vid.loop      = true;
          vid.setAttribute('playsinline', '');
          // Only metadata — quick first frame, no full download at page init
          vid.preload   = 'metadata';
          vid.src = encodePath(firstItem.video);
          vid.addEventListener('loadeddata', function () {
            try { vid.currentTime = 0.1; } catch (e) {}
          });
          media.appendChild(vid);
        }

        var name = document.createElement('span');
        name.className   = 'wp-detail-nav__name';
        name.textContent = col.label;

        card.appendChild(media);
        card.appendChild(name);
        dnTrack.appendChild(card);

        function updateRole() {
          var sR = detailNav.getBoundingClientRect();
          var mR = media.getBoundingClientRect();
          if (mR.left <= sR.left + mR.width * 0.5)        dnCursorRole = '{previous}';
          else if (mR.right >= sR.right - mR.width * 0.5) dnCursorRole = '{next}';
          else                                              dnCursorRole = '{open}';
          if (psCursor) psCursor.textContent = dnCursorRole;
        }

        media.addEventListener('mouseenter', function () {
          if (vid) vid.play().catch(function () {});
          updateRole();
          if (psCursor) { psCursor.textContent = dnCursorRole; psCursor.classList.add('pmod__cursor--visible'); }
        });
        media.addEventListener('mousemove', function () {
          updateRole();
          if (psCursor) psCursor.textContent = dnCursorRole;
        });
        media.addEventListener('mouseleave', function () {
          if (vid) { vid.pause(); try { vid.currentTime = 0.1; } catch (e) {} }
          if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
        });

        card.addEventListener('click', function (e) {
          e.stopPropagation();
          // SEQUENTIAL: slide picked card to center -> then apply filter -> then smooth scroll.
          // Concurrent applyFilter + scroll caused height changes mid-scroll and visible jumps.
          setDetailNavActive(col.id);

          var realIdx = 0;
          for (var i = 0; i < cols.length; i++) {
            if (cols[i].id === col.id) { realIdx = i; break; }
          }
          var curReal = ((dnCurPos - dnBuf) % dnN + dnN) % dnN;

          var openAndScroll = function () {
            applyFilter(col.id);
            // Wait one frame for the filtered grid to lay out, then smooth scroll to top
            // so the animation runs against a stable page height (no snap/jump).
            requestAnimationFrame(function () {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            });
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
      }(cols[dnArr[ti]]));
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
    detailNav.querySelectorAll('.wp-detail-nav__card').forEach(function (c) {
      c.classList.toggle('wp-detail-nav__card--active', c.getAttribute('data-col') === colId);
    });
  }

  buildDetailNav();
  window.addEventListener('resize', function () { dnSetPos(dnCurPos, false); });


  // ═══════════════════════════════════════════════════════════════
  // CATALOG GRID — individual wallpaper items (detail mode)
  // ═══════════════════════════════════════════════════════════════

  var vidObserver;

  data.items.forEach(function (item) {
    var article = document.createElement('article');
    article.className = 'wp-card';
    article.setAttribute('data-collection', item.collection);
    article.setAttribute('data-id', item.id);

    var cardMedia = document.createElement('div');
    cardMedia.className = 'wp-card__media';

    var video = document.createElement('video');
    video.className = 'wp-card__video';
    video.muted     = true;
    video.loop      = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('preload', 'metadata');
    video.dataset.src = encodePath(item.video);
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

    cardMedia.addEventListener('mouseenter', function () {
      if (video.dataset.src) {
        video.src = video.dataset.src;
        delete video.dataset.src;
        if (vidObserver) vidObserver.unobserve(video);
      }
      video.play().catch(function () {});
    });
    cardMedia.addEventListener('mouseleave', function () {
      video.pause();
      video.currentTime = 0;
    });

    article.addEventListener('click', function () {
      if (typeof window.openProductModal === 'function') {
        window.openProductModal(item);
      }
    });
  });

  var lazyVids = grid.querySelectorAll('.wp-card__video[data-src]');
  if ('IntersectionObserver' in window) {
    vidObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var v = entry.target;
          if (v.dataset.src) {
            v.src = v.dataset.src;
            delete v.dataset.src;
          }
          vidObserver.unobserve(v);
        }
      });
    }, { rootMargin: '600px 0px' });
    lazyVids.forEach(function (v) { vidObserver.observe(v); });
  } else {
    lazyVids.forEach(function (v) { v.src = v.dataset.src; });
  }

  function applyFilter(filter) {
    currentFilter = filter;
    grid.querySelectorAll('.wp-card').forEach(function (card) {
      var col = card.getAttribute('data-collection');
      card.classList.toggle('wp-card--hidden', col !== filter);
    });
  }

  // Default filter (used when detail view is first shown from carousel)
  applyFilter('waves');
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
