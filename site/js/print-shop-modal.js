// ─── Print Shop Photo Modal ────────────────────────────────────────────────
(function () {
  var modal    = document.getElementById('printShopModal');
  var closeBtn = document.getElementById('psmodClose');
  var toolbar  = document.getElementById('psmodToolbar');
  var scrollEl = document.getElementById('psmodScroll');
  var photoEl  = document.getElementById('psmodPhoto');
  var titleEl  = document.getElementById('psmodTitle');
  var descEl   = document.getElementById('psmodDesc');
  var psCursor = document.getElementById('psCursor');

  if (!modal) return;

  var currentCollections = null;
  var resizeHandlers = [];

  // ── Photo lightbox (full-size view on click) ──
  (function () {
    var lightbox     = document.getElementById('psmodLightbox');
    var lightboxImg  = document.getElementById('psmodLightboxImg');
    var lightboxClose = document.getElementById('psmodLightboxClose');
    if (!lightbox || !lightboxImg || !lightboxClose || !photoEl) return;

    function openLightbox() {
      var src = photoEl ? photoEl.src : '';
      if (!src) return;
      lightboxImg.src = src;
      lightboxImg.alt = photoEl ? photoEl.alt : '';
      lightbox.classList.add('psmod__lightbox--open');
    }
    photoEl.addEventListener('click', openLightbox);
    var frameWrap = document.getElementById('psmodFrameWrap');
    if (frameWrap) frameWrap.addEventListener('click', openLightbox);

    function closeLightbox() {
      lightbox.classList.remove('psmod__lightbox--open');
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lightbox.classList.contains('psmod__lightbox--open')) {
        closeLightbox();
      }
    });
  }());

  // ── Build photo carousel (infinite-scroll, same pattern as wallpaper modal) ──
  function buildPhotoCarousel(stageId, trackId, dotsId, photos) {
    var stage    = document.getElementById(stageId);
    var oldTrack = document.getElementById(trackId);
    var dotsEl   = document.getElementById(dotsId);
    if (!stage || !oldTrack || !dotsEl || !photos || !photos.length) return null;

    var N          = photos.length;
    var BUFFER     = Math.min(4, N);
    var curPos     = BUFFER;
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

    var track = document.createElement('div');
    track.id        = trackId;
    track.className = oldTrack.className;
    oldTrack.parentNode.replaceChild(track, oldTrack);
    dotsEl.innerHTML = '';

    // Layout: [last BUFFER clones] + [all N real] + [first BUFFER clones]
    var trackArr = [];
    for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
    for (var i = 0; i < N; i++) trackArr.push(i);
    for (var i = 0; i < BUFFER; i++) trackArr.push(i);

    for (var t = 0; t < trackArr.length; t++) {
      (function (entry) {
        var card = document.createElement('div');
        card.className = 'pmod__ccard';

        var media = document.createElement('div');
        media.className = 'pmod__ccard-media';

        if (entry.src) {
          var img = document.createElement('img');
          img.className = 'pmod__ccard-photo';
          img.src       = entry.src; // paths in photos.js are already URL-encoded
          img.alt       = entry.title || '';
          img.loading   = 'lazy';
          media.appendChild(img);
        }

        var foot = document.createElement('div');
        foot.className = 'pmod__ccard-foot';

        var row1 = document.createElement('div');
        row1.className = 'pmod__ccard-row';
        row1.innerHTML =
          '<span class="pmod__ccard-title">' + (entry.title || '') + '</span>';

        var row2 = document.createElement('div');
        row2.className = 'pmod__ccard-row';
        row2.innerHTML =
          '<span class="pmod__ccard-coll">collection: ' + (entry.collectionLabel || '').toLowerCase() + '</span>';

        foot.appendChild(row1);
        foot.appendChild(row2);
        card.appendChild(media);
        card.appendChild(foot);
        track.appendChild(card);

        media.addEventListener('mouseenter', function () {
          updateCursorRole(media);
          if (psCursor) { psCursor.textContent = cursorRole; psCursor.classList.add('pmod__cursor--visible'); }
        });
        media.addEventListener('mousemove', function () {
          updateCursorRole(media);
          if (psCursor) psCursor.textContent = cursorRole;
        });
        media.addEventListener('mouseleave', function () {
          if (psCursor) psCursor.classList.remove('pmod__cursor--visible');
        });

        card.addEventListener('click', function (e) {
          e.stopPropagation();
          var role = (psCursor && psCursor.classList.contains('pmod__cursor--visible')) ? cursorRole : '{open}';
          if (role === '{previous}') { setPos(curPos - 1, true); return; }
          if (role === '{next}')     { setPos(curPos + 1, true); return; }
          openModal(entry, entry.collectionObj, currentCollections);
        });
      }(photos[trackArr[t]]));
    }

    // Dots
    for (var d = 0; d < N; d++) {
      (function (idx) {
        var dot = document.createElement('span');
        dot.className = 'mp-dot' + (idx === 0 ? ' mp-dot--active' : '');
        dot.addEventListener('click', function () { goTo(idx); });
        dotsEl.appendChild(dot);
      }(d));
    }

    function getCardW() { return track.firstChild ? track.firstChild.offsetWidth : 0; }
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
        track.offsetHeight; // force reflow
      }
      updateDots();
    });

    stage.onclick = function () {
      if (cursorRole === '{previous}') setPos(curPos - 1, true);
      else setPos(curPos + 1, true);
    };
    requestAnimationFrame(function () { setPos(BUFFER, false); });
    updateDots();

    return function () { setPos(curPos, false); };
  }

  // ── Open modal ──
  function openModal(photo, collection, collections) {
    currentCollections = collections;

    var infoCol = modal.querySelector('.pmod__info-col');
    if (infoCol) infoCol.classList.add('pmod__info-col--switching');
    var _update = function() {
      if (photoEl) { photoEl.src = photo.src || ''; photoEl.alt = photo.title || ''; }
      if (titleEl) titleEl.textContent = photo.title || '';
      var descs = window.PHOTO_DESCRIPTIONS || {};
      if (descEl) {
        descEl.textContent = descs[photo.id] ||
          'Fine art photographic print by Yaroslav Bulavin. Printed on premium archival paper. Available in multiple formats and sizes.';
      }
      if (infoCol) infoCol.classList.remove('pmod__info-col--switching');
    };
    setTimeout(_update, 220);

    // Reset tabs to first active
    modal.querySelectorAll('.pmod__tab').forEach(function (t, i) {
      t.classList.toggle('pmod__tab--active', i === 0);
    });

    // Flatten all photos with collection references for carousels
    var sameCol  = [];
    var otherCol = [];
    collections.forEach(function (col) {
      col.rows.forEach(function (row) {
        row.photos.forEach(function (p) {
          var entry = {
            id:              p.id,
            title:           p.title,
            src:             p.src,
            price:           p.price,
            desc:            p.desc,
            collection:      col.id,
            collectionLabel: col.label,
            collectionObj:   col
          };
          if (col.id === collection.id && p.id !== photo.id) {
            sameCol.push(entry);
          } else if (col.id !== collection.id) {
            otherCol.push(entry);
          }
        });
      });
    });

    // Shuffle other-collection suggestions and cap at 10 cards
    otherCol = otherCol.sort(function () { return Math.random() - 0.5; }).slice(0, 10);

    resizeHandlers.length = 0;
    var r1 = buildPhotoCarousel('psmodMoreStage', 'psmodMoreTrack', 'psmodMoreDots', sameCol);
    var r2 = buildPhotoCarousel('psmodSuggStage', 'psmodSuggTrack', 'psmodSuggDots', otherCol);
    if (r1) resizeHandlers.push(r1);
    if (r2) resizeHandlers.push(r2);

    modal.classList.add('pmod--open');
    document.body.classList.add('modal-open');
    if (scrollEl) scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Close modal ──
  function closeModal() {
    modal.classList.remove('pmod--open');
    document.body.classList.remove('modal-open');
    resizeHandlers.length = 0;
  }

  window.openPrintShopModal = openModal;

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('pmod--open')) closeModal();
  });

  // Tab clicks
  modal.querySelectorAll('.pmod__tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      modal.querySelectorAll('.pmod__tab').forEach(function (t) { t.classList.remove('pmod__tab--active'); });
      tab.classList.add('pmod__tab--active');
    });
  });

  // Close button light/dark on modal scroll
  var lastScrollY = 0;
  if (scrollEl && closeBtn) {
    scrollEl.addEventListener('scroll', function () {
      lastScrollY = scrollEl.scrollTop;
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

  // Relay resize to active carousels
  window.addEventListener('resize', function () {
    resizeHandlers.forEach(function (h) { h(); });
  });

  // Stop modal scroll from leaking to page smooth-scroll
  modal.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });

}());
