(function () {
  var data = window.WALLPAPERS_DATA;
  if (!data) return;

  /* Poster maps — mirror wallpapers.js. Fixes iOS Safari "grey block" на peek-карточках. */
  var FRAMES_BASE = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/frames/';
  var FRAME_BY_ID = {
    'at01': 'aurora_I', 'at02': 'aurora_II', 'at03': 'moon',
    'sl01': 'lava_I',   'sl02': 'lava_II',   'sl03': 'solaris_I', 'sl04': 'solaris_II',
    'ur01': 'city17',   'ur02': 'firework',
    'ur03': 'neon_I',   'ur04': 'neon_II',   'ur05': 'neon_III'
  };
  function pmEncodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  var modal        = document.getElementById('productModal');
  var closeBtn     = document.getElementById('pmodClose');
  var mainVideo    = document.getElementById('pmodVideo');
  var titleEl      = document.getElementById('pmodTitle');
  var priceEl      = document.getElementById('pmodPrice');
  var descEl       = document.getElementById('pmodDesc');
  var descToggle   = document.getElementById('pmodDescToggle');
  var addBtn       = document.getElementById('pmodAddBtn');
  var scrollEl     = document.getElementById('pmodScroll');
  var colNavEl     = document.getElementById('pmodColNav');
  var bsWrap       = document.getElementById('pmodBsWrap');
  var lightbox     = document.getElementById('pmodLightbox');
  var lightboxImg  = document.getElementById('pmodLightboxImg');
  var lightboxClose = document.getElementById('pmodLightboxClose');
  var vidOverlay   = document.getElementById('pmodVidOverlay');
  var vidOverlayV  = document.getElementById('pmodVidOverlayV');
  var vidOverlayX  = document.getElementById('pmodVidOverlayClose');
  if (!modal) return;
  var freeActions = document.getElementById('pmodFreeActions');
  var donationAmount = document.getElementById('pmodDonationAmount');
  var donationValue = document.getElementById('pmodDonationValue');
  var freeDownload = document.getElementById('pmodFreeDownload');
  var paidDelivery = document.getElementById('pmodPaidDelivery');
  var freeDelivery = document.getElementById('pmodFreeDelivery');

  // ── Description read-more toggle ──
  if (descToggle && descEl) {
    descToggle.addEventListener('click', function () {
      var expanded = descEl.classList.toggle('pmod__desc-text--expanded');
      descToggle.textContent = expanded ? 'show less' : 'read more';
    });
  }

  // ── Backstage lightbox ──
  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || 'backstage';
    lightbox.classList.add('pmod__lightbox--open');
  }
  function closeLightbox() {
    if (lightbox) lightbox.classList.remove('pmod__lightbox--open');
  }
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('pmod__lightbox--open')) {
      closeLightbox();
    }
  });
  /* Delegation on bsWrap — catches click on any injected <img.pmod__backstage-img> */
  if (bsWrap) {
    bsWrap.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('pmod__backstage-img')) {
        openLightbox(t.src, t.alt);
      }
    });
  }

  // ── Cart state (delegates to global CART if available) ──
  var currentItem = null;

  /* Per-collection base (6 € / 8 €) read from window.WALLPAPERS_DATA.
     Rule: base × 0.75 rounded when cart has items and this one isn't in it. */
  function itemBasePrice(itemId) {
    var d = window.WALLPAPERS_DATA;
    if (!d || !d.items) return 0;
    for (var i = 0; i < d.items.length; i++) {
      if (d.items[i].id === itemId) {
        var s = String(d.items[i].price).replace(/[^0-9.]/g, '');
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
      return '<span class="pmod__price-old">' + base + ' €</span>' +
             '<span class="pmod__price-new">' + discounted + ' €</span>';
    }
    return base + ' €';
  }
  function ccardPriceMarkupFor(itemId) {
    var base = itemBasePrice(itemId);
    if (base === 0) return 'Free';
    var cart = window.CART;
    var cartHas    = cart && cart.count() > 0;
    var thisInCart = cart && cart.has(itemId);
    if (cartHas && !thisInCart) {
      var discounted = Math.max(0, base - 2);   /* 8→6, 6→4 */
      return '<span class="pmod__ccard-price-old">' + base + ' €</span>' +
             '<span class="pmod__ccard-price-new">' + discounted + ' €</span>';
    }
    return base + ' €';
  }
  /* Reactive: cart changed → update popup title price + all carousel card prices */
  window.addEventListener('cart:change', function () {
    if (currentItem && priceEl && modal && modal.classList.contains('pmod--open')) {
      priceEl.innerHTML = priceMarkupFor(currentItem.id);
    }
    var nodes = document.querySelectorAll('.pmod__ccard-price[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].innerHTML = ccardPriceMarkupFor(nodes[i].getAttribute('data-id'));
    }
  });

  // Backstage photos keyed by collection id. Local for dev; upload to R2
  // and switch BS_BASE to the R2 URL when going to prod.
  var BS_BASE = 'data/backstages/';
  var BACKSTAGES = {
    'waves':         ['waves-1.webp',        'waves-2.webp'],
    'spheres':       ['spheres-1.webp'],
    'solaris':       ['solaris-1.webp',      'solaris-2.webp'],
    'bubbles':       ['bubbles-1.webp',      'bubbles-2.webp'],
    'alien-puddle':  ['alien-puddle-1.webp', 'alien-puddle-2.webp']
    /* astro, urban — no backstages yet → shows "coming soon" placeholder */
  };

  // Visual affinity between collections (higher = more similar style/mood).
  // waves   = warm golden light reflections on water, natural, calm
  // spheres = abstract iridescent 3D objects, dark bg, artificial glow
  // astro   = real night-sky photography, aurora, cosmic, landscape
  // solaris = macro liquid surfaces (lava texture + dark ocean), abstract natural
  // urban   = city night, neon architecture, atmospheric Belgrade
  var AFFINITY = {
    waves:   { spheres: 3, astro: 7, solaris: 8, urban: 2 },
    spheres: { waves:   3, astro: 4, solaris: 6, urban: 7 },
    astro:   { waves:   7, spheres: 4, solaris: 4, urban: 8 },
    solaris: { waves:   8, spheres: 6, astro:   4, urban: 2 },
    urban:   { waves:   2, spheres: 7, astro:   8, solaris: 2 },
  };
  var MAX_SUGG      = 8;
  var ITEMS_PER_COL = 2; // pick this many from each other collection for diversity

  var psCursor = document.getElementById('psCursor');

  // ── Single resize handler array — rebuilt on each openModal call ──
  var resizeHandlers = [];
  window.addEventListener('resize', function () {
    for (var i = 0; i < resizeHandlers.length; i++) resizeHandlers[i]();
  });

  // ── Prevent modal wheel from reaching main-page.js smooth-scroll ──
  modal.addEventListener('wheel', function (e) {
    e.stopPropagation();
  }, { passive: true });

  // ── Same path encoder as wallpapers.js ──
  function encodePath(raw) {
    // Full URL (R2, любой абсолютный) — не кодируем, иначе https:// ломается на https%3A//
    if (/^https?:\/\//i.test(raw)) return raw;
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  // (Removed: buildDwcCarousel — the "Dynamic wallpaper collections" carousel.
  //  It built 15 more <video preload="auto"> siblings inside the modal, each
  //  triggering a full-stream fetch on open — the single biggest cause of
  //  the modal's open lag on wallpapers.html. Cross-collection navigation
  //  can go through the carousel on the detail page instead.)



  // ── Collection picker carousel (mirrors ps-col-nav in print-shop) ──
  var colNavCurPos = 0;
  var colNavN      = 0;
  var colNavBuf    = 0;
  var colNavTrack  = null;

  function buildColNav(activeColId) {
    if (!colNavEl) return;
    colNavEl.innerHTML = '';

    var cols = data.collections;
    colNavN   = cols.length;
    colNavBuf = Math.min(4, colNavN);
    colNavCurPos = colNavBuf;

    var activeIdx = 0;
    for (var ci = 0; ci < cols.length; ci++) {
      if (cols[ci].id === activeColId) { activeIdx = ci; break; }
    }

    var track = document.createElement('div');
    track.className = 'pmod__col-nav__track';

    var arr = [];
    for (var i = colNavN - colNavBuf; i < colNavN; i++) arr.push(i);
    for (var i = 0; i < colNavN; i++)                   arr.push(i);
    for (var i = 0; i < colNavBuf; i++)                 arr.push(i);

    for (var t = 0; t < arr.length; t++) {
      (function (col, isActive) {
        var firstItem = null;
        for (var ii = 0; ii < data.items.length; ii++) {
          if (data.items[ii].collection === col.id) { firstItem = data.items[ii]; break; }
        }

        var card = document.createElement('div');
        card.className = 'pmod__col-nav__card' + (isActive ? ' pmod__col-nav__card--active' : '');

        var media = document.createElement('div');
        media.className = 'pmod__col-nav__media';

        var vid = document.createElement('video');
        vid.className = 'pmod__col-nav__video';
        vid.muted     = true;
        vid.loop      = true;
        vid.setAttribute('playsinline', '');
        vid.preload   = 'none';
        media.appendChild(vid);

        card.appendChild(media);
        track.appendChild(card);

        if (firstItem) {
          media.addEventListener('mouseenter', function () {
            vid.src = encodePath(firstItem.video);
            vid.play().catch(function () {});
          });
          media.addEventListener('mouseleave', function () {
            vid.pause();
            vid.removeAttribute('src');
            vid.load();
          });
          card.addEventListener('click', function () {
            openModal(firstItem);
          });
        }
      }(cols[arr[t]], arr[t] === activeIdx + colNavBuf));
    }

    colNavEl.appendChild(track);
    colNavTrack = track;

    function getColW() { return track.firstChild ? track.firstChild.offsetWidth : 0; }
    function getColG() { return parseFloat(window.getComputedStyle(track).columnGap) || 0; }
    function computeColX(pos) {
      var navW = colNavEl.offsetWidth;
      var cw   = getColW();
      var g    = getColG();
      return navW / 2 - pos * (cw + g) - cw / 2;
    }
    function setColPos(pos, animate) {
      colNavCurPos = pos;
      track.style.transition = animate ? 'transform 0.6s ease' : 'none';
      track.style.transform  = 'translateX(' + computeColX(pos) + 'px)';
    }

    var initPos = colNavBuf + activeIdx;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { setColPos(initPos, false); });
    });

    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      var jumped = false;
      if (colNavCurPos < colNavBuf)                      { colNavCurPos += colNavN; jumped = true; }
      else if (colNavCurPos >= colNavBuf + colNavN)      { colNavCurPos -= colNavN; jumped = true; }
      if (jumped) {
        track.style.transition = 'none';
        track.style.transform  = 'translateX(' + computeColX(colNavCurPos) + 'px)';
        track.offsetHeight;
      }
    });

    resizeHandlers.push(function () { setColPos(colNavCurPos, false); });
  }

  // ── Build one carousel ──
  // Returns a resize-handler function or null.
  function buildCarousel(stageId, trackId, dotsId, items) {
    var stage   = document.getElementById(stageId);
    var trackEl = document.getElementById(trackId);
    var dotsEl  = document.getElementById(dotsId);
    if (!stage || !trackEl || !dotsEl || !items || !items.length) return null;

    var N           = items.length;
    var BUFFER      = Math.min(4, N);
    var curTrackPos = BUFFER;
    var cursorRole  = '{open}';

    function updateCursorRole(mediaEl) {
      var sR = stage.getBoundingClientRect();
      var mR = mediaEl.getBoundingClientRect();
      if (mR.left <= sR.left + mR.width * 0.5) {
        cursorRole = '{previous}';
      } else if (mR.right >= sR.right - mR.width * 0.5) {
        cursorRole = '{next}';
      } else {
        cursorRole = '{open}';
      }
      if (psCursor) psCursor.textContent = cursorRole;
    }

    stage.onmousemove = function (e) {
      if (psCursor) { psCursor.style.left = e.clientX + 'px'; psCursor.style.top = e.clientY + 'px'; }
    };
    stage.onmouseleave = function () {
      if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
    };

    // Replace track with a fresh element → removes all previous listeners + content
    var track = document.createElement('div');
    track.id        = trackEl.id;
    track.className = trackEl.className;
    trackEl.parentNode.replaceChild(track, trackEl);

    // Clear dots
    dotsEl.innerHTML = '';

    // Layout: [last BUFFER clones | all N real | first BUFFER clones]
    var trackArr = [];
    for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
    for (var i = 0;          i < N; i++) trackArr.push(i);
    for (var i = 0;          i < BUFFER; i++) trackArr.push(i);

    // Create all cards
    for (var t = 0; t < trackArr.length; t++) {
      (function (item) {
        var card = document.createElement('div');
        card.className = 'pmod__ccard';

        var media = document.createElement('div');
        media.className = 'pmod__ccard-media';

        var vid = document.createElement('video');
        vid.className = 'pmod__ccard-video';
        vid.muted     = true;
        vid.loop      = true;
        vid.setAttribute('playsinline', '');
        /* PERF: раньше 41 карточка карусели одновременно тянула metadata (preload=metadata + src)
           → 35 запросов в очереди за 6-слотовым HTTP-лимитом Chrome → блок главного видео.
           Теперь src ставим только на карточки в окне ±2 от центра (см. promoteVisibleSrcs). */
        vid.preload = 'none';
        vid.dataset.pendingSrc = encodePath(item.video);

        /* Poster на КАЖДУЮ карточку (не только центральную): curated frame,
           иначе seek на 0.1s для рендера первого кадра. Иначе peek-карточки
           остаются серыми на iOS Safari. */
        var frameKey = FRAME_BY_ID[item.id];
        if (frameKey) {
          vid.poster = pmEncodePath(FRAMES_BASE + frameKey + '.jpg');
        } else {
          vid.addEventListener('loadedmetadata', function () {
            try { vid.currentTime = 0.1; } catch (e) {}
          });
        }

        media.appendChild(vid);

        /* Guard: на touch-устройствах браузер симулирует mouseenter при свайпе
           поверх peek-карточек → они начинают играть до перелистывания.
           Play через hover разрешён только на устройствах с hover: hover. */
        var canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
        media.addEventListener('mouseenter', function () {
          if (!canHover) return;
          vid.play().catch(function () {});
          updateCursorRole(media);
          if (psCursor) { psCursor.textContent = cursorRole; psCursor.classList.add('pmod__cursor--visible'); }
        });
        media.addEventListener('mousemove', function () {
          if (!canHover) return;
          updateCursorRole(media);
          if (psCursor) psCursor.textContent = cursorRole;
        });
        media.addEventListener('mouseleave', function () {
          if (!canHover) return;
          vid.pause(); vid.currentTime = 0;
          if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
        });

        var foot = document.createElement('div');
        foot.className = 'pmod__ccard-foot';

        var row1 = document.createElement('div');
        row1.className = 'pmod__ccard-row';
        row1.innerHTML =
          '<span class="pmod__ccard-title">' + item.title + '</span>' +
          '<span class="pmod__ccard-price" data-id="' + item.id + '">' + ccardPriceMarkupFor(item.id) + '</span>';

        var row2 = document.createElement('div');
        row2.className = 'pmod__ccard-row';
        row2.innerHTML =
          '<span class="pmod__ccard-coll">collection: ' + (item.freeDownload ? '<span style="text-transform:uppercase">SVE MIR</span>' : item.collection) + '</span>' +
          (item.badge ? '<span class="pmod__ccard-badge">' + item.badge + '</span>' : '');

        foot.appendChild(row1);
        foot.appendChild(row2);
        card.appendChild(media);
        card.appendChild(foot);
        track.appendChild(card);

        card.addEventListener('click', function (e) {
          e.stopPropagation();
          /* Роль тапа. На mobile курсор скрыт — определяем по позиции карточки
             относительно центра стейджа: центр → open, слева → previous, справа → next. */
          var role;
          if (window.innerWidth <= 768) {
            var sR = stage.getBoundingClientRect();
            var cR = card.getBoundingClientRect();
            var stageMid = (sR.left + sR.right) / 2;
            var cardMid  = (cR.left + cR.right) / 2;
            var tol = cR.width * 0.15;
            if (Math.abs(cardMid - stageMid) < tol)      role = '{open}';
            else if (cardMid < stageMid)                 role = '{previous}';
            else                                          role = '{next}';
          } else {
            role = (psCursor && psCursor.classList.contains('pmod__cursor--visible')) ? cursorRole : '{open}';
          }
          if (role === '{previous}') { setTrackX(curTrackPos - 1, true); return; }
          if (role === '{next}')     { setTrackX(curTrackPos + 1, true); return; }
          openModal(item);
        });
      }(items[trackArr[t]]));
    }

    // Create dots with click-to-navigate
    for (var d = 0; d < N; d++) {
      (function (realIdx) {
        var dot = document.createElement('span');
        dot.className = 'mp-dot' + (realIdx === 0 ? ' mp-dot--active' : '');
        dot.addEventListener('click', function () { goTo(realIdx); });
        dotsEl.appendChild(dot);
      }(d));
    }

    // ── Carousel positioning ──
    function getCardW() {
      return track.children[0] ? track.children[0].offsetWidth : 0;
    }
    function getGap() {
      return parseFloat(window.getComputedStyle(track).columnGap) || 0;
    }
    function computeX(pos) {
      var stageW = stage.offsetWidth;
      var cardW  = getCardW();
      /* Mobile ≤768: центрируем активную карточку (peek с обеих сторон).
         Desktop: базовый левый отступ 5.208vw. */
      var padL = (window.innerWidth <= 768)
        ? Math.max(0, (stageW - cardW) / 2)
        : 5.208 / 100 * stageW;
      return padL - pos * (cardW + getGap());
    }
    function setTrackX(pos, animate) {
      curTrackPos = pos;
      /* При старте анимации гасим ВСЕ видео — новая центральная запустится
         только после transitionend через updateCenterVid. Иначе видео peek-карточки
         продолжает играть во время слайда → визуально запускается «раньше времени». */
      if (animate) {
        var vids = track.querySelectorAll('video');
        for (var vi = 0; vi < vids.length; vi++) {
          vids[vi].pause();
          try { vids[vi].currentTime = 0; } catch (e) {}
        }
      }
      track.style.transition = animate ? 'transform 0.6s ease' : 'none';
      track.style.transform  = 'translateX(' + computeX(pos) + 'px)';
    }
    function updateDots() {
      var realPos  = ((curTrackPos - BUFFER) % N + N) % N;
      var dotNodes = dotsEl.querySelectorAll('.mp-dot');
      for (var i = 0; i < dotNodes.length; i++) {
        dotNodes[i].classList.toggle('mp-dot--active', i === realPos);
      }
    }

    function goTo(realIdx) {
      realIdx = ((realIdx % N) + N) % N;
      var cur = ((curTrackPos - BUFFER) % N + N) % N;
      if (realIdx === cur) return;
      var fwd = ((realIdx - cur) % N + N) % N;
      var bwd = N - fwd;
      setTrackX((fwd <= bwd) ? curTrackPos + fwd : curTrackPos - bwd, true);
    }

    // After transition: jump to real-zone if in clone-zone
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      var jumped = false;
      if (curTrackPos < BUFFER) {
        curTrackPos += N; jumped = true;
      } else if (curTrackPos >= BUFFER + N) {
        curTrackPos -= N; jumped = true;
      }
      if (jumped) {
        track.style.transition = 'none';
        track.style.transform  = 'translateX(' + computeX(curTrackPos) + 'px)';
        track.offsetHeight; // force reflow so next transition starts clean
      }
      updateDots();
    });

    // onclick prevents listener accumulation on stage across multiple openModal calls
    stage.onclick = function () {
      if (cursorRole === '{previous}') setTrackX(curTrackPos - 1, true);
      else setTrackX(curTrackPos + 1, true);
    };

    /* Свайп влево/вправо — 1 карточка за жест (mobile). Порог 40px. */
    (function () {
      var sX = 0, sY = 0, tracking = false;
      stage.addEventListener('touchstart', function (e) {
        sX = e.touches[0].clientX;
        sY = e.touches[0].clientY;
        tracking = true;
      }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var dx = e.changedTouches[0].clientX - sX;
        var dy = e.changedTouches[0].clientY - sY;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
        setTrackX(dx < 0 ? curTrackPos + 1 : curTrackPos - 1, true);
      }, { passive: true });
    }());

    /* Play только центральной карточки и только когда она полностью в viewport.
       Остальные — pause. IO с threshold 0.99. */
    var centerVid = null;
    var centerIO  = ('IntersectionObserver' in window)
      ? new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.target !== centerVid) return;
            if (e.intersectionRatio >= 0.99) e.target.play().catch(function () {});
            else { e.target.pause(); try { e.target.currentTime = 0; } catch (er) {} }
          });
        }, { threshold: [0, 0.99, 1] })
      : null;
    /* PERF: promote dataset.pendingSrc → src только на карточках в окне ±2 от центра.
       Ограничивает параллельные метадата-фетчи 5 карточками (10 конкурентных).
       Дальние карточки остаются без src → браузер не тратит очередь. */
    function promoteVisibleSrcs() {
      var kids = track.children;
      for (var i = 0; i < kids.length; i++) {
        var v = kids[i].querySelector('video');
        if (!v) continue;
        var dist = Math.abs(i - curTrackPos);
        if (dist <= 2 && !v.getAttribute('src') && v.dataset.pendingSrc) {
          v.preload = (dist === 0) ? 'auto' : 'metadata';
          v.src = v.dataset.pendingSrc;
          try { v.load(); } catch (e) {}
        }
      }
    }

    function updateCenterVid() {
      var vids = track.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        if (vids[i] !== centerVid) { vids[i].pause(); try { vids[i].currentTime = 0; } catch (e) {} }
      }
      var nc = track.children[curTrackPos] ? track.children[curTrackPos].querySelector('video') : null;
      if (nc === centerVid) return;
      if (centerVid && centerIO) centerIO.unobserve(centerVid);
      if (centerVid) { centerVid.pause(); try { centerVid.currentTime = 0; } catch (e) {} }
      centerVid = nc;
      promoteVisibleSrcs();
      if (centerVid && centerIO) centerIO.observe(centerVid);
    }
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      updateCenterVid();
    });

    requestAnimationFrame(function () { setTrackX(BUFFER, false); setTimeout(updateCenterVid, 50); });
    updateDots();

    return function () { setTrackX(curTrackPos, false); };
  }

  // ── Open modal ──
  function openModal(item) {
    currentItem = item;
    var isAlreadyOpen = modal.classList.contains('pmod--open');
    var infoCol = modal.querySelector('.pmod__info-col');

    // Video updates immediately (separate column, no need to delay).
    // fetchpriority=high + <link rel=preload> → браузер начинает тянуть байты сразу,
    // не дожидаясь автоплей-триггера. Заметно ускоряет "первый кадр" на медленной сети.
    if (mainVideo) {
      var _url = encodePath(item.videoFull || item.video);
      try {
        var _pre = document.createElement('link');
        _pre.rel = 'preload'; _pre.as = 'video'; _pre.href = _url;
        _pre.setAttribute('fetchpriority', 'high');
        document.head.appendChild(_pre);
        setTimeout(function () { _pre.remove(); }, 4000);
      } catch (e) {}
      mainVideo.setAttribute('fetchpriority', 'high');
      mainVideo.preload = 'auto';
      mainVideo.src = _url;
      mainVideo.load();
      mainVideo.play().catch(function () {});
    }

    // Fade out info col when switching products inside an already-open modal
    if (isAlreadyOpen && infoCol) infoCol.classList.add('pmod__info-col--switching');

    var _update = function () {
      // Info text
      if (titleEl) titleEl.textContent = item.title;
      if (priceEl) priceEl.innerHTML = priceMarkupFor(item.id);
      if (descEl)  descEl.textContent  = item.desc || '';

      /* Read-more toggle — shown only when text overflows the 5-line clamp */
      if (descEl && descToggle) {
        descEl.classList.remove('pmod__desc-text--expanded');
        descToggle.textContent = 'read more';
        descToggle.hidden = true;
        /* Measure after layout has committed */
        requestAnimationFrame(function () {
          if (descEl.scrollHeight > descEl.clientHeight + 1) {
            descToggle.hidden = false;
          }
        });
      }

      if (freeActions) {
        freeActions.hidden = !item.freeDownload;
        paidDelivery.hidden = !!item.freeDownload;
        freeDelivery.hidden = !item.freeDownload;
        freeDownload.checked = false;
        donationAmount.disabled = false;
        donationAmount.value = item.freeDownload && window.CART && window.CART.has(item.id)
          ? String(window.CART.priceOf(item.id)) : '';
      }
      updateCartBtn(item.id);

      // Backstage photos — per collection; up to N side-by-side. If no
      // backstages for this collection, show "coming soon" placeholder.
      var bsFiles = BACKSTAGES[item.collection];
      if (bsWrap) {
        /* Clear images from the previous product. */
        var oldImgs = bsWrap.querySelectorAll('.pmod__backstage-img');
        for (var bi = 0; bi < oldImgs.length; bi++) oldImgs[bi].remove();

        if (bsFiles && bsFiles.length) {
          bsWrap.style.display = '';
          /* Inject one <img> per file. Click handled via delegation below. */
          for (var bj = 0; bj < bsFiles.length; bj++) {
            var img = document.createElement('img');
            img.className = 'pmod__backstage-img';
            img.src       = encodePath(BS_BASE + bsFiles[bj]);
            img.alt       = 'backstage';
            img.loading   = 'lazy';
            bsWrap.appendChild(img);
          }
        } else {
          bsWrap.style.display = 'none';
        }
      }

      // Suggestions carousel — the only carousel that remains in the modal
      // ({more offers from same collection} was removed). Mix items from
      // other collections ordered by visual affinity.
      var affinity = AFFINITY[item.collection] || {};
      var byCol = {};
      data.items.forEach(function (i) {
        if (i.collection !== item.collection) {
          if (!byCol[i.collection]) byCol[i.collection] = [];
          byCol[i.collection].push(i);
        }
      });
      var collIds = Object.keys(byCol).sort(function (a, b) {
        return (affinity[b] || 0) - (affinity[a] || 0);
      });
      var otherCol = [];
      collIds.forEach(function (colId) {
        otherCol = otherCol.concat(byCol[colId].slice(0, ITEMS_PER_COL));
      });
      otherCol = otherCol.slice(0, MAX_SUGG);

      resizeHandlers.length = 0;
      var rfSugg = buildCarousel('pmodSuggStage', 'pmodSuggTrack', 'pmodSuggDots', otherCol);
      if (rfSugg) resizeHandlers.push(rfSugg);

      // Reset tabs + accordion — обе панели закрыты изначально (toggle-режим)
      document.querySelectorAll('.pmod__tab').forEach(function (t) {
        t.classList.remove('pmod__tab--active');
      });
      document.querySelectorAll('.pmod__acc-panel').forEach(function (p) {
        p.classList.remove('pmod__acc-panel--open');
      });

      if (infoCol) infoCol.classList.remove('pmod__info-col--switching');

      // Show modal and scroll to top
      modal.classList.add('pmod--open');
      document.body.classList.add('modal-open');
      /* Instant scroll reset (not smooth) — smooth fires scroll events
         mid-animation and flickers .pmod--expanded on the way down. */
      if (scrollEl) scrollEl.scrollTop = 0;
      lastScrollY = 0;
      if (closeBtn) closeBtn.classList.remove('pmod__close--light');
    };

    if (isAlreadyOpen && infoCol) {
      setTimeout(_update, 220);
    } else {
      _update();
    }
  }

  // ── Close modal ──
  function closeModal() {
    modal.classList.remove('pmod--open');
    modal.classList.remove('pmod--expanded');   /* reset sheet state */
    document.body.classList.remove('modal-open');
    /* Reset scroll so next open starts at 0 — otherwise stale scrollTop
       fires scroll events on reopen and flickers .pmod--expanded. */
    if (scrollEl) scrollEl.scrollTop = 0;
    resizeHandlers.length = 0;
    /* Reset toast so it never lingers to next open. hideToast is defined
       later in the IIFE — inline the same work here to keep call order safe. */
    var _t = document.getElementById('pmodToast');
    if (_t) _t.classList.remove('pmod__toast--show');
    if (mainVideo) { mainVideo.pause(); mainVideo.removeAttribute('src'); mainVideo.load(); }
  }

  // ── Expose globally so wallpapers.js card-click can call it ──
  window.openProductModal = openModal;

  // ── Tab click switches active state ──
  var tabs = document.querySelectorAll('.pmod__tab');
  var accPanels = document.querySelectorAll('.pmod__acc-panel');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var wasActive = tab.classList.contains('pmod__tab--active');
      /* Закрываем все табы + панели. Если таб уже был активен → оставляем закрытым
         (toggle-off). Иначе активируем текущий. */
      tabs.forEach(function (t) { t.classList.remove('pmod__tab--active'); });
      accPanels.forEach(function (p) { p.classList.remove('pmod__acc-panel--open'); });
      tab.blur();  /* убираем sticky :hover/:focus state на iOS */
      if (wasActive) return;
      tab.classList.add('pmod__tab--active');
      var key = tab.getAttribute('data-panel');
      if (key) {
        accPanels.forEach(function (p) {
          if (p.getAttribute('data-panel') === key) p.classList.add('pmod__acc-panel--open');
        });
      }
    });
  });

  // ── Add to cart — persistent toggle via window.CART ──
  function updateCartBtn(id) {
    if (!addBtn) return;
    var inCart = window.CART ? window.CART.has(id) : false;
    if (currentItem && currentItem.freeDownload && freeActions) {
      donationValue.textContent = freeDownload.checked ? '' : donationAmount.options[donationAmount.selectedIndex].text;
      if (freeDownload.checked || !donationAmount.value) {
        addBtn.textContent = freeDownload.checked ? 'Download' : 'Donate';
        addBtn.classList.remove('pmod__add-to-cart--in-cart');
        return;
      }
      inCart = inCart && window.CART.priceOf(id) === Number(donationAmount.value);
    }
    if (inCart) {
      addBtn.textContent = '✓ In cart';
      addBtn.classList.add('pmod__add-to-cart--in-cart');
    } else {
      addBtn.textContent = 'Add to cart';
      addBtn.classList.remove('pmod__add-to-cart--in-cart');
    }
  }

  // ── Toast (view cart CTA) — appears on ADD, hides after 3s or on modal close ──
  var toast      = document.getElementById('pmodToast');
  var toastTimer = null;
  function showToast() {
    if (!toast) return;
    toast.classList.add('pmod__toast--show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 3000);
  }
  function hideToast() {
    if (!toast) return;
    toast.classList.remove('pmod__toast--show');
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }

  if (freeActions) {
    donationAmount.addEventListener('change', function () { updateCartBtn(currentItem.id); });
    freeDownload.addEventListener('change', function () {
      if (freeDownload.checked) donationAmount.value = '';
      donationAmount.disabled = freeDownload.checked;
      updateCartBtn(currentItem.id);
    });
  }

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      if (!currentItem) return;
      var item = currentItem;
      var wasInCart = window.CART ? window.CART.has(item.id) : false;
      if (item.freeDownload && freeActions) {
        if (freeDownload.checked) {
          window.location.href = '/api/download-wallpaper?id=' + encodeURIComponent(item.id);
          return;
        }
        if (!donationAmount.value) {
          donationAmount.focus();
          return;
        }
        item = Object.assign({}, item, { price: donationAmount.value + ' €', category: 'SVE MIR donation' });
        if (wasInCart && window.CART.priceOf(item.id) !== Number(donationAmount.value)) {
          window.CART.remove(item.id);
          wasInCart = false;
        }
      }
      if (window.CART) {
        if (wasInCart) {
          window.CART.remove(currentItem.id);
        } else {
          window.CART.add(item);
        }
      }
      updateCartBtn(currentItem.id);
      window.updateCartBadge && window.updateCartBadge();
      /* Show toast only on ADD (not on remove); hide immediately on remove */
      if (wasInCart) hideToast(); else showToast();
      addBtn.blur();  /* убираем sticky :hover state на iOS — при повторном тапе кнопка возвращается в белую */
    });
  }

  // ── Close button light/dark on scroll + sheet expansion on scroll ──
  var lastScrollY = 0;
  if (scrollEl && closeBtn) {
    scrollEl.addEventListener('scroll', function () {
      lastScrollY = scrollEl.scrollTop;
      /* Sheet expansion: any scroll > 0 → sheet fills viewport, backdrop hides.
         Return to top → sheet contracts, backdrop reappears. */
      modal.classList.toggle('pmod--expanded', lastScrollY > 0);
      var firstStage = scrollEl.querySelector('.pmod__carousel-stage');
      if (firstStage) {
        var stageTop = firstStage.getBoundingClientRect().top;
        var btnBottom = closeBtn.getBoundingClientRect().bottom;
        closeBtn.classList.toggle('pmod__close--light', stageTop < btnBottom);
      } else {
        closeBtn.classList.remove('pmod__close--light');
      }
    }, { passive: true });
  }

  // ── Video click → fullscreen overlay ──
  function openVidOverlay() {
    if (!vidOverlay || !vidOverlayV || !mainVideo) return;
    vidOverlayV.src  = mainVideo.src;
    vidOverlayV.currentTime = mainVideo.currentTime;
    vidOverlayV.load();
    vidOverlayV.play().catch(function () {});
    vidOverlay.classList.add('pmod__vid-overlay--open');
  }
  function closeVidOverlay() {
    if (!vidOverlay || !vidOverlayV) return;
    vidOverlay.classList.remove('pmod__vid-overlay--open');
    vidOverlayV.pause();
    vidOverlayV.removeAttribute('src');
    vidOverlayV.load();
  }
  /* v28: fullscreen video overlay полностью отключён (и mobile, и desktop).
     Видео играет только внутри popup — без lightbox на весь экран. */
  if (mainVideo) mainVideo.style.cursor = 'default';
  if (vidOverlay) vidOverlay.addEventListener('click', function (e) {
    if (e.target === vidOverlay) closeVidOverlay();
  });
  if (vidOverlayX) vidOverlayX.addEventListener('click', closeVidOverlay);

  // ── Close handlers ──
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  /* Swipe-down close — активен когда попап проскроллен в верх. Порог 80px.
     iOS-стиль pull-to-dismiss, дубль крестика. */
  if (scrollEl) {
    var swipeStartY = 0;
    var swipeActive = false;
    scrollEl.addEventListener('touchstart', function (e) {
      swipeActive = (scrollEl.scrollTop <= 0);
      if (swipeActive) swipeStartY = e.touches[0].clientY;
    }, { passive: true });
    scrollEl.addEventListener('touchmove', function (e) {
      if (!swipeActive) return;
      if (e.touches[0].clientY - swipeStartY > 80) {
        swipeActive = false;
        closeModal();
      }
    }, { passive: true });
    scrollEl.addEventListener('touchend', function () { swipeActive = false; }, { passive: true });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (vidOverlay && vidOverlay.classList.contains('pmod__vid-overlay--open')) {
        closeVidOverlay();
      } else if (modal.classList.contains('pmod--open')) {
        closeModal();
      }
    }
  });

  /* Click on backdrop (only .pmod itself, not its children like .pmod__scroll) closes.
     On desktop the sheet fills .pmod entirely so this never fires except on empty margins.
     On mobile the top 10vh strip above .pmod__scroll is bare .pmod → click there closes. */
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

})();
