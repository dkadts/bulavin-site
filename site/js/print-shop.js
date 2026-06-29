// ─── Print Shop — rendering + filter + header scroll + more-offers carousel ──
(function () {
  var data = window.PHOTOS_DATA;
  if (!data) return;

  var container = document.getElementById('psSections');
  if (!container) return;

  // ── Same path encoder as product-modal.js ──
  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  /* ── Render all collection sections ── */
  data.collections.forEach(function (col) {

    var section = document.createElement('section');
    section.className = 'ps-collection';
    section.setAttribute('data-id', col.id);

    /* ─ Collection header ─ */
    var head = document.createElement('div');
    head.className = 'ps-collection__header';

    var h2 = document.createElement('h2');
    h2.className = 'ps-collection__heading';
    h2.textContent = col.label;
    head.appendChild(h2);

    var tagline = document.createElement('p');
    tagline.className = 'ps-collection__tagline';
    tagline.textContent = '{exclusive photo sets}';
    head.appendChild(tagline);

    section.appendChild(head);

    /* ─ Photo rows ─ */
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
          img.className  = 'ps-photo__img';
          img.src        = photo.src;
          img.alt        = photo.title;
          img.loading    = 'lazy';
          img.onerror    = function () { this.style.display = 'none'; };
          wrap.appendChild(img);
        }

        /* caption — overlaid at bottom-left of image */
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

        cell.style.cursor = 'pointer';
        cell.addEventListener('click', function () {
          if (window.openPrintShopModal) {
            window.openPrintShopModal(photo, col, data.collections);
          }
        });

        rowEl.appendChild(cell);
      });

      section.appendChild(rowEl);
    });

    /* ─ Back to photo collections CTA ─ */
    var backCta = document.createElement('div');
    backCta.className = 'ps-back-cta';

    var backBtn = document.createElement('button');
    backBtn.className   = 'mp-pill ps-back-btn';
    backBtn.textContent = 'back to photo collections';
    backBtn.addEventListener('click', function () {
      document.querySelectorAll('.ps-filter-btn').forEach(function (b) {
        b.classList.remove('wp-pill--active');
      });
      document.querySelectorAll('.ps-collection').forEach(function (sec) {
        sec.classList.remove('ps-collection--hidden');
      });
      var psHeader = document.querySelector('.ps-header');
      if (psHeader) psHeader.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    backCta.appendChild(backBtn);
    section.appendChild(backCta);

    container.appendChild(section);
  });

  /* ── Filter pills ── */
  var filterBtns = document.querySelectorAll('.ps-filter-btn');
  var sections   = document.querySelectorAll('.ps-collection');

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.classList.remove('wp-pill--active'); });
      btn.classList.add('wp-pill--active');

      var filter = btn.getAttribute('data-filter');
      sections.forEach(function (sec) {
        var match = sec.getAttribute('data-id') === filter;
        sec.classList.toggle('ps-collection--hidden', !match);
      });
    });
  });

  /* Default: show only the first collection (Northern Lights) on page load */
  sections.forEach(function (sec, i) {
    if (i > 0) sec.classList.add('ps-collection--hidden');
  });

  /* ── Header hide/show on scroll ── */
  (function () {
    var header   = document.getElementById('siteHeader');
    var psHeader = document.querySelector('.ps-header');
    if (!header || !psHeader) return;
    var lastY = window.scrollY, trigger = 0;
    function measure() {
      var h = psHeader.querySelector('.ps-heading');
      trigger = h
        ? h.getBoundingClientRect().bottom + window.scrollY - header.offsetHeight
        : 150;
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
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

  /* ── More Offers: Wallpaper carousel ─────────────────────────────
     Shuffles all wallpaper items and builds an infinite-scroll carousel
     matching the product-modal style. Always visible regardless of filter.
  ─────────────────────────────────────────────────────────────────── */
  (function () {
    var wData = window.WALLPAPERS_DATA;
    if (!wData || !wData.items || !wData.items.length) return;

    var stage  = document.getElementById('psMoreStage');
    var trackEl = document.getElementById('psMoreTrack');
    var dotsEl  = document.getElementById('psMoreDots');
    if (!stage || !trackEl || !dotsEl) return;

    /* Shuffle items randomly */
    var items = wData.items.slice().sort(function () { return Math.random() - 0.5; });
    var N      = items.length;
    var BUFFER = Math.min(4, N);
    var curPos = BUFFER;

    /* Replace track to clear previous content */
    var track = document.createElement('div');
    track.id        = trackEl.id;
    track.className = trackEl.className;
    trackEl.parentNode.replaceChild(track, trackEl);

    dotsEl.innerHTML = '';

    /* Layout: [last BUFFER clones] + [all N real] + [first BUFFER clones] */
    var trackArr = [];
    for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
    for (var i = 0; i < N; i++) trackArr.push(i);
    for (var i = 0; i < BUFFER; i++) trackArr.push(i);

    /* Build cards */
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

        media.addEventListener('mouseenter', function () { vid.play().catch(function () {}); });
        media.addEventListener('mouseleave', function () { vid.pause(); vid.currentTime = 0; });

        var foot = document.createElement('div');
        foot.className = 'pmod__ccard-foot';

        var row1 = document.createElement('div');
        row1.className = 'pmod__ccard-row';
        row1.innerHTML =
          '<span class="pmod__ccard-title">' + item.title + '</span>';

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
          if (window.openProductModal) {
            window.openProductModal(item);
          } else {
            window.location.href = 'wallpapers.html';
          }
        });
      }(items[trackArr[t]]));
    }

    /* Dots */
    for (var d = 0; d < N; d++) {
      (function (idx) {
        var dot = document.createElement('span');
        dot.className = 'mp-dot' + (idx === 0 ? ' mp-dot--active' : '');
        dot.addEventListener('click', function () { goTo(idx); });
        dotsEl.appendChild(dot);
      }(d));
    }

    /* Positioning helpers */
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

    /* Infinite-loop jump after transition */
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      var jumped = false;
      if (curPos < BUFFER)           { curPos += N; jumped = true; }
      else if (curPos >= BUFFER + N) { curPos -= N; jumped = true; }
      if (jumped) {
        track.style.transition = 'none';
        track.style.transform  = 'translateX(' + computeX(curPos) + 'px)';
        track.offsetHeight; // force reflow
      }
      updateDots();
    });

    stage.addEventListener('click', function () { setPos(curPos + 1, true); });
    window.addEventListener('resize', function () { setPos(curPos, false); });

    requestAnimationFrame(function () { setPos(BUFFER, false); });
    updateDots();
  }());

}());
