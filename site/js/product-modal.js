(function () {
  var data = window.WALLPAPERS_DATA;
  if (!data) return;

  var modal        = document.getElementById('productModal');
  var closeBtn     = document.getElementById('pmodClose');
  var toolbar      = modal ? modal.querySelector('.pmod__toolbar') : null;
  var mainVideo    = document.getElementById('pmodVideo');
  var titleEl      = document.getElementById('pmodTitle');
  var priceEl      = document.getElementById('pmodPrice');
  var descEl       = document.getElementById('pmodDesc');
  var addBtn       = document.getElementById('pmodAddBtn');
  var scrollEl     = document.getElementById('pmodScroll');
  var bsImg        = document.getElementById('pmodBsImg');
  var bsPh         = document.getElementById('pmodBsPh');
  var vidOverlay   = document.getElementById('pmodVidOverlay');
  var vidOverlayV  = document.getElementById('pmodVidOverlayV');
  var vidOverlayX  = document.getElementById('pmodVidOverlayClose');
  if (!modal) return;

  // ── Cart state (delegates to global CART if available) ──
  var currentItem = null;

  // Backstage photos keyed by collection id
  var BACKSTAGES = {
    waves:   '../visual/backstages/photo_2026-06-27_17-06-53.jpg',
    spheres: '../visual/backstages/photo_2026-06-27_17-16-22.jpg'
  };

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
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  // ── Build one carousel ──
  // Returns a resize-handler function or null.
  function buildCarousel(stageId, trackId, dotsId, items) {
    var stage   = document.getElementById(stageId);
    var trackEl = document.getElementById(trackId);
    var dotsEl  = document.getElementById(dotsId);
    if (!stage || !trackEl || !dotsEl || !items || !items.length) return null;

    var N      = items.length;
    var BUFFER = Math.min(4, N);
    var curTrackPos = BUFFER;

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
          '<span class="pmod__ccard-title">' + item.title + '</span>' +
          '<span class="pmod__ccard-price">' + item.price + '</span>';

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

        card.addEventListener('click', function (e) { e.stopPropagation(); openModal(item); });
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
      var padL = 5.208 / 100 * stage.offsetWidth;
      return padL - pos * (getCardW() + getGap());
    }
    function setTrackX(pos, animate) {
      curTrackPos = pos;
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
    stage.onclick = function () { setTrackX(curTrackPos + 1, true); };

    requestAnimationFrame(function () { setTrackX(BUFFER, false); });
    updateDots();

    return function () { setTrackX(curTrackPos, false); };
  }

  // ── Open modal ──
  function openModal(item) {
    currentItem = item;

    // Full-quality video for the modal (preview only for catalog cards)
    if (mainVideo) {
      mainVideo.src = encodePath(item.videoFull || item.video);
      mainVideo.load();
      mainVideo.play().catch(function () {});
    }

    // Info text
    if (titleEl) titleEl.textContent = item.title;
    if (priceEl) priceEl.textContent = item.price;
    if (descEl)  descEl.textContent  = item.desc || '';

    // Restore cart button state for this item
    updateCartBtn(item.id);

    // Backstage photo — per collection
    var bsSrc = BACKSTAGES[item.collection];
    if (bsImg && bsPh) {
      if (bsSrc) {
        bsImg.src          = encodePath(bsSrc);
        bsImg.style.display = 'block';
        bsPh.style.display  = 'none';
      } else {
        bsImg.style.display = 'none';
        bsPh.style.display  = '';
      }
    }

    // Carousels
    var sameCol  = data.items.filter(function (i) { return i.collection === item.collection && i.id !== item.id; });
    var otherCol = data.items.filter(function (i) { return i.collection !== item.collection; });

    resizeHandlers.length = 0;
    var rfMore = buildCarousel('pmodMoreStage', 'pmodMoreTrack', 'pmodMoreDots', sameCol);
    var rfSugg = buildCarousel('pmodSuggStage', 'pmodSuggTrack', 'pmodSuggDots', otherCol);
    if (rfMore) resizeHandlers.push(rfMore);
    if (rfSugg) resizeHandlers.push(rfSugg);

    // Reset tabs
    var tabs = document.querySelectorAll('.pmod__tab');
    tabs.forEach(function (t, i) { t.classList.toggle('pmod__tab--active', i === 0); });

    // Show
    modal.classList.add('pmod--open');
    document.body.classList.add('modal-open');
    if (scrollEl) scrollEl.scrollTop = 0;
    lastScrollY = 0;
    if (toolbar) toolbar.classList.remove('pmod__toolbar--hidden');
  }

  // ── Close modal ──
  function closeModal() {
    modal.classList.remove('pmod--open');
    document.body.classList.remove('modal-open');
    resizeHandlers.length = 0;
    if (mainVideo) { mainVideo.pause(); mainVideo.removeAttribute('src'); mainVideo.load(); }
    if (toolbar) toolbar.classList.remove('pmod__toolbar--hidden');
  }

  // ── Expose globally so wallpapers.js card-click can call it ──
  window.openProductModal = openModal;

  // ── Tab click switches active state ──
  var tabs = document.querySelectorAll('.pmod__tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('pmod__tab--active'); });
      tab.classList.add('pmod__tab--active');
    });
  });

  // ── Add to cart — persistent toggle via window.CART ──
  function updateCartBtn(id) {
    if (!addBtn) return;
    var inCart = window.CART ? window.CART.has(id) : false;
    if (inCart) {
      addBtn.textContent = '✓ in cart';
      addBtn.classList.add('pmod__add-to-cart--in-cart');
    } else {
      addBtn.textContent = 'add to cart';
      addBtn.classList.remove('pmod__add-to-cart--in-cart');
    }
  }

  if (addBtn) {
    addBtn.addEventListener('click', function () {
      if (!currentItem) return;
      if (window.CART) {
        if (window.CART.has(currentItem.id)) {
          window.CART.remove(currentItem.id);
        } else {
          window.CART.add(currentItem);
        }
      }
      updateCartBtn(currentItem.id);
      window.updateCartBadge && window.updateCartBadge();
    });
  }

  // ── Toolbar hide/show on scroll (same rule as site header) ──
  var lastScrollY = 0;
  if (scrollEl && toolbar) {
    scrollEl.addEventListener('scroll', function () {
      var y = scrollEl.scrollTop;
      if (y > lastScrollY && y > 80) {
        toolbar.classList.add('pmod__toolbar--hidden');
      } else {
        toolbar.classList.remove('pmod__toolbar--hidden');
      }
      lastScrollY = y;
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
  if (mainVideo) mainVideo.style.cursor = 'zoom-in';
  if (mainVideo) mainVideo.addEventListener('click', openVidOverlay);
  if (vidOverlay) vidOverlay.addEventListener('click', function (e) {
    if (e.target === vidOverlay) closeVidOverlay();
  });
  if (vidOverlayX) vidOverlayX.addEventListener('click', closeVidOverlay);

  // ── Close handlers ──
  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (vidOverlay && vidOverlay.classList.contains('pmod__vid-overlay--open')) {
        closeVidOverlay();
      } else if (modal.classList.contains('pmod--open')) {
        closeModal();
      }
    }
  });

})();
