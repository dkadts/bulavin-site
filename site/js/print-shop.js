// ─── Print Shop — collection grid + hash routing + header scroll + more-offers carousel ──
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  var data = window.PHOTOS_DATA;
  if (!data) return;

  var colGrid      = document.getElementById('psColGrid');
  var psColCta     = document.getElementById('psColCta');
  var psColNav     = document.getElementById('psColNav');
  var psColHeading = document.getElementById('psColHeading');
  var psDetail     = document.getElementById('psDetail');
  var container    = document.getElementById('psSections');
  var psMore       = document.getElementById('psMore');

  function encodePath(raw) {
    /* Passthrough for absolute URLs (R2, http/https). Otherwise segment-encode. */
    if (/^https?:\/\//i.test(raw)) return raw;
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  /* Dynamic price markup for pmod__ccard (more-offers carousel).
     Per-collection base (6 € / 8 €) from WALLPAPERS_DATA; extras at
     base × 0.75 rounded when cart has items and this one isn't in it. */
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
  function ccardPriceMarkupFor(itemId) {
    var base = itemBasePrice(itemId);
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
  window.addEventListener('cart:change', function () {
    var nodes = document.querySelectorAll('.pmod__ccard-price[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].innerHTML = ccardPriceMarkupFor(nodes[i].getAttribute('data-id'));
    }
  });

  /* Overview order — swamps and russian-youth moved to positions 1-2 */
  var OVERVIEW_ORDER = [
    'swamps', 'russian-youth', 'northern-lights', 'etudes',
    'puddle', 'belgrade', 'montenegro', 'nature-portraits', 'russian-north'
  ];

  /* Cover images keyed by collection id */
  var COVERS = {
    'northern-lights':  'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_01_ring.webp',
    'etudes':           'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/bw_01_air_of_youth.webp',
    'russian-youth':    'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/com_01_grandad_s_kitchen.webp',
    'swamps':           'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/swamp_01_guardian.webp',
    'puddle':           'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/puddle_01_stranger-2.webp',
    'belgrade':         'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/bel_01_neon.webp',
    'montenegro':       'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/mn_01_wildfire.webp',
    'nature-portraits': 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/portrait_01_witch.webp',
    'russian-north':    'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_01_visitor.webp'
  };

  /* Build id → collection object map */
  var colById = {};
  data.collections.forEach(function (col) { colById[col.id] = col; });

  /* Ordered list for overview grid and nav carousel */
  var orderedCols = OVERVIEW_ORDER.map(function (id) { return colById[id]; }).filter(Boolean);

  /* ── Overview grid cards ── */
  if (colGrid) {
    var colIdx = 0;
    orderedCols.forEach(function (col) {
      var card = document.createElement('div');
      card.className = 'ps-col-card';
      card.setAttribute('data-id', col.id);

      var imgWrap = document.createElement('div');
      imgWrap.className = 'ps-col-card__img-wrap';

      var img = document.createElement('img');
      img.className = 'ps-col-card__img';
      img.src       = COVERS[col.id] || '';
      img.alt       = col.label;
      img.loading   = 'lazy';
      imgWrap.appendChild(img);

      var meta = document.createElement('div');
      meta.className = 'ps-col-card__meta';
      var nameEl = document.createElement('span');
      nameEl.className   = 'ps-col-card__name';
      nameEl.textContent = col.label;
      meta.appendChild(nameEl);
      imgWrap.appendChild(meta);

      card.appendChild(imgWrap);
      card.addEventListener('click', function () { window.location.hash = col.id; });
      card.style.animationDelay = (colIdx * 0.08) + 's';
      colIdx++;
      colGrid.appendChild(card);
    });
  }

  /* ── Detail nav carousel — infinite cyclic strip, active card centered ── */
  var navTrack     = null;
  var curNavPos    = 0;
  var N_nav        = orderedCols.length;   /* 9 */
  var BUF_nav      = Math.min(4, N_nav);   /* 4 */
  var lastNavClick = 0;                    /* debounce guard: 200ms between taps */

  function getNavCardW() {
    return (navTrack && navTrack.children[0]) ? navTrack.children[0].offsetWidth : 0;
  }
  function getNavGap() {
    return navTrack ? (parseFloat(window.getComputedStyle(navTrack).columnGap) || 0) : 0;
  }
  function computeNavX(pos) {
    var navW  = psColNav ? psColNav.offsetWidth : 0;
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

  if (psColNav) {
    navTrack = document.createElement('div');
    navTrack.className = 'ps-col-nav__track';

    /* trackArr: [last BUF clones] + [all real] + [first BUF clones] */
    var navArr = [];
    for (var ni = N_nav - BUF_nav; ni < N_nav; ni++) navArr.push(ni);
    for (var ni = 0; ni < N_nav; ni++)              navArr.push(ni);
    for (var ni = 0; ni < BUF_nav; ni++)            navArr.push(ni);

    for (var nt = 0; nt < navArr.length; nt++) {
      (function (col) {
        var card = document.createElement('div');
        card.className = 'ps-col-nav__card';
        card.setAttribute('data-id', col.id);

        var imgWrap = document.createElement('div');
        imgWrap.className = 'ps-col-nav__img-wrap';

        var img = document.createElement('img');
        img.className = 'ps-col-nav__img';
        img.src       = COVERS[col.id] || '';
        img.alt       = col.label;
        img.loading   = 'lazy';
        imgWrap.appendChild(img);

        /* Collection name overlay — visible on inactive; fades out on active */
        var nameEl = document.createElement('span');
        nameEl.className   = 'ps-col-nav__name';
        nameEl.textContent = col.label.toLowerCase();
        imgWrap.appendChild(nameEl);

        card.appendChild(imgWrap);
        card.addEventListener('click', function () {
          var now = Date.now();
          if (now - lastNavClick < 200) return;
          lastNavClick = now;
          window.location.hash = col.id;
        });
        navTrack.appendChild(card);
      }(orderedCols[navArr[nt]]));
    }

    psColNav.appendChild(navTrack);

    navTrack.addEventListener('transitionend', function (e) {
      if (e.target !== navTrack || e.propertyName !== 'transform') return;
      var jumped = false;
      if (curNavPos < BUF_nav)               { curNavPos += N_nav; jumped = true; }
      else if (curNavPos >= BUF_nav + N_nav) { curNavPos -= N_nav; jumped = true; }
      if (jumped) {
        navTrack.style.transition = 'none';
        navTrack.style.transform  = 'translateX(' + computeNavX(curNavPos) + 'px)';
        navTrack.offsetHeight;
      }
    });

    window.addEventListener('resize', function () { setNavPos(curNavPos, false); });

    /* Свайп по nav-карусели — сдвиг на 1 коллекцию (меняет hash).
       Порог 25px (маленькие карточки — большие пороги пропускали короткие свайпы).
       Отслеживаем max |dx| за жест, чтобы поймать даже быстрые/дугообразные жесты. */
    (function () {
      var startX = 0, startY = 0, maxDx = 0, tracking = false;
      psColNav.addEventListener('touchstart', function (e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        maxDx = 0;
        tracking = true;
      }, { passive: true });
      psColNav.addEventListener('touchmove', function (e) {
        if (!tracking) return;
        var d = e.touches[0].clientX - startX;
        if (Math.abs(d) > Math.abs(maxDx)) maxDx = d;
      }, { passive: true });
      psColNav.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var dxEnd = e.changedTouches[0].clientX - startX;
        var dyEnd = e.changedTouches[0].clientY - startY;
        /* Берём наибольший горизонтальный сдвиг за жест, а не только конечный.
           Проверка dy — не строгая: горизонтальная составляющая должна доминировать. */
        var dx = Math.abs(maxDx) >= Math.abs(dxEnd) ? maxDx : dxEnd;
        if (Math.abs(dx) < 25) return;
        if (Math.abs(dx) * 1.3 < Math.abs(dyEnd)) return;
        var cur = ((curNavPos - BUF_nav) % N_nav + N_nav) % N_nav;
        var next = (cur + (dx < 0 ? 1 : -1) + N_nav) % N_nav;
        window.location.hash = orderedCols[next].id;
      }, { passive: true });
    }());

    curNavPos = BUF_nav;
  }

  /* ── Render collection sections (row-based photo grid) ── */
  if (container) {
    data.collections.forEach(function (col) {
      var section = document.createElement('section');
      section.className = 'ps-collection';
      section.setAttribute('data-id', col.id);

      col.rows.forEach(function (row) {
        var rowEl = document.createElement('div');
        rowEl.className = 'ps-row ps-row--' + row.layout;

        row.photos.forEach(function (photo) {
          var cell = document.createElement('div');
          cell.className = 'ps-photo';
          if (photo.id) cell.setAttribute('data-id', photo.id);

          var wrap = document.createElement('div');
          wrap.className = 'ps-photo__img-wrap';

          if (photo.src) {
            var img = document.createElement('img');
            img.className = 'ps-photo__img';
            img.src       = photo.src;
            img.alt       = photo.title;
            img.loading   = 'lazy';
            img.onerror   = function () { this.style.display = 'none'; };
            wrap.appendChild(img);
          }

          var meta = document.createElement('div');
          meta.className = 'ps-photo__meta';

          var titleEl = document.createElement('span');
          titleEl.className   = 'ps-photo__title';
          titleEl.textContent = photo.title;
          meta.appendChild(titleEl);

          var collEl = document.createElement('span');
          collEl.className   = 'ps-photo__coll';
          collEl.textContent = 'collection: ' + col.label.toLowerCase();
          meta.appendChild(collEl);

          wrap.appendChild(meta);
          cell.appendChild(wrap);

          cell.addEventListener('click', function () {
            if (window.openPrintShopModal) {
              window.openPrintShopModal(photo, col, data.collections);
            }
          });

          rowEl.appendChild(cell);
        });

        section.appendChild(rowEl);
      });

      /* Back to collections button — centered below photos */
      var backCta = document.createElement('div');
      backCta.className = 'ps-back-cta';
      var backBtn = document.createElement('button');
      backBtn.className   = 'mp-pill ps-back-btn';
      backBtn.textContent = 'back to collections';
      backBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      backCta.appendChild(backBtn);
      section.appendChild(backCta);

      container.appendChild(section);
    });
  }

  /* ── Hash-based routing ── */
  function showCollection(id) {
    var sections = document.querySelectorAll('.ps-collection');
    var navCards = document.querySelectorAll('.ps-col-nav__card');

    if (!id) {
      /* Overview mode */
      if (colGrid)      colGrid.style.display      = '';
      if (psColCta)     psColCta.style.display     = '';
      if (psDetail)     psDetail.style.display     = 'none';
      if (psMore)       psMore.style.display       = 'none';
      if (psColHeading) psColHeading.textContent   = '';
      navCards.forEach(function (c) { c.classList.remove('ps-col-nav__card--active'); });
    } else {
      /* Detail mode */
      if (colGrid)  colGrid.style.display  = 'none';
      if (psColCta) psColCta.style.display = 'none';
      if (psDetail) psDetail.style.display = '';
      if (psMore)   psMore.style.display   = '';

      /* Update large heading with active collection name — fade sync (0.4s
         mirrors .ps-col-nav__name fade on cards). */
      if (psColHeading && colById[id]) {
        var newLabel = colById[id].label;
        if (psColHeading.textContent !== newLabel) {
          psColHeading.classList.add('ps-col-heading--fading');
          setTimeout(function () {
            psColHeading.textContent = newLabel;
            psColHeading.classList.remove('ps-col-heading--fading');
          }, 400);
        }
      }

      /* Show only the matching collection */
      sections.forEach(function (sec) {
        var match = sec.getAttribute('data-id') === id;
        sec.classList.toggle('ps-collection--hidden', !match);
      });

      /* Update carousel active state on ALL card instances (incl. clones) */
      navCards.forEach(function (c) {
        c.classList.toggle('ps-col-nav__card--active', c.getAttribute('data-id') === id);
      });

      /* Slide carousel to center the active card.
         Double-rAF: first frame commits a snap (layout now valid since psDetail
         just became visible); second frame runs the animated slide. */
      if (navTrack) {
        var _navRI = -1;
        for (var ri = 0; ri < orderedCols.length; ri++) {
          if (orderedCols[ri].id === id) { _navRI = ri; break; }
        }
        var capturedRI = _navRI;
        requestAnimationFrame(function () {
          navTrack.style.transition = 'none';
          navTrack.style.transform  = 'translateX(' + computeNavX(curNavPos) + 'px)';
          navTrack.offsetHeight;
          requestAnimationFrame(function () {
            if (capturedRI >= 0) goToNavCard(capturedRI);
          });
        });
      }
    }
    window.scrollTo(0, 0);
  }

  /* Hash-роутинг с поддержкой item deep-link:
     #<collection_id>  → showCollection
     #<photo_id>       → open collection + popup для фото */
  function applyHashPS() {
    var h = (window.location.hash || '').slice(1);
    if (!h) { showCollection(''); return; }
    /* 1) matches collection id */
    if (colById[h]) { showCollection(h); return; }
    /* 2) matches photo id → find collection, open + popup */
    for (var c = 0; c < data.collections.length; c++) {
      var col = data.collections[c];
      for (var r = 0; r < col.rows.length; r++) {
        var photos = col.rows[r].photos;
        for (var p = 0; p < photos.length; p++) {
          if (photos[p].id === h) {
            showCollection(col.id);
            setTimeout(function (photo, col) {
              return function () {
                if (window.openPrintShopModal) {
                  window.openPrintShopModal(photo, col, data.collections);
                }
              };
            }(photos[p], col), 200);
            return;
          }
        }
      }
    }
    /* 3) fallback */
    showCollection('');
  }

  window.addEventListener('hashchange', applyHashPS);
  applyHashPS();

  /* ── Header hide/show on scroll ── */
  (function () {
    var header = document.getElementById('siteHeader');
    if (!header) return;
    var lastY = window.scrollY, trigger = 120;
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

  /* ── More Offers: Wallpaper carousel (visible only in detail mode) ── */
  (function () {
    var wData = window.WALLPAPERS_DATA;
    if (!wData || !wData.items || !wData.items.length) return;

    /* Lazy loader — src/poster подставляются только при подходе к viewport.
       Верх страницы грузится сразу, карусель — по мере скролла. */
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

    /* Poster maps — mirror wallpapers.js. Curated first-frame JPGs by item id,
       collection cover fallback. Fixes iOS Safari "grey block" when video
       preload='metadata' fails to render a poster frame. */
    var FRAMES_BASE = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/frames/';
    var FRAME_BY_ID = {
      'at01': 'aurora_I', 'at02': 'aurora_II', 'at03': 'moon',
      'sl01': 'lava_I',   'sl02': 'lava_II',   'sl03': 'solaris_I', 'sl04': 'solaris_II',
      'ur01': 'city17',   'ur02': 'firework',
      'ur03': 'neon_I',   'ur04': 'neon_II',   'ur05': 'neon_III'
    };
    var COLL_POSTER = {
      'waves':        'data/wallpaper-posters/wprv-4.jpg',
      'spheres':      'data/wallpaper-posters/wprv-2.jpg',
      'astro':        'data/wallpaper-posters/wprv-0.jpg',
      'solaris':      'data/wallpaper-posters/wprv-8.jpg',
      'urban':        'data/wallpaper-posters/wprv-1.jpg',
      'alien-puddle': 'data/wallpaper-posters/wprv-10.jpg',
      'bubbles':      'data/wallpaper-posters/wprv-3.jpg'
    };

    var stage   = document.getElementById('psMoreStage');
    var trackEl = document.getElementById('psMoreTrack');
    var dotsEl  = document.getElementById('psMoreDots');
    if (!stage || !trackEl || !dotsEl) return;

    var psCursor   = document.getElementById('psCursor');
    var cursorRole = '{open}';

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

    /* Pick 2 random items per collection, shuffle */
    var byCol = {};
    wData.items.forEach(function (item) {
      if (item.freeDownload) return;
      if (!byCol[item.collection]) byCol[item.collection] = [];
      byCol[item.collection].push(item);
    });
    var items = [];
    Object.keys(byCol).forEach(function (col) {
      var pool = byCol[col].slice().sort(function () { return Math.random() - 0.5; });
      items = items.concat(pool.slice(0, 2));
    });
    items.sort(function () { return Math.random() - 0.5; });
    var N = items.length;
    var BUFFER = Math.min(4, N);
    var curPos = BUFFER;

    var track = document.createElement('div');
    track.id        = trackEl.id;
    track.className = trackEl.className;
    trackEl.parentNode.replaceChild(track, trackEl);
    dotsEl.innerHTML = '';

    var trackArr = [];
    for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
    for (var i = 0; i < N; i++) trackArr.push(i);
    for (var i = 0; i < BUFFER; i++) trackArr.push(i);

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
        vid.setAttribute('preload', 'metadata');

        /* Src/poster deferred → lazy load через IntersectionObserver.
           Poster приоритет: curated frame → collection fallback → seek(0.1s). */
        vid.dataset.pendingSrc = encodePath(item.video);
        var frameKey = FRAME_BY_ID[item.id];
        if (frameKey) {
          vid.dataset.pendingPoster = encodePath(FRAMES_BASE + frameKey + '.jpg');
        } else if (COLL_POSTER[item.collection]) {
          vid.dataset.pendingPoster = encodePath(COLL_POSTER[item.collection]);
        } else {
          vid.addEventListener('loadedmetadata', function () {
            try { vid.currentTime = 0.1; } catch (e) {}
          });
        }
        if (lazyIO) lazyIO.observe(vid);
        else { vid.setAttribute('src', vid.dataset.pendingSrc);
               if (vid.dataset.pendingPoster) vid.setAttribute('poster', vid.dataset.pendingPoster); }

        media.appendChild(vid);

        /* Guard: touch-устройства симулируют mouseenter при свайпе → peek-карточки
           начинают играть. Play через hover разрешён только hover:hover устройствам. */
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
          '<span class="pmod__ccard-coll">collection: ' + item.collection + '</span>' +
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
          if (role === '{previous}') { setPos(curPos - 1, true); return; }
          if (role === '{next}')     { setPos(curPos + 1, true); return; }
          if (window.openProductModal) {
            window.openProductModal(item);
          } else {
            window.location.href = 'wallpapers.html#' + (item.collection || '');
          }
        });
      }(items[trackArr[t]]));
    }

    for (var d = 0; d < N; d++) {
      (function (idx) {
        var dot = document.createElement('span');
        dot.className = 'mp-dot' + (idx === 0 ? ' mp-dot--active' : '');
        dot.addEventListener('click', function () { goTo(idx); });
        dotsEl.appendChild(dot);
      }(d));
    }

    function getCardW() { return track.children[0] ? track.children[0].offsetWidth : 0; }
    function getGap()   { return parseFloat(window.getComputedStyle(track).columnGap) || 0; }
    function computeX(pos) {
      var stageW = stage.offsetWidth;
      var cardW  = getCardW();
      /* Mobile: центрируем активную карточку (peek с обеих сторон).
         Desktop: базовый левый отступ 5.208vw. */
      var padL = (window.innerWidth <= 768)
        ? Math.max(0, (stageW - cardW) / 2)
        : 5.208 / 100 * stageW;
      return padL - pos * (cardW + getGap());
    }
    function setPos(pos, animate) {
      curPos = pos;
      track.style.transition = animate ? 'transform 0.6s ease' : 'none';
      track.style.transform  = 'translateX(' + computeX(pos) + 'px)';
    }
    function updateDots() {
      var real = ((curPos - BUFFER) % N + N) % N;
      var dots = dotsEl.querySelectorAll('.mp-dot');
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('mp-dot--active', i === real);
      }
    }
    function goTo(realIdx) {
      realIdx = ((realIdx % N) + N) % N;
      var cur = ((curPos - BUFFER) % N + N) % N;
      if (realIdx === cur) return;
      var fwd = ((realIdx - cur) % N + N) % N;
      var bwd = N - fwd;
      setPos((fwd <= bwd) ? curPos + fwd : curPos - bwd, true);
    }

    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      var jumped = false;
      if (curPos < BUFFER)           { curPos += N; jumped = true; }
      else if (curPos >= BUFFER + N) { curPos -= N; jumped = true; }
      if (jumped) {
        track.style.transition = 'none';
        track.style.transform  = 'translateX(' + computeX(curPos) + 'px)';
        track.offsetHeight;
      }
      updateDots();
    });

    stage.addEventListener('click', function () { setPos(curPos + 1, true); });
    window.addEventListener('resize', function () { setPos(curPos, false); });

    /* Стейдж psMore при инициализации внутри display:none .ps-more секции —
       cardW = 0. Когда пользователь заходит в detail view и .ps-more показывается,
       ResizeObserver ловит рост offsetWidth и пересчитывает позицию.
       Без этого первый клик уводил карусель на дистанцию, рассчитанную из
       нулевого cardW → визуальный скачок «на несколько карточек». */
    if ('ResizeObserver' in window) {
      var lastW = 0;
      new ResizeObserver(function () {
        var w = stage.offsetWidth;
        if (w > 0 && w !== lastW) { lastW = w; setPos(curPos, false); }
      }).observe(stage);
    }

    /* Правило воспроизведения: играет ТОЛЬКО центральная карточка, и только
       когда она полностью в viewport (top+bottom видны). Остальные — pause. */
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
    function updateCenterVid() {
      /* Останавливаем все, кроме новой центральной */
      var vids = track.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        if (vids[i] !== centerVid) { vids[i].pause(); try { vids[i].currentTime = 0; } catch (e) {} }
      }
      var newCenter = track.children[curPos] ? track.children[curPos].querySelector('video') : null;
      if (newCenter === centerVid) return;
      if (centerVid && centerIO) centerIO.unobserve(centerVid);
      /* Пауза старого центра до смены observer */
      if (centerVid) { centerVid.pause(); try { centerVid.currentTime = 0; } catch (e) {} }
      centerVid = newCenter;
      if (centerVid && centerIO) centerIO.observe(centerVid);
    }
    /* После анимации перелистывания и после rewind — обновить центр */
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      updateCenterVid();
    });
    /* Первичная инициализация после setPos(BUFFER) */
    requestAnimationFrame(function () { setTimeout(updateCenterVid, 50); });

    /* Свайп влево/вправо — одна карточка за жест (порог 40px).
       Браузер подавит click при значительном сдвиге пальца, конфликтов нет. */
    (function () {
      var startX = 0, startY = 0, tracking = false;
      stage.addEventListener('touchstart', function (e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
        setPos(dx < 0 ? curPos + 1 : curPos - 1, true);
      }, { passive: true });
    }());

    requestAnimationFrame(function () { setPos(BUFFER, false); });
    updateDots();
  }());

}());
