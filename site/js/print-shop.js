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
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  /* Overview order — swamps and russian-youth moved to positions 1-2 */
  var OVERVIEW_ORDER = [
    'swamps', 'russian-youth', 'northern-lights', 'etudes',
    'puddle', 'belgrade', 'montenegro', 'nature-portraits', 'russian-north'
  ];

  /* Cover images keyed by collection id */
  var COVERS = {
    'northern-lights':  '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_01_ring.webp',
    'etudes':           '../visual/photo collections web/06_ETUDES/bw_01_air_of_youth.webp',
    'russian-youth':    '../visual/photo collections web/02_RUSSIAN_YOUTH/com_01_grandad_s_kitchen.webp',
    'swamps':           '../visual/photo collections web/01_SWAMPS/swamp_01_guardian.webp',
    'puddle':           '../visual/photo collections web/04_PUDDLE/puddle_01_stranger.webp',
    'belgrade':         '../visual/photo collections web/05_BELGRADE/bel_01_neon.webp',
    'montenegro':       '../visual/photo collections web/06_MONTENEGRO/mn_01_wildfire.webp',
    'nature-portraits': '../visual/photo collections web/07_NATURE_PORTRAITS/portrait_01_witch.webp',
    'russian-north':    '../visual/photo collections web/09_RUSSIAN_NORTH/north_01_visitor.webp'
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
  var navTrack  = null;
  var curNavPos = 0;
  var N_nav     = orderedCols.length;   /* 9 */
  var BUF_nav   = Math.min(4, N_nav);   /* 4 */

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

        card.appendChild(imgWrap);
        card.addEventListener('click', function () { window.location.hash = col.id; });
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
        var nav = document.getElementById('psColNav');
        if (nav) nav.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

      /* Update large heading with active collection name */
      if (psColHeading && colById[id]) {
        psColHeading.textContent = colById[id].label;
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

  window.addEventListener('hashchange', function () {
    showCollection(window.location.hash.slice(1));
  });

  /* Initial state */
  showCollection(window.location.hash.slice(1));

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
        vid.src = encodePath(item.video);
        media.appendChild(vid);

        media.addEventListener('mouseenter', function () {
          vid.play().catch(function () {});
          updateCursorRole(media);
          if (psCursor) { psCursor.textContent = cursorRole; psCursor.classList.add('pmod__cursor--visible'); }
        });
        media.addEventListener('mousemove', function () {
          updateCursorRole(media);
          if (psCursor) psCursor.textContent = cursorRole;
        });
        media.addEventListener('mouseleave', function () {
          vid.pause(); vid.currentTime = 0;
          if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
        });

        var foot = document.createElement('div');
        foot.className = 'pmod__ccard-foot';

        var row1 = document.createElement('div');
        row1.className = 'pmod__ccard-row';
        row1.innerHTML = '<span class="pmod__ccard-title">' + item.title + '</span>';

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
          var role = (psCursor && psCursor.classList.contains('pmod__cursor--visible')) ? cursorRole : '{open}';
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
      var padL = 5.208 / 100 * stage.offsetWidth;
      return padL - pos * (getCardW() + getGap());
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

    requestAnimationFrame(function () { setPos(BUFFER, false); });
    updateDots();
  }());

}());
