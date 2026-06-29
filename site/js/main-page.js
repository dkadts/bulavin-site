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

  function step() {
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      window.scrollTo(0, currentY);
      running = false;
      return;
    }
    currentY += diff * ease;
    window.scrollTo(0, currentY);
    requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (document.body.classList.contains('modal-open')) return;
    e.preventDefault();
    var delta = e.deltaY;
    // Normalise line/page mode to pixels
    if (e.deltaMode === 1) delta *= 40;
    if (e.deltaMode === 2) delta *= window.innerHeight;
    targetY = Math.max(0, Math.min(
      document.documentElement.scrollHeight - window.innerHeight,
      targetY + delta
    ));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });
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
  zones.forEach(function (z) {
    z.addEventListener('mousemove', function (e) {
      cursor.style.left    = e.clientX + 'px';
      cursor.style.top     = e.clientY + 'px';
      cursor.style.opacity = '1';
    });
    z.addEventListener('mouseleave', function () {
      cursor.style.opacity = '0';
    });
  });
})();


// ─── Wallpaper video carousel (infinite loop) ─────────────────────
(function () {
  var vids = [
    { src: '../visual/video wallpapers/spheres/сфера обои 1.mp4',                    name: 'Sphere 1',     col: 'spheres',             price: '15 €' },
    { src: '../visual/video wallpapers/spheres/сфера обои 2.mp4',                    name: 'Sphere 2',     col: 'spheres',             price: '15 €' },
    { src: '../visual/video wallpapers/spheres/сфера обои 3.mp4',                    name: 'Sphere 3',     col: 'spheres',             price: '15 €' },
    { src: '../visual/video wallpapers/spheres/сфера обои 4.mp4',                    name: 'Sphere 4',     col: 'spheres',             price: '15 €' },
    { src: '../visual/video wallpapers/spheres/сфера обои 5.mp4',                    name: 'Sphere 5',     col: 'spheres',             price: '15 €' },
    { src: '../visual/video wallpapers/sunrise reflections/блики обои 1 30 фпс.mp4', name: 'Reflection 1', col: 'sunrise reflections', price: '15 €' },
    { src: '../visual/video wallpapers/sunrise reflections/блики обои 2 30 фпс.mp4', name: 'Reflection 2', col: 'sunrise reflections', price: '15 €' },
    { src: '../visual/video wallpapers/sunrise reflections/блики обои 4 30 фпс.mp4', name: 'Reflection 4', col: 'sunrise reflections', price: '15 €' },
    { src: '../visual/video wallpapers/sunrise reflections/блики обои 5 30 фпс.mp4', name: 'Reflection 5', col: 'sunrise reflections', price: '15 €' },
    { src: '../visual/video wallpapers/sunrise reflections/блики обои 6 30 фпс.mp4', name: 'Reflection 6', col: 'sunrise reflections', price: '15 €' },
  ];
  var N      = vids.length; // 10
  var BUFFER = 3;            // clone slots on each side → total 16 track positions

  // trackArr[tPos] = vid index — layout: [7,8,9, 0..9, 0,1,2]
  var trackArr = [];
  for (var i = N - BUFFER; i < N; i++) trackArr.push(i);
  for (var i = 0; i < N;      i++) trackArr.push(i);
  for (var i = 0; i < BUFFER; i++) trackArr.push(i);

  var cur         = 0;
  var curTrackPos = BUFFER; // track position of currently shown card (real card[0] = BUFFER)

  var vidA    = document.getElementById('mpVidA');
  var vidB    = document.getElementById('mpVidB');
  var track   = document.getElementById('mpWtrack');
  var dotsEl  = document.getElementById('mpWpDots');
  var stageEl = document.querySelector('.mp-wallpapers__stage');
  var phoneEl = document.getElementById('mpPhone');

  if (!vidA || !track || !dotsEl || !stageEl || !phoneEl) return;

  var activeVid = vidA;
  var nextVid   = vidB;

  // ── Card HTML ──
  function cardHtml(vidIdx) {
    var v = vids[vidIdx];
    return '<div class="mp-wcard__media"><video autoplay muted loop playsinline>' +
        '<source src="' + v.src + '" type="video/mp4"></video></div>' +
      '<div class="mp-wcard__info">' +
        '<span class="mp-wcard__name">'    + v.name  + '</span>' +
        '<span class="mp-wcard__price">'   + v.price + '</span>' +
        '<span class="mp-wcard__collection">Collection: ' + v.col + '</span>' +
        '<span class="mp-wcard__badge">special offer</span>' +
      '</div>';
  }

  // ── Build all 16 cards (10 real + 3 clone each side) ──
  function buildTrack() {
    trackArr.forEach(function (vidIdx, tPos) {
      var card = document.createElement('div');
      card.className = 'mp-wcard' + (tPos === BUFFER ? ' mp-wcard--active' : '');
      card.setAttribute('data-tpos', String(tPos));
      card.innerHTML = cardHtml(vidIdx);
      track.appendChild(card);
    });
  }

  // ── Track translateX: equal visual gap on both sides of phone ──
  function computeTrackX(tPos) {
    var stageW = stageEl.offsetWidth;
    var phoneW = phoneEl.offsetWidth;
    var cards  = track.children;
    if (!cards.length) return 0;
    var cardW = cards[0].offsetWidth;
    var gap   = parseFloat(window.getComputedStyle(track).columnGap) || 0;
    var phoneLeft = (stageW - phoneW) / 2;
    // equalGap = (cardW + 2*gap - phoneW) / 2 ≈ 14.5px @ 1920
    // gives equal left and right spacing between phone edge and nearest visible card
    var equalGap   = (cardW + 2 * gap - phoneW) / 2;
    var targetLeft = phoneLeft - equalGap - cardW;
    return targetLeft - tPos * (cardW + gap);
  }

  // ── Apply track position (animate = CSS transition, else instant) ──
  function setTrackX(tPos, animate) {
    curTrackPos = tPos;
    track.style.transition = animate ? 'transform 0.5s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(tPos) + 'px)';
  }

  // ── After animation: if in clone zone, instant-jump to real equivalent ──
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
      track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
      track.offsetHeight; // flush reflow so next transition starts clean
    }
    updateActiveCard();
  });

  // ── Mark active card by current track position ──
  function updateActiveCard() {
    Array.from(track.children).forEach(function (c, i) {
      c.classList.toggle('mp-wcard--active', i === curTrackPos);
    });
  }

  // ── Dots: create once ──
  function initDots() {
    for (var i = 0; i < N; i++) {
      var s = document.createElement('span');
      s.className = 'mp-dot' + (i === 0 ? ' mp-dot--active' : '');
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

  // ── Phone video crossfade ──
  function crossfade(src) {
    var done = false;
    nextVid.src = src; nextVid.load();
    nextVid.style.opacity  = '0';
    nextVid.style.zIndex   = '2';
    activeVid.style.zIndex = '1';
    function doFade() {
      if (done) return; done = true;
      nextVid.play().catch(function () {});
      nextVid.style.opacity   = '1';
      activeVid.style.opacity = '0';
      setTimeout(function () {
        activeVid.style.zIndex = '0';
        var tmp = activeVid; activeVid = nextVid; nextVid = tmp;
      }, 750);
    }
    nextVid.addEventListener('canplay', function fn() { nextVid.removeEventListener('canplay', fn); doFade(); });
    setTimeout(doFade, 900);
  }

  // ── Navigate to vid index (infinite loop: shortest-path direction) ──
  function goTo(vidIdx) {
    vidIdx = ((vidIdx % N) + N) % N;
    if (vidIdx === cur) return;

    var fwd = ((vidIdx - cur) % N + N) % N; // steps going forward
    var bwd = N - fwd;                       // steps going backward
    var newTrackPos = (fwd <= bwd) ? curTrackPos + fwd : curTrackPos - bwd;

    cur = vidIdx;
    setTrackX(newTrackPos, true);
    updateActiveCard();
    updateDots();
    crossfade(vids[cur].src);
  }

  // ── Dot click ──
  dotsEl.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-idx]');
    if (dot) goTo(parseInt(dot.getAttribute('data-idx'), 10));
  });

  // ── Card click → navigate to that vid ──
  track.addEventListener('click', function (e) {
    var card = e.target.closest('[data-tpos]');
    if (!card) return;
    var tPos   = parseInt(card.getAttribute('data-tpos'), 10);
    var vidIdx = trackArr[tPos];
    goTo(vidIdx);
  });

  // ── Re-center on resize ──
  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  // ── Init ──
  buildTrack();
  initDots();
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });
  vidA.src = vids[0].src;
  vidA.load();
  vidA.play().catch(function () {});
})();


// ─── Wallpapers section parallax ─────────────────────────────────
(function () {
  var section = document.querySelector('.mp-wallpapers');
  var metaRow = document.querySelector('.mp-wallpapers__meta');
  var heading = document.querySelector('.mp-wallpapers__heading');
  if (!section || !metaRow || !heading) return;

  var raf = null;
  function update() {
    raf = null;
    var rect = section.getBoundingClientRect();
    // Only apply when section is near the viewport
    if (rect.bottom < -50 || rect.top > window.innerHeight + 50) {
      metaRow.style.transform = '';
      heading.style.transform  = '';
      return;
    }
    var sCenter = rect.top + rect.height * 0.5;
    var vCenter = window.innerHeight * 0.5;
    // Clamp to ±200px to prevent overflow into adjacent sections
    var offset = Math.max(-200, Math.min(200, vCenter - sCenter));

    metaRow.style.transform = 'translateY(' + (offset * 0.18) + 'px)';
    heading.style.transform  = 'translateY(' + (offset * 0.10) + 'px)';
  }

  window.addEventListener('scroll', function () {
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });

  update();
})();


// ─── Collections carousel (infinite loop) ────────────────────────
(function () {
  var cols = [
    { img: '../visual/photo collections/01_SWAMPS/swamp_01_guardian_3x4.jpg',                    name: 'Swamps'           },
    { img: '../visual/photo collections/02_RUSSIAN_YOUTH/com_01_grandad_s_kitchen_3x4.jpg',      name: 'Russian Youth'    },
    { img: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_03_light_3x4.jpg',                name: 'Northern Lights'  },
    { img: '../visual/photo collections/04_PUDDLE/puddle_01_stranger_3x4.jpg',                   name: 'Puddle'           },
    { img: '../visual/photo collections/05_BELGRADE/bel_01_neon_3x4.jpg',                        name: 'Belgrade'         },
    { img: '../visual/photo collections/06_ETUDES/bw_08_dog_3x4.jpg',                            name: 'Etudes'           },
    { img: '../visual/photo collections/06_MONTENEGRO/mn_01_wildfire_3x4.jpg',                   name: 'Montenegro'       },
    { img: '../visual/photo collections/07_NATURE_PORTRAITS/portrait_01_witch_3x4.jpg',          name: 'Nature Portraits' },
    { img: '../visual/photo collections/09_RUSSIAN_NORTH/north_01_visitor_3x4.jpg',              name: 'Russian North'    },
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
    var cards  = track.children;
    if (!cards.length) return 0;
    var cardW = cards[0].offsetWidth;
    var gap   = parseFloat(window.getComputedStyle(track).columnGap) || 0;
    var targetLeft = (stageW - cardW) / 2;
    return targetLeft - tPos * (cardW + gap);
  }

  function setTrackX(tPos, animate) {
    curTrackPos = tPos;
    track.style.transition = animate ? 'transform 0.5s ease' : 'none';
    track.style.transform  = 'translateX(' + computeTrackX(tPos) + 'px)';
  }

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
      track.style.transform  = 'translateX(' + computeTrackX(curTrackPos) + 'px)';
      track.offsetHeight;
    }
    updateActiveCard();
  });

  function updateActiveCard() {
    Array.from(track.children).forEach(function (c, i) {
      c.classList.toggle('mp-ccard--active', i === curTrackPos);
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
    setTrackX(newTrackPos, true);
    updateActiveCard();
    updateDots();
  }

  dotsEl.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-col]');
    if (dot) goTo(parseInt(dot.getAttribute('data-col'), 10));
  });

  track.addEventListener('click', function (e) {
    var card = e.target.closest('[data-tpos]');
    if (!card) return;
    var tPos   = parseInt(card.getAttribute('data-tpos'), 10);
    var colIdx = trackArr[tPos];
    goTo(colIdx);
  });

  window.addEventListener('resize', function () { setTrackX(curTrackPos, false); });

  buildTrack();
  initDots();
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });
})();


// ─── Northern Lights carousel (click-to-advance, custom cursor) ───
(function () {
  // mt is unique per photo so no two adjacent cards share a top or bottom edge
  var photos = [
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_01_ring_3x4.jpg',     cls: 'mp-nl__card--lg',    mt: '0'    }, // top=0,   bot=32
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_05_abyss.jpg',         cls: 'mp-nl__card--ls-sm', mt: '9vw'  }, // top=9,   bot=22.3
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_04_stargazer_3x4.jpg',cls: 'mp-nl__card--md',    mt: '1.5vw'}, // top=1.5, bot=28.2
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_06_schaman.jpg',       cls: 'mp-nl__card--ls',    mt: '4vw'  }, // top=4,   bot=24
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_02_Loznica_3x4.jpg',  cls: 'mp-nl__card--lg',    mt: '0'    }, // top=0,   bot=32
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_07_endless.jpg',       cls: 'mp-nl__card--ls-sm', mt: '7.5vw'}, // top=7.5, bot=20.8
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_03_light_3x4.jpg',    cls: 'mp-nl__card--md',    mt: '2vw'  }, // top=2,   bot=28.7
    { src: '../visual/photo collections/03_NORTHERN_LIGHTS/nor_07_Gucevo_3x4.jpg',   cls: 'mp-nl__card--sm',    mt: '5.5vw'}, // top=5.5, bot=25.5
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
      card.style.marginTop = p.mt;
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
    { src: '../visual/photo collections/09_RUSSIAN_NORTH/north_01_visitor_3x4.jpg', cls: 'mp-rn__card--pt' },
    { src: '../visual/photo collections/09_RUSSIAN_NORTH/north_02_graveyard.jpg',   cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections/09_RUSSIAN_NORTH/north_03_whale.jpg',       cls: 'mp-rn__card--ls' },
    { src: '../visual/photo collections/09_RUSSIAN_NORTH/north_04_waiting_3x4.jpg', cls: 'mp-rn__card--pt' },
    { src: '../visual/photo collections/09_RUSSIAN_NORTH/north_05_leviathan.jpg',   cls: 'mp-rn__card--ls' },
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
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });
})();


// ─── Russian Youth: 3-slot carousel (preview flows into active, grows in size) ───
(function () {
  var BASE = '../visual/photo collections/02_RUSSIAN_YOUTH/';
  var photos = [
    BASE + 'com_01_grandad_s_kitchen.jpg',
    BASE + 'com_02_actress_1.jpg',
    BASE + 'com_03_actress_2.jpg',
    BASE + 'com_04_petersburg_s_dream.jpg',
    BASE + 'com_05_barbie_queen.jpg',
    BASE + 'com_06_actress_3.jpg',
    BASE + 'com_07_morning.jpg',
    BASE + 'com_08_appartment_1003.jpg',
    BASE + 'com_09_love_first.jpg',
    BASE + 'com_10_game_over.jpg',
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
