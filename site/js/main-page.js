// ─── Hero slider (auto-advance every 3s) ─────────────────────────
(function () {
  var slides = document.querySelectorAll('.mp-hero__slide');
  if (!slides.length) return;
  var cur = 0, timer;
  function goTo(i) {
    slides[cur].classList.remove('mp-hero__slide--active');
    cur = (i + slides.length) % slides.length;
    slides[cur].classList.add('mp-hero__slide--active');
  }
  function start() {
    clearInterval(timer);
    timer = setInterval(function () { goTo(cur + 1); }, 4000);
  }
  // click on hero → next slide
  var hero = document.getElementById('mpHero');
  if (hero) hero.addEventListener('click', function () { goTo(cur + 1); start(); });
  start();
})();


// ─── Header hide/show on scroll direction ────────────────────────
// Transparent when in hero, hidden when scrolling down past hero,
// white when scrolling up past hero.
(function () {
  var hero   = document.getElementById('mpHero');
  var header = document.getElementById('siteHeader');
  if (!hero || !header) return;

  var lastY    = window.scrollY;
  var heroEnd  = 0;

  function measureHero() {
    heroEnd = hero.getBoundingClientRect().bottom + window.scrollY;
  }
  measureHero();
  window.addEventListener('resize', measureHero);

  window.addEventListener('scroll', function () {
    var y      = window.scrollY;
    var inHero = y < heroEnd - 60;

    if (inHero) {
      header.classList.remove('header--hidden', 'header--scrolled');
    } else if (y < lastY) {
      // scrolling UP → show white nav
      header.classList.remove('header--hidden');
      header.classList.add('header--scrolled');
    } else {
      // scrolling DOWN past hero → hide
      header.classList.add('header--hidden');
    }
    lastY = y;
  }, { passive: true });
})();


// ─── Smooth scroll (lerp) ─────────────────────────────────────────
(function () {
  var targetY  = window.scrollY;
  var currentY = window.scrollY;
  var ease     = 0.10;
  var running  = false;
  var ignoreScroll = 0;  // counts pending scroll events we triggered ourselves

  function step() {
    if (!running) return;
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      ignoreScroll++;
      window.scrollTo(0, currentY);
      running = false;
      return;
    }
    currentY += diff * ease;
    ignoreScroll++;
    window.scrollTo(0, currentY);
    requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (document.body.classList.contains('modal-open')) return;
    e.preventDefault();
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 40;
    if (e.deltaMode === 2) delta *= window.innerHeight;
    targetY = Math.max(0, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      targetY + delta
    ));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });

  // Sync when native scroll occurs (scrollbar drag, keyboard arrows, touch swipe)
  window.addEventListener('scroll', function () {
    if (ignoreScroll > 0) { ignoreScroll--; return; }
    currentY = window.scrollY;
    targetY  = window.scrollY;
    running  = false;
  }, { passive: true });
})();


// ─── Typewriter animation for meta labels ────────────────────────
(function () {
  var l = document.querySelector('.mp-wallpapers__meta-l');
  var r = document.querySelector('.mp-wallpapers__meta-r');
  if (!l || !r) return;
  var done = false;
  function startTypewriter() {
    if (done) return;
    done = true;
    l.classList.add('type-play');
    setTimeout(function () { r.classList.add('type-play'); }, 750);
  }
  // Primary: IO fires as soon as element touches viewport
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { startTypewriter(); io.disconnect(); }
    }, { threshold: 0 });
    io.observe(l);
  }
  // Fallback: fire after page load if IO missed it
  window.addEventListener('load', function () {
    setTimeout(startTypewriter, 150);
  });
})();


// ─── {Next} cursor follows mouse over hero + carousels ───────────
(function () {
  var cursor  = document.getElementById('heroCursor');
  var zones   = document.querySelectorAll('.mp-hero, .mp-nl__stage, .mp-rn__stage, .mp-ry__stage');
  if (!cursor || !zones.length) return;
  var lastX = -1, lastY = -1;
  zones.forEach(function (z) {
    z.addEventListener('mousemove', function (e) {
      lastX = e.clientX; lastY = e.clientY;
      cursor.style.left    = e.clientX + 'px';
      cursor.style.top     = e.clientY + 'px';
      cursor.style.opacity = '1';
    });
    z.addEventListener('mouseleave', function () {
      cursor.style.opacity = '0';
    });
  });
  // Hide cursor when scroll moves the photo zone away from under the pointer
  window.addEventListener('scroll', function () {
    if (lastX < 0 || cursor.style.opacity === '0') return;
    var el = document.elementFromPoint(lastX, lastY);
    var over = el && Array.from(zones).some(function (z) { return z === el || z.contains(el); });
    if (!over) cursor.style.opacity = '0';
  }, { passive: true });
})();


// ─── Phone mockup — A/B crossfade swap ───────────────────────────
var WallpaperPhone = (function () {
  var vidA = document.getElementById('mpVidA');
  if (!vidA) return null;

  // vidB: same CSS class → inherits position:absolute, inset:0, transition:opacity 0.3s
  var vidB = document.createElement('video');
  vidB.className = vidA.className;
  vidB.muted = true;
  vidB.loop = true;
  vidB.setAttribute('playsinline', '');
  vidB.setAttribute('preload', 'auto');
  vidB.style.opacity = '0';
  vidA.parentNode.insertBefore(vidB, vidA);

  var visEl   = vidA;  // currently visible + playing element
  var hidEl   = vidB;  // hidden element for preloading
  var current = '';    // src playing in visEl
  var pending = '';    // src loading into hidEl
  var pendingCb = null;

  function doSwap() {
    hidEl.play().catch(function () {});
    hidEl.style.opacity = '1';   // fade in incoming
    visEl.style.opacity = '0';   // fade out outgoing
    var tmp = visEl; visEl = hidEl; hidEl = tmp;
    pending = '';
    // Pause the now-hidden element after crossfade settles (CSS transition is 0.3s)
    setTimeout(function () { hidEl.pause(); }, 400);
  }

  return {
    setVideo: function (src) {
      if (src === current) return;
      current = src;
      if (pendingCb) { hidEl.removeEventListener('canplay', pendingCb); pendingCb = null; }
      // Only reload if hidEl isn't already loading this src via preload()
      if (pending !== src) { pending = src; hidEl.src = src; }
      // If already buffered (preload paid off), swap instantly
      if (hidEl.readyState >= 3) { doSwap(); return; }
      pendingCb = function () {
        hidEl.removeEventListener('canplay', pendingCb);
        pendingCb = null;
        doSwap();
      };
      hidEl.addEventListener('canplay', pendingCb);
    },
    preload: function (src) {
      if (src === current || src === pending) return;
      if (pendingCb) { hidEl.removeEventListener('canplay', pendingCb); pendingCb = null; }
      pending = src;
      hidEl.src = src;
    }
  };
})();


// ─── Wallpaper video carousel (infinite loop) ─────────────────────
(function () {
  var BASE         = '../visual/video wallpapers/video wallpapers-20260626T090514Z-3-001/video wallpapers/';
  var BASE_ASTRO   = '../visual/video wallpapers/astro-20260701T113602Z-3-001/astro/';
  var BASE_SOLARIS = '../visual/video wallpapers/solaris-20260701T113530Z-3-001/solaris/';
  var BASE_URBAN   = '../visual/video wallpapers/urban-20260701T113544Z-3-001/urban/';
  var BASE_BUBBLES = '../visual/video wallpapers/bubbles-20260703T151953Z-3-001/bubbles/';
  var BASE_ALIEN   = '../visual/video wallpapers/alien puddle-20260703T152010Z-3-001/alien puddle/';
  var POSTER_BASE = 'data/wallpaper-posters/wprv-';
  var vids = [
    { src: BASE_ASTRO   + 'Moon prv.mp4',                               poster: POSTER_BASE + '0.jpg',  name: 'Crescent Moon',     col: 'astro',        price: '5 €',  badge: 'new' },
    { src: BASE_URBAN   + 'Neon III prv.mp4',                           poster: POSTER_BASE + '1.jpg',  name: 'Neon Arena III',    col: 'urban',        price: '5 €',  badge: 'special offer' },
    { src: BASE         + 'spheres/preview/ЛУП сфера 5 prv.mp4',        poster: POSTER_BASE + '2.jpg',  name: 'Emerald Sphere V',  col: 'spheres',      price: '15 €', badge: 'new' },
    { src: BASE_BUBBLES + 'Gloss prv.mp4',                              poster: POSTER_BASE + '3.jpg',  name: 'Gloss',             col: 'bubbles',      price: '5 €',  badge: 'new' },
    { src: BASE         + 'sunrise reflections/preview/ЛУП блики6 prv.mp4', poster: POSTER_BASE + '4.jpg',  name: 'Golden Waves VI',   col: 'waves',   price: '15 €', badge: 'bestseller' },
    { src: BASE         + 'sunrise reflections/preview/ЛУП блики3prv.mp4',  poster: POSTER_BASE + '5.jpg',  name: 'Neon Pink Waves III', col: 'waves', price: '15 €', badge: 'special offer' },
    { src: BASE         + 'spheres/preview/ЛУП сфера1 prv.mp4',         poster: POSTER_BASE + '6.jpg',  name: 'Purple Sphere I',   col: 'spheres',      price: '15 €', badge: 'new' },
    { src: BASE_BUBBLES + 'Bubble II prv.mp4',                          poster: POSTER_BASE + '7.jpg',  name: 'Bubble II',         col: 'bubbles',      price: '5 €',  badge: 'bestseller' },
    { src: BASE_SOLARIS + 'lava I prv.mp4',                             poster: POSTER_BASE + '8.jpg',  name: 'Lava I',            col: 'solaris',      price: '5 €',  badge: 'new' },
    { src: BASE_BUBBLES + 'Air & Light prv.mp4',                        poster: POSTER_BASE + '9.jpg',  name: 'Air & Light',       col: 'bubbles',      price: '5 €',  badge: 'new' },
    { src: BASE_ALIEN   + 'Green Globe prv.mp4',                        poster: POSTER_BASE + '10.jpg', name: 'Green Globe',       col: 'alien-puddle', price: '5 €',  badge: 'new' },
    { src: BASE_URBAN   + 'Firework prv.mp4',                           poster: POSTER_BASE + '11.jpg', name: 'Firework',          col: 'urban',        price: '5 €',  badge: 'special offer' },
    { src: BASE_URBAN   + 'City17 prv.mp4',                             poster: POSTER_BASE + '12.jpg', name: 'City 17',           col: 'urban',        price: '5 €',  badge: 'new' },
  ];
  var N      = vids.length; // 13
  var BUFFER = 3;            // clone slots on each side → total 16 track positions

  // trackArr[tPos] = vid index — layout: [7,8,9, 0..9, 0,1,2]
  var trackArr = [];
  for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
  for (var i = 0; i < N;      i++) trackArr.push(i);
  for (var i = 0; i < BUFFER; i++) trackArr.push(i);

  var cur         = 6;
  var curTrackPos = BUFFER + 6; // track position of currently shown card (Purple Sphere I)
  var lastNavTime = 0;          // rate-limit: block navigation faster than 1.5s

  var track   = document.getElementById('mpWtrack');
  var dotsEl  = document.getElementById('mpWpDots');
  var stageEl = document.querySelector('.mp-wallpapers__stage');
  var phoneEl = document.getElementById('mpPhone');

  if (!track || !dotsEl || !stageEl || !phoneEl) return;

  // ── Card HTML ──
  function cardHtml(vidIdx) {
    var v = vids[vidIdx];
    return '<div class="wp-card__media">' +
        '<video class="wp-card__video" muted loop playsinline preload="none" poster="' + v.poster + '" src="' + encodeURI(v.src) + '"></video>' +
      '</div>' +
      '<footer class="wp-card__foot">' +
        '<div class="wp-card__row">' +
          '<span class="wp-card__title">' + v.name + '</span>' +
          '<span class="wp-card__price">' + v.price + '</span>' +
        '</div>' +
        '<div class="wp-card__row">' +
          '<span class="wp-card__coll">collection: ' + v.col + '</span>' +
          '<span class="wp-badge">' + v.badge + '</span>' +
        '</div>' +
      '</footer>';
  }

  // ── Build all 16 cards (10 real + 3 clone each side) ──
  function buildTrack() {
    trackArr.forEach(function (vidIdx, tPos) {
      var card = document.createElement('div');
      card.className = 'mp-wcard' + (tPos === curTrackPos ? ' mp-wcard--active' : '');
      card.setAttribute('data-tpos', String(tPos));
      card.innerHTML = cardHtml(vidIdx);

      // Hover-to-play: preview plays on hover, pauses+resets on leave
      // (active card has pointer-events:none so mouseenter never fires on it)
      var vid = card.querySelector('video');
      if (vid) {
        var hoverSrc = encodeURI(vids[vidIdx].src);
        card.addEventListener('mouseenter', function () {
          vid.play().catch(function () {});
          if (WallpaperPhone) WallpaperPhone.preload(hoverSrc);
        });
        card.addEventListener('mouseleave', function () { vid.pause(); vid.currentTime = 0; });
      }

      track.appendChild(card);
    });
  }

  // ── Track translateX: center card at tPos under phone (stage center) ──
  // Uses offsetLeft so it works correctly when active card (tPos === curTrackPos)
  // is wider than other cards — creating symmetric phone-to-card gaps.
  function computeTrackX(tPos) {
    var stageW = stageEl.offsetWidth;
    var card   = track.children[tPos];
    if (!card) return 0;
    return stageW / 2 - (card.offsetLeft + card.offsetWidth / 2);
  }

  // ── Apply track position (animate = CSS transition, else instant) ──
  function setTrackX(tPos, animate) {
    curTrackPos = tPos;
    track.style.transition = animate ? 'transform 0.6s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(tPos) + 'px)';
  }

  // ── After animation: finalize active card; snap corrects clone-zone jumps ──
  // updateActiveCard() swaps mp-wcard--fading → mp-wcard--active (same width, opacity:0).
  // Snap is a no-op for normal transitions; repositions track for infinite-loop clone jumps.
  track.addEventListener('transitionend', function (e) {
    if (e.target !== track || e.propertyName !== 'transform') return;
    var jumped = (curTrackPos < BUFFER) || (curTrackPos >= BUFFER + N);
    if (curTrackPos < BUFFER)           curTrackPos += N;
    else if (curTrackPos >= BUFFER + N) curTrackPos -= N;
    updateActiveCard();
    track.style.transition = 'none';
    track.style.pointerEvents = ''; // restore from goTo() block (snap will re-block below if needed)
    if (jumped) track.style.pointerEvents = 'none'; // re-block during instant snap
    track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
    track.offsetHeight; // force reflow so snap commits before re-enabling events
    syncVideos();
    if (jumped) requestAnimationFrame(function () {
      requestAnimationFrame(function () { track.style.pointerEvents = ''; });
    });
    // Preload next card's video while current plays — reduces delay on next click
    var nextIdx = ((cur + 1) % N);
    if (WallpaperPhone) WallpaperPhone.preload(encodeURI(vids[nextIdx].src));
  });

  // ── Card previews: all paused — video plays only in the phone ──
  function syncVideos() {
    Array.from(track.children).forEach(function (c) {
      var vid = c.querySelector('video');
      if (vid) vid.pause();
    });
  }

  // ── Mark active card by current track position ──
  function updateActiveCard() {
    Array.from(track.children).forEach(function (c, i) {
      c.classList.remove('mp-wcard--fading');
      c.classList.toggle('mp-wcard--active', i === curTrackPos);
      c.style.opacity = '';
    });
  }

  // ── Dots: create once ──
  function initDots() {
    for (var i = 0; i < N; i++) {
      var s = document.createElement('span');
      s.className = 'mp-dot' + (i === cur ? ' mp-dot--active' : '');
      s.setAttribute('data-idx', i);
      dotsEl.appendChild(s);
    }
  }

  // ── Dots: toggle active class (CSS transition fires naturally) ──
  function updateDots() {
    dotsEl.querySelectorAll('.mp-dot').forEach(function (d, i) {
      d.classList.toggle('mp-dot--active', i === cur);
    });
  }

  // ── Navigate to vid index (infinite loop: shortest-path direction) ──
  function goTo(vidIdx) {
    vidIdx = ((vidIdx % N) + N) % N;
    if (vidIdx === cur) return;

    // Rate-limit: ignore navigation faster than 1.5s
    var now = Date.now();
    if (now - lastNavTime < 1000) return;
    lastNavTime = now;

    // Start loading phone video immediately — concurrent with animation, not after
    if (WallpaperPhone) WallpaperPhone.setVideo(encodeURI(vids[vidIdx].src));

    // Pause hover-playing card videos; also finalize any interrupted fading card.
    Array.from(track.children).forEach(function (c) {
      var vid = c.querySelector('video');
      if (vid) vid.pause();
      if (c.classList.contains('mp-wcard--fading')) {
        c.classList.remove('mp-wcard--fading');
        c.classList.add('mp-wcard--active');
        c.style.opacity = '';
      }
    });

    var fwd = ((vidIdx - cur) % N + N) % N;
    var bwd = N - fwd;
    var newTrackPos = (fwd <= bwd) ? curTrackPos + fwd : curTrackPos - bwd;

    // Departing card: remove active → normal width (14.95vw) + visible.
    // Arriving card: mp-wcard--fading → fades out at normal width (no visible enlargement).
    // Width changes to 18.98vw spacer only in transitionend when card is already invisible.
    var oldCard = track.children[curTrackPos];
    var newCard = track.children[newTrackPos];
    if (oldCard) { oldCard.classList.remove('mp-wcard--active'); oldCard.style.opacity = ''; }
    if (newCard) newCard.classList.add('mp-wcard--fading');
    track.offsetHeight; // reflow so CSS opacity transition begins

    cur = vidIdx;
    curTrackPos = newTrackPos;
    track.style.pointerEvents = 'none'; // block mouse events during slide (prevents spurious vid.play/pause)
    track.style.transition = 'transform 0.6s ease';
    track.style.transform  = 'translateX(' + computeTrackX(newTrackPos) + 'px)';
    updateDots();
    // syncVideos + WallpaperPhone.setVideo triggered in transitionend after animation settles
  }

  // ── Dot click ──
  dotsEl.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-idx]');
    if (dot) goTo(parseInt(dot.getAttribute('data-idx'), 10));
  });

  // ── Phone click → wallpapers.html with pre-selected category ──
  phoneEl.addEventListener('click', function () {
    window.location.href = 'wallpapers.html?filter=' + encodeURIComponent(vids[cur].col);
  });

  // ── Card click ──
  track.addEventListener('click', function (e) {
    var card = e.target.closest('[data-tpos]');
    if (!card) return;
    var vidIdx = trackArr[parseInt(card.getAttribute('data-tpos'), 10)];
    goTo(vidIdx);
  });

  // ── Re-center on resize ──
  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  // ── Init ──
  buildTrack();
  initDots();
  requestAnimationFrame(function () { setTrackX(curTrackPos, false); syncVideos(); });
  if (WallpaperPhone) WallpaperPhone.setVideo(encodeURI(vids[cur].src));

  // ── Eager preload: buffer all 13 videos on page load ──────────────
  var _preloadCache = [];
  window.addEventListener('load', function () {
    for (var j = 0; j < N; j++) {
      var idx = (cur + j) % N;
      var pv = document.createElement('video');
      pv.muted = true;
      pv.preload = 'auto';
      pv.src = encodeURI(vids[idx].src);
      pv.load();
      _preloadCache.push(pv);
    }
  });
})();




// ─── Collections carousel (infinite loop) ────────────────────────
(function () {
  var cols = [
    { img: '../visual/photo collections web/01_SWAMPS/swamp_01_guardian.webp',            name: 'Swamps',           id: 'swamps'           },
    { img: '../visual/photo collections web/02_RUSSIAN_YOUTH/com_01_grandad_s_kitchen.webp', name: 'Russian Youth', id: 'russian-youth'    },
    { img: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_01_ring.webp',         name: 'Northern Lights',  id: 'northern-lights'  },
    { img: '../visual/photo collections web/04_PUDDLE/puddle_01_stranger.webp',           name: 'Puddle',           id: 'puddle'           },
    { img: '../visual/photo collections web/05_BELGRADE/bel_01_neon.webp',                name: 'Belgrade',         id: 'belgrade'         },
    { img: '../visual/photo collections web/06_ETUDES/bw_01_air_of_youth.webp',           name: 'Etudes',           id: 'etudes'           },
    { img: '../visual/photo collections web/06_MONTENEGRO/mn_01_wildfire.webp',           name: 'Montenegro',       id: 'montenegro'       },
    { img: '../visual/photo collections web/07_NATURE_PORTRAITS/portrait_01_witch.webp',  name: 'Nature Portraits', id: 'nature-portraits' },
    { img: '../visual/photo collections web/09_RUSSIAN_NORTH/north_01_visitor.webp',       name: 'Russian North',    id: 'russian-north'    },
  ];
  var N      = cols.length; // 9
  var BUFFER = 3;

  var trackArr = [];
  for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
  for (var i = 0; i < N;      i++) trackArr.push(i);
  for (var i = 0; i < BUFFER; i++) trackArr.push(i);

  var cur         = 0;
  var curTrackPos = BUFFER;

  var track   = document.getElementById('mpColTrack');
  var dotsEl  = document.getElementById('mpColDots');
  var stageEl = document.querySelector('.mp-collections__stage');

  if (!track || !dotsEl || !stageEl) return;

  function computeTrackX(tPos) {
    var stageW = stageEl.offsetWidth;
    var card   = track.children[tPos];
    if (!card) return 0;
    return stageW / 2 - (card.offsetLeft + card.offsetWidth / 2);
  }

  function setTrackX(tPos, animate) {
    curTrackPos = tPos;
    track.style.transition = animate ? 'transform 0.5s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(tPos) + 'px)';
  }

  track.addEventListener('transitionend', function (e) {
    if (e.target !== track || e.propertyName !== 'transform') return;
    var jumped = false;
    if (curTrackPos < BUFFER)           { curTrackPos += N; jumped = true; }
    else if (curTrackPos >= BUFFER + N) { curTrackPos -= N; jumped = true; }
    if (jumped) {
      updateActiveCard();      // move margin from clone to real card
      track.offsetHeight;      // reflow: margin settles before measuring offsetLeft
      track.style.transition = 'none';
      track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
      track.offsetHeight;
    }
  });

  function updateActiveCard() {
    Array.from(track.children).forEach(function (c, i) {
      var isActive = i === curTrackPos;
      c.classList.toggle('mp-ccard--active', isActive);
      c.style.margin = isActive ? '0 5.538vw' : '';
    });
  }

  function initDots() {
    for (var i = 0; i < N; i++) {
      var s = document.createElement('span');
      s.className = 'mp-dot' + (i === 0 ? ' mp-dot--active' : '');
      s.setAttribute('data-col', i);
      dotsEl.appendChild(s);
    }
  }

  function updateDots() {
    dotsEl.querySelectorAll('.mp-dot').forEach(function (d, i) {
      d.classList.toggle('mp-dot--active', i === cur);
    });
  }

  function buildTrack() {
    trackArr.forEach(function (colIdx, tPos) {
      var c    = cols[colIdx];
      var card = document.createElement('div');
      card.className = 'mp-ccard' + (tPos === BUFFER ? ' mp-ccard--active' : '');
      card.setAttribute('data-tpos', String(tPos));
      card.innerHTML =
        '<div class="mp-ccard__img"><img src="' + c.img + '" alt="' + c.name + '" loading="lazy"></div>' +
        '<span class="mp-ccard__label">' + c.name + '</span>';
      track.appendChild(card);
    });
  }

  function goTo(colIdx) {
    colIdx = ((colIdx % N) + N) % N;
    if (colIdx === cur) return;
    var fwd = ((colIdx - cur) % N + N) % N;
    var bwd = N - fwd;
    var newTrackPos = (fwd <= bwd) ? curTrackPos + fwd : curTrackPos - bwd;
    cur = colIdx;
    curTrackPos = newTrackPos;
    updateActiveCard();        // apply new margin BEFORE measuring target position
    track.offsetHeight;        // reflow: offsetLeft reflects new margin layout
    track.style.transition = 'transform 0.5s ease';
    track.style.transform  = 'translateX(' + computeTrackX(newTrackPos) + 'px)';
    updateDots();
  }

  dotsEl.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-col]');
    if (dot) goTo(parseInt(dot.getAttribute('data-col'), 10));
  });

  // Active card: navigate to print-shop; side cards: go to that collection
  track.addEventListener('click', function (e) {
    var card = e.target.closest('[data-tpos]');
    if (!card) return;
    if (card.classList.contains('mp-ccard--active')) {
      window.location.href = 'print-shop.html#' + cols[cur].id;
      return;
    }
    var colIdx = trackArr[parseInt(card.getAttribute('data-tpos'), 10)];
    goTo(colIdx);
  });

  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  buildTrack();
  initDots();
  updateActiveCard();   // set inline margin on initial active card before measuring
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });

  // {Next} cursor on side cards, {open} cursor on active card
  var cursorEl = document.getElementById('heroCursor');
  if (cursorEl && stageEl) {
    var lastCx = -1, lastCy = -1;
    stageEl.addEventListener('mousemove', function (e) {
      lastCx = e.clientX; lastCy = e.clientY;
      cursorEl.style.left    = e.clientX + 'px';
      cursorEl.style.top     = e.clientY + 'px';
      cursorEl.style.opacity = '1';
      var card = e.target.closest('.mp-ccard');
      cursorEl.textContent = (card && card.classList.contains('mp-ccard--active')) ? '{open}' : '{Next}';
    });
    stageEl.addEventListener('mouseleave', function () {
      cursorEl.style.opacity = '0';
      cursorEl.textContent   = '{Next}';
    });
    // Hide cursor when scroll moves the stage away from under the pointer
    window.addEventListener('scroll', function () {
      if (lastCx < 0 || cursorEl.style.opacity === '0') return;
      var el = document.elementFromPoint(lastCx, lastCy);
      if (!el || !stageEl.contains(el)) {
        cursorEl.style.opacity = '0';
        cursorEl.textContent   = '{Next}';
      }
    }, { passive: true });
  }
})();


// ─── Northern Lights carousel (click-to-advance, same layout as Russian North) ───
(function () {
  var photos = [
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_03_light.webp',     cls: 'mp-nl__card--ls' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_06_schaman.webp',   cls: 'mp-nl__card--pt' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_04_stargazer.webp', cls: 'mp-nl__card--ls' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_02_Loznica.webp',   cls: 'mp-nl__card--ls' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_05_abyss.webp',     cls: 'mp-nl__card--pt' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_07_Gucevo.webp',    cls: 'mp-nl__card--ls' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_01_ring.webp',      cls: 'mp-nl__card--ls' },
    { src: '../visual/photo collections web/03_NORTHERN_LIGHTS/nor_07_endless.webp',   cls: 'mp-nl__card--pt' },
  ];

  var N      = photos.length; // 8
  var BUFFER = 3;

  var trackArr = [];
  for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
  for (var i = 0; i < N;      i++) trackArr.push(i);
  for (var i = 0; i < BUFFER; i++) trackArr.push(i);
  // total 14 cards; clones have same photoIdx → same .cls → seamless wrap

  var curTrackPos = BUFFER;

  var track = document.getElementById('mpNlTrack');
  var stage = document.querySelector('.mp-nl__stage');
  if (!track || !stage) return;

  function getGap() {
    return parseFloat(window.getComputedStyle(track).columnGap) || 0;
  }

  // Partial left: show ~3.53vw of card[curTrackPos-1] at left edge
  function computeTrackX(pos) {
    var partialPx = 3.53 / 100 * stage.offsetWidth;
    var gap = getGap();
    var totalW = 0;
    var children = track.children;
    for (var i = 0; i < pos; i++) {
      totalW += (children[i] ? children[i].offsetWidth : 0) + gap;
    }
    // card[pos-1].right = partialPx - gap  (partial card peeks that many px from left)
    return partialPx - gap - totalW;
  }

  function setTrackX(pos, animate) {
    curTrackPos = pos;
    track.style.transition = animate ? 'transform 0.6s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(pos) + 'px)';
  }

  track.addEventListener('transitionend', function (e) {
    if (e.target !== track || e.propertyName !== 'transform') return;
    var jumped = false;
    if (curTrackPos < BUFFER)           { curTrackPos += N; jumped = true; }
    else if (curTrackPos >= BUFFER + N) { curTrackPos -= N; jumped = true; }
    if (jumped) {
      track.style.transition = 'none';
      track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
      track.offsetHeight;
    }
  });

  function buildTrack() {
    trackArr.forEach(function (photoIdx) {
      var p    = photos[photoIdx];
      var card = document.createElement('div');
      card.className = 'mp-nl__card ' + p.cls;
      card.innerHTML = '<img src="' + p.src + '" alt="Northern Lights" loading="lazy">';
      track.appendChild(card);
    });
  }

  // Click anywhere on stage → advance one card
  stage.addEventListener('click', function (e) {
    e.preventDefault();
    setTrackX(curTrackPos + 1, true);
  });

  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  buildTrack();
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });
})();


// ─── Russian North carousel (click-to-advance, same {Next} cursor) ───
(function () {
  var photos = [
    { src: '../visual/photo collections web/09_RUSSIAN_NORTH/north_01_visitor.webp',  cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections web/09_RUSSIAN_NORTH/north_02_graveyard.webp', cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections web/09_RUSSIAN_NORTH/north_03_whale.webp',     cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections web/09_RUSSIAN_NORTH/north_04_waiting.webp',   cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections web/09_RUSSIAN_NORTH/north_05_leviathan.webp', cls: 'mp-rn__card--ls' },
  ];

  var N      = photos.length;
  var BUFFER = 3;

  var trackArr = [];
  for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
  for (var i = 0; i < N;      i++) trackArr.push(i);
  for (var i = 0; i < BUFFER; i++) trackArr.push(i);

  var curTrackPos = BUFFER;
  var track = document.getElementById('mpRnTrack');
  var stage = document.querySelector('.mp-rn__stage');
  if (!track || !stage) return;

  function getGap() {
    return parseFloat(window.getComputedStyle(track).columnGap) || 0;
  }

  function computeTrackX(pos) {
    var partialPx = 3.53 / 100 * stage.offsetWidth;
    var gap = getGap();
    var totalW = 0;
    var children = track.children;
    for (var i = 0; i < pos; i++) {
      totalW += (children[i] ? children[i].offsetWidth : 0) + gap;
    }
    return partialPx - gap - totalW;
  }

  function setTrackX(pos, animate) {
    curTrackPos = pos;
    track.style.transition = animate ? 'transform 0.6s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(pos) + 'px)';
  }

  track.addEventListener('transitionend', function (e) {
    if (e.target !== track || e.propertyName !== 'transform') return;
    var jumped = false;
    if (curTrackPos < BUFFER)           { curTrackPos += N; jumped = true; }
    else if (curTrackPos >= BUFFER + N) { curTrackPos -= N; jumped = true; }
    if (jumped) {
      track.style.transition = 'none';
      track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
      track.offsetHeight;
    }
  });

  function buildTrack() {
    trackArr.forEach(function (photoIdx) {
      var p    = photos[photoIdx];
      var card = document.createElement('div');
      card.className = 'mp-rn__card ' + p.cls;
      card.innerHTML = '<img src="' + p.src + '" alt="Russian North" loading="lazy">';
      track.appendChild(card);
    });
  }

  stage.addEventListener('click', function () {
    setTrackX(curTrackPos + 1, true);
  });

  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  buildTrack();
  requestAnimationFrame(function () { setTrackX(BUFFER + 1, false); });
})();


// ─── Russian Youth: 3-slot carousel (preview flows into active, grows in size) ───
(function () {
  var BASE = '../visual/photo collections web/02_RUSSIAN_YOUTH/';
  var photos = [
    BASE + 'com_01_grandad_s_kitchen.webp',
    BASE + 'com_02_actress_1.webp',
    BASE + 'com_03_actress_2.webp',
    BASE + 'com_04_petersburg_s_dream.webp',
    BASE + 'com_05_barbie_queen.webp',
    BASE + 'com_06_actress_3.webp',
    BASE + 'com_07_morning.webp',
    BASE + 'com_08_appartment_1003.webp',
    BASE + 'com_09_love_first.webp',
    BASE + 'com_10_game_over.webp',
  ];

  var N    = photos.length;
  var cur  = 0;
  var busy = false;

  var stage = document.getElementById('mpRyStage');
  var slotA = document.getElementById('mpRySlotA'); // active (large, left)
  var slotB = document.getElementById('mpRySlotB'); // preview (small, right)
  var slotC = document.getElementById('mpRySlotC'); // incoming (hidden, right)
  if (!stage || !slotA || !slotB || !slotC) return;

  function setState(el, cls) {
    el.className = 'mp-ry__tcard ' + cls;
  }

  function init() {
    slotA.querySelector('img').src = photos[cur];
    slotB.querySelector('img').src = photos[(cur + 1) % N];
    slotC.querySelector('img').src = photos[(cur + 2) % N]; // preload
  }

  stage.addEventListener('click', function () {
    if (busy) return;
    busy = true;

    var nextNext = (cur + 2) % N;

    // 1. Park slotC off-screen right with no transition, load next-next photo
    setState(slotC, 'mp-ry__tcard--hidden');
    slotC.querySelector('img').src = photos[nextNext];
    slotC.offsetHeight; // force reflow so snap is committed

    // 2. Trigger all three transitions simultaneously:
    //    slotA → exits left (same size, only left changes)
    //    slotB → moves left AND grows to fill active position
    //    slotC → slides in from right to preview position
    setState(slotA, 'mp-ry__tcard--exit');
    setState(slotB, 'mp-ry__tcard--active');
    setState(slotC, 'mp-ry__tcard--preview');

    setTimeout(function () {
      // Rotate: B is now active, C is now preview, A gets recycled
      var old = slotA;
      slotA = slotB;
      slotB = slotC;
      slotC = old;

      // Park the recycled slot off-screen (no transition)
      setState(slotC, 'mp-ry__tcard--hidden');

      cur = (cur + 1) % N;
      busy = false;
    }, 650);
  });

  init();
})();






// ─── Section CTA buttons parallax ────────────────────────────────────────────
(function () {
  var pills = document.querySelectorAll('.mp-cta .mp-pill');
  if (!pills.length) return;
  var raf = null;
  function update() {
    raf = null;
    var vh = window.innerHeight;
    pills.forEach(function (pill) {
      var rect = pill.getBoundingClientRect();
      if (rect.bottom < -150 || rect.top > vh + 150) { pill.style.transform = ''; return; }
      var off = Math.max(-200, Math.min(200, vh * 0.5 - (rect.top + rect.height * 0.5)));
      pill.style.transform = 'translateY(' + (off * 0.035) + 'px)';
    });
  }
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();
}());


// ─── Hero slides parallax ────────────────────────────────────────────────────
(function () {
  var hero = document.getElementById('mpHero');
  if (!hero) return;
  var raf = null;
  function update() {
    raf = null;
    var rect = hero.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    var sCenter = rect.top + rect.height * 0.5;
    var vCenter = window.innerHeight * 0.5;
    // clamp ±400px × 0.15 = max ±60px; image extends ±8% (~72px at 900px hero)
    var offset = Math.max(-400, Math.min(400, vCenter - sCenter));
    var imgs = hero.querySelectorAll('.mp-hero__slide img');
    imgs.forEach(function (img) {
      img.style.transform = 'translateY(' + (offset * 0.15) + 'px)';
    });
  }
  window.addEventListener('scroll', function () {
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });
  update();
}());


// ─── About author parallax (matches media page card pattern) ─────────────────
(function () {
  var heading  = document.querySelector('.mp-about__heading');
  var portrait = document.querySelector('.mp-about__portrait img');
  var text     = document.querySelector('.mp-about__text');
  if (!heading && !portrait && !text) return;
  var raf = null;
  function update() {
    raf = null;
    var vh = window.innerHeight;
    var section = document.querySelector('.mp-about');
    if (!section) return;
    var rect = section.getBoundingClientRect();
    if (rect.bottom < -150 || rect.top > vh + 150) {
      if (heading)  heading.style.transform  = '';
      if (portrait) portrait.style.transform = '';
      if (text)     text.style.transform     = '';
      return;
    }
    var off = Math.max(-200, Math.min(200, vh * 0.5 - (rect.top + rect.height * 0.5)));
    if (heading)  heading.style.transform  = 'translateY(' + (off * 0.10) + 'px)';
    if (portrait) portrait.style.transform = 'scale(1.08) translateY(' + (off * 0.12) + 'px)';
    if (text)     text.style.transform     = 'translateY(' + (off * 0.06) + 'px)';
  }
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();
}());
