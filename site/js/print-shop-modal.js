// ─── Print Shop Photo Modal ────────────────────────────────────────────────
(function () {
  var modal    = document.getElementById('printShopModal');
  var closeBtn = document.getElementById('psmodClose');
  var toolbar  = document.getElementById('psmodToolbar');
  var scrollEl = document.getElementById('psmodScroll');
  var photoEl  = document.getElementById('psmodPhoto');
  var titleEl  = document.getElementById('psmodTitle');
  var descEl   = document.getElementById('psmodDesc');
  var download = document.getElementById('psmodDownload');
  var moreSection = document.getElementById('psmodMoreSection');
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
          /* Роль тапа. На mobile курсор невидим — определяем по позиции карточки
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
      var stageW = stage.offsetWidth;
      var cardW  = getCardW();
      /* Mobile ≤768: центрируем активную карточку (peek с обеих сторон).
         Desktop: базовый левый отступ 5.208vw. */
      var padL = (window.innerWidth <= 768)
        ? Math.max(0, (stageW - cardW) / 2)
        : 5.208 / 100 * stageW;
      return padL - pos * (cardW + getGap());
    }
    function setPos(pos, animate) {
      curPos = pos;
      /* При старте анимации гасим ВСЕ видео — новая центральная запустится
         после transitionend через updateCenterVid. */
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

    /* Свайп влево/вправо — 1 карточка за жест (mobile). Порог 40px. */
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

    /* Play только центральной карточки и только когда она полностью в viewport */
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
      var vids = track.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        if (vids[i] !== centerVid) { vids[i].pause(); try { vids[i].currentTime = 0; } catch (e) {} }
      }
      var nc = track.children[curPos] ? track.children[curPos].querySelector('video') : null;
      if (nc === centerVid) return;
      if (centerVid && centerIO) centerIO.unobserve(centerVid);
      if (centerVid) { centerVid.pause(); try { centerVid.currentTime = 0; } catch (e) {} }
      centerVid = nc;
      if (centerVid && centerIO) centerIO.observe(centerVid);
    }
    track.addEventListener('transitionend', function (e) {
      if (e.target !== track || e.propertyName !== 'transform') return;
      updateCenterVid();
    });

    requestAnimationFrame(function () { setPos(BUFFER, false); setTimeout(updateCenterVid, 50); });
    updateDots();

    return function () { setPos(curPos, false); };
  }

  // ── Open modal ──
  function openModal(photo, collection, collections) {
    currentCollections = collections;
    if (download) {
      download.hidden = true;
      download.removeAttribute('href');
    }

    var infoCol = modal.querySelector('.pmod__info-col');
    if (infoCol) infoCol.classList.add('pmod__info-col--switching');
    var _update = function() {
      if (photoEl) { photoEl.src = photo.src || ''; photoEl.alt = photo.title || ''; }
      if (titleEl) titleEl.textContent = photo.title || '';
      if (download && photo.downloadUrl) {
        download.href = photo.downloadUrl;
        download.hidden = false;
      }
      var descs = window.PHOTO_DESCRIPTIONS || {};
      if (descEl) {
        descEl.classList.toggle('pmod__desc-text--expanded', Boolean(collection.desc));
        descEl.textContent = descs[photo.id] || photo.desc || collection.desc ||
          'Fine art photographic print by Yaroslav Bulavin. Printed on premium archival paper. Available in multiple formats and sizes.';
      }
      if (infoCol) infoCol.classList.remove('pmod__info-col--switching');
    };
    setTimeout(_update, 220);

    /* Reset tabs + accordion — обе панели закрыты изначально (toggle-режим,
       как в wp popup). Пользователь тапает → открывается; повторный тап → закрывается. */
    modal.querySelectorAll('.pmod__tab').forEach(function (t) {
      t.classList.remove('pmod__tab--active');
    });
    modal.querySelectorAll('.pmod__acc-panel').forEach(function (p) {
      p.classList.remove('pmod__acc-panel--open');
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
            downloadUrl:     p.downloadUrl,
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
    if (moreSection) moreSection.hidden = sameCol.length === 0;
    var r1 = buildPhotoCarousel('psmodMoreStage', 'psmodMoreTrack', 'psmodMoreDots', sameCol);
    var r2 = buildPhotoCarousel('psmodSuggStage', 'psmodSuggTrack', 'psmodSuggDots', otherCol);
    if (r1) resizeHandlers.push(r1);
    if (r2) resizeHandlers.push(r2);

    modal.classList.add('pmod--open');
    document.body.classList.add('modal-open');
    /* Instant scroll reset (auto) — smooth would fire scroll events during
       the animation and repeatedly toggle .pmod--expanded, causing the sheet
       to flash between collapsed (top: 12vh) and expanded (top: 0). */
    if (scrollEl) scrollEl.scrollTop = 0;
  }

  // ── Close modal ──
  function closeModal() {
    modal.classList.remove('pmod--open');
    modal.classList.remove('pmod--expanded');   /* reset sheet state */
    document.body.classList.remove('modal-open');
    /* Reset scroll now so next open starts at 0 — otherwise stale scrollTop
       triggers scroll events on reopen that flicker the expanded class. */
    if (scrollEl) scrollEl.scrollTop = 0;
    resizeHandlers.length = 0;
  }

  window.openPrintShopModal = openModal;

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  /* Swipe-down to close — активен только когда попап проскроллен в самый верх.
     Порог 80px по вертикали. iOS-стиль pull-to-dismiss. */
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
    if (e.key === 'Escape' && modal.classList.contains('pmod--open')) closeModal();
  });

  // Accordion tabs — toggle-режим, оба закрыты изначально, одномоментно только один открыт
  var psmodTabs = modal.querySelectorAll('.pmod__tab');
  var psmodPanels = modal.querySelectorAll('.pmod__acc-panel');
  psmodTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var wasActive = tab.classList.contains('pmod__tab--active');
      psmodTabs.forEach(function (t) { t.classList.remove('pmod__tab--active'); });
      psmodPanels.forEach(function (p) { p.classList.remove('pmod__acc-panel--open'); });
      tab.blur();  /* убираем sticky :hover/:focus state на iOS */
      if (wasActive) return;
      tab.classList.add('pmod__tab--active');
      var key = tab.getAttribute('data-panel');
      if (key) {
        psmodPanels.forEach(function (p) {
          if (p.getAttribute('data-panel') === key) p.classList.add('pmod__acc-panel--open');
        });
      }
    });
  });

  // Close button light/dark on modal scroll + sheet expansion on scroll
  var lastScrollY = 0;
  if (scrollEl && closeBtn) {
    scrollEl.addEventListener('scroll', function () {
      lastScrollY = scrollEl.scrollTop;
      /* Sheet expansion: any scroll > 0 → sheet fills viewport, backdrop hides. */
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

  // Relay resize to active carousels
  window.addEventListener('resize', function () {
    resizeHandlers.forEach(function (h) { h(); });
  });

  // Stop modal scroll from leaking to page smooth-scroll
  modal.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });

}());
