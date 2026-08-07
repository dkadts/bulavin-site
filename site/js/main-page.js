// ─── Global debounced resize dispatcher ──────────────────────────
// ONE 150 ms setTimeout for the whole page — every IIFE registers via
// window.__onResize(cb). Recalculation runs only AFTER the user has
// finished resizing (or after iOS URL-bar toggle settles), instead of
// firing separate work per resize tick. Also pauses carousel-card
// videos before recalc so hardware decoders release during the
// layout flurry.
/* ─── Collab form: submit → POST /api/collab-submit → email в yasastudios@gmail.com ───
       Email обязателен + должен содержать @ (pattern .+@.+). Остальные поля свободные.
       Endpoint отвечает { success: true, id } — показываем ✓ sent на 5 сек, ошибку — «try again». */
(function () {
  var applyBtn = document.getElementById('collabApply');
  var form     = document.getElementById('collabForm');
  var success  = document.getElementById('collabSuccess');
  if (!applyBtn || !form) return;

  var emailEl = document.getElementById('collabEmail');
  var conEl   = document.getElementById('collabContacts');
  var descEl  = document.getElementById('collabDesc');

  function restoreBtn() {
    applyBtn.textContent = 'apply form';
    applyBtn.disabled = false;
  }
  function flashSuccess(txt) {
    if (success) {
      success.textContent = txt || '';
      success.classList.add('mp-collab__success--show');
    }
    setTimeout(function () {
      restoreBtn();
      if (success) success.classList.remove('mp-collab__success--show');
    }, 5000);
  }

  applyBtn.addEventListener('click', function () {
    if (!form.reportValidity()) return;
    applyBtn.disabled = true;
    applyBtn.textContent = 'sending…';

    var payload = {
      email:       emailEl ? emailEl.value.trim() : '',
      contacts:    conEl   ? conEl.value.trim()   : '',
      description: descEl  ? descEl.value.trim()  : '',
    };

    fetch('/api/collab-submit', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (res) {
      if (res.ok && res.j && res.j.success) {
        form.reset();
        applyBtn.textContent = '✓ sent';
        flashSuccess('');
      } else {
        applyBtn.textContent = 'try again';
        applyBtn.disabled = false;
        console.error('[collab] submit failed:', res.j && res.j.error);
      }
    }).catch(function (e) {
      applyBtn.textContent = 'try again';
      applyBtn.disabled = false;
      console.error('[collab] network error:', e && e.message);
    });
  });
}());


/* ─── Lazy-play videos below fold: подгружаем src + play() только когда
       элемент подходит к viewport. Пауза + выгрузка когда уходит из viewport.
       Ускоряет первичную загрузку страницы (особенно на mobile). ─── */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) {
        if (v.dataset.lazySrc && !v.getAttribute('src')) {
          v.setAttribute('src', v.dataset.lazySrc);
          try { v.load(); } catch (err) {}
        }
        v.play().catch(function () {});
      } else {
        v.pause();
      }
    });
  }, { rootMargin: '200px 0px' });
  document.querySelectorAll('video[data-lazy-src]').forEach(function (v) { io.observe(v); });
}());


window.__onResize = (function () {
  var handlers = [];
  var timer = null;
  window.addEventListener('resize', function () {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = null;
      var vids = document.querySelectorAll('.mp-wcard video, .wp-card__video');
      for (var i = 0; i < vids.length; i++) if (!vids[i].paused) vids[i].pause();
      for (var j = 0; j < handlers.length; j++) {
        try { handlers[j](); } catch (e) {}
      }
    }, 150);
  });
  return function (fn) { handlers.push(fn); };
}());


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
  window.__onResize(measureHero);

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


// ─── Smooth scroll (lerp) — anti-drift + priority mode ────────────
// Kept in sync with site/js/smooth-scroll.js (see that file for the bug notes).
(function () {
  var targetY   = window.scrollY;
  var currentY  = window.scrollY;
  var expectedY = window.scrollY;
  var ease      = 0.08;
  var running   = false;
  var priority  = false;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function step() {
    if (!running) return;
    var diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      currentY  = targetY;
      expectedY = Math.round(currentY);
      window.scrollTo(0, currentY);
      running  = false;
      priority = false;
      return;
    }
    currentY += diff * ease;
    expectedY = Math.round(currentY);
    window.scrollTo(0, currentY);
    requestAnimationFrame(step);
  }

  window.addEventListener('wheel', function (e) {
    if (document.body.classList.contains('modal-open')) return;
    if (priority) { e.preventDefault(); return; }
    e.preventDefault();
    var delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 40;
    if (e.deltaMode === 2) delta *= window.innerHeight;
    targetY = Math.max(0, Math.min(maxScroll(), targetY + delta));
    if (!running) { running = true; requestAnimationFrame(step); }
  }, { passive: false });

  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - expectedY) < 2) return;
    currentY  = window.scrollY;
    targetY   = window.scrollY;
    expectedY = window.scrollY;
    running   = false;
    priority  = false;
  }, { passive: true });

  window.smoothScrollTo = function (y, opts) {
    opts = opts || {};
    targetY = Math.max(0, Math.min(maxScroll(), y | 0));
    if (opts.priority) priority = true;
    if (!running) { running = true; requestAnimationFrame(step); }
  };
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
      /* Первый вызов: src на visEl ставим напрямую (без A/B swap).
         На iOS/Android autoplay muted+playsinline срабатывает только если src
         был задан до пользовательского взаимодействия. A/B swap через canplay
         на первый видео давал черный экран + player icon (autoplay blocked). */
      if (!visEl.getAttribute('src')) {
        current = src;
        visEl.src = src;
        visEl.style.opacity = '1';
        visEl.play().catch(function () {});
        return;
      }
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
    /* Разблокировка autoplay при первом тапе (fallback для iOS Safari,
       который может блокировать даже muted play без user gesture) */
    forcePlay: function () {
      visEl.play().catch(function () {});
    },
    /* iOS Safari игнорирует hidEl.src = ... вне user gesture — preload
       "висит" без загрузки, и первый свайп ждёт canplay. Явный load()
       под первым touchstart форсирует fetch буфера. */
    warm: function () {
      try { hidEl.load(); } catch (e) {}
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
  // v36: preview-видео с Cloudflare R2 public bucket (bulavin-preview root).
  // Titles/badges синхронизированы с site/data/wallpapers.js (после переименования
  // Spheres на цвета + Astro на Aurora Bar/Skadar + ap03 = Alien Globe (green)).
  var R2 = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/';
  var POSTER_BASE = 'data/wallpaper-posters/wprv-';
  var vids = [
    { id: 'at03', src: R2 + 'at03-prv.mp4', poster: POSTER_BASE + '0.jpg',  name: 'Crescent Moon',        col: 'astro',        badge: 'new' },
    { id: 'ur05', src: R2 + 'ur05-prv.mp4', poster: POSTER_BASE + '1.jpg',  name: 'Neon Arena III',       col: 'urban',        badge: 'special offer' },
    { id: 'sp05', src: R2 + 'sp05-prv.mp4', poster: POSTER_BASE + '2.jpg',  name: 'Light Sphere II',      col: 'spheres',      badge: 'new' },
    { id: 'bb04', src: R2 + 'bb04-prv.mp4', poster: POSTER_BASE + '3.jpg',  name: 'Gloss',                col: 'bubbles',      badge: 'new' },
    { id: 'wr06', src: R2 + 'wr06-prv.mp4', poster: POSTER_BASE + '4.jpg',  name: 'Golden Waves VI',      col: 'waves',        badge: 'bestseller' },
    { id: 'wr03', src: R2 + 'wr03-prv.mp4', poster: POSTER_BASE + '5.jpg',  name: 'Neon Pink Waves III',  col: 'waves',        badge: 'special offer' },
    { id: 'sp01', src: R2 + 'sp01-prv.mp4', poster: POSTER_BASE + '6.jpg',  name: 'Aqua Sphere',          col: 'spheres',      badge: 'new' },
    { id: 'bb03', src: R2 + 'bb03-prv.mp4', poster: POSTER_BASE + '7.jpg',  name: 'Bubble II',            col: 'bubbles',      badge: 'bestseller' },
    { id: 'sl01', src: R2 + 'sl01-prv.mp4', poster: POSTER_BASE + '8.jpg',  name: 'Lava I',               col: 'solaris',      badge: 'new' },
    { id: 'bb01', src: R2 + 'bb01-prv.mp4', poster: POSTER_BASE + '9.jpg',  name: 'Air & Light',          col: 'bubbles',      badge: 'new' },
    { id: 'ap03', src: R2 + 'ap03-prv.mp4', poster: POSTER_BASE + '10.jpg', name: 'Alien Globe (green)',  col: 'alien-puddle', badge: 'new' },
    { id: 'ur02', src: R2 + 'ur02-prv.mp4', poster: POSTER_BASE + '11.jpg', name: 'Firework',             col: 'urban',        badge: 'special offer' },
    { id: 'ur01', src: R2 + 'ur01-prv.mp4', poster: POSTER_BASE + '12.jpg', name: 'City 17',              col: 'urban',        badge: 'new' },
  ];

  /* Dynamic price: base per item from window.WALLPAPERS_DATA (source of truth in
     data/wallpapers.js). If cart has ≥1 item AND this item is not yet in cart,
     show <base> struck through + <base − 2> as discounted (mirrors wallpapers.js
     priceMarkupFor). Kept in sync via cart:change. */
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
    var cart = window.CART;
    var cartHas    = cart && cart.count() > 0;
    var thisInCart = cart && cart.has(itemId);
    if (cartHas && !thisInCart) {
      var discounted = Math.max(0, base - 2);
      return '<span class="wp-card__price-old">' + base + ' €</span>' +
             '<span class="wp-card__price-new">' + discounted + ' €</span>';
    }
    return base + ' €';
  }
  function refreshAllPrices() {
    if (!track) return;
    var nodes = track.querySelectorAll('.wp-card__price[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].innerHTML = priceMarkupFor(nodes[i].getAttribute('data-id'));
    }
  }
  window.addEventListener('cart:change', refreshAllPrices);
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
          '<span class="wp-card__price" data-id="' + v.id + '">' + priceMarkupFor(v.id) + '</span>' +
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

      // Hover-to-play: 150ms intent-debounce prevents seek-storm when the
      // mouse skims across multiple cards. currentTime reset removed —
      // video resumes where it paused instead of forcing an expensive
      // seek-to-0 on every mouseleave. Active card has pointer-events:none
      // so mouseenter never fires on it.
      var vid = card.querySelector('video');
      if (vid) {
        /* Guard: touch-браузеры симулируют mouseenter при свайпе поверх peek-карточек,
           отчего peek-видео начинало играть параллельно с телефоном. Разрешаем только
           hover-capable устройствам (desktop). */
        var canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
        if (canHover) {
          var hoverSrc = encodeURI(vids[vidIdx].src);
          var _hT;
          card.addEventListener('mouseenter', function () {
            clearTimeout(_hT);
            _hT = setTimeout(function () {
              vid.play().catch(function () {});
              if (WallpaperPhone) WallpaperPhone.preload(hoverSrc);
            }, 150);
          });
          card.addEventListener('mouseleave', function () { clearTimeout(_hT); vid.pause(); });
        }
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
    // Duplicate next-video preload removed — the eager preload on window.load
    // already buffers the neighbouring videos; re-triggering preload here
    // was aborting the in-flight download and restarting it, thrashing
    // the network and delaying the next click.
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

    // Rate-limit: 300ms — блокирует случайные двойные тапы, но не мешает
    // нормальному темпу пользовательских свайпов. Было 1000ms — слишком долго.
    var now = Date.now();
    if (now - lastNavTime < 300) return;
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

  // ── Свайп по стейджу wallpapers — 1 карточка за жест, порог 40px.
  //    Как только распознали горизонтальный жест — блокируем vertical scroll
  //    (preventDefault на touchmove с {passive:false}). Страница не съезжает. ──
  (function () {
    var sX = 0, sY = 0, tracking = false, swipingH = false;
    stageEl.addEventListener('touchstart', function (e) {
      sX = e.touches[0].clientX;
      sY = e.touches[0].clientY;
      tracking = true;
      swipingH = false;
    }, { passive: true });
    stageEl.addEventListener('touchmove', function (e) {
      if (!tracking) return;
      var dx = e.touches[0].clientX - sX;
      var dy = e.touches[0].clientY - sY;
      if (!swipingH && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        swipingH = true;
      }
      if (swipingH) e.preventDefault();   // блок vertical scroll на этом жесте
    }, { passive: false });
    stageEl.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sX;
      var dy = e.changedTouches[0].clientY - sY;
      swipingH = false;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      goTo(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }());

  // ── Phone click → wallpapers.html#collection (hash — wallpapers.js читает hash) ──
  phoneEl.addEventListener('click', function () {
    window.location.href = 'wallpapers.html#' + encodeURIComponent(vids[cur].col);
  });

  // ── Card click ──
  /* Peek-карточка → goTo (сдвиг карусели). Активная центральная → навигация
     на wallpapers.html#col (дублирует phone click, т.к. на mobile центральная
     карточка перекрыта телефоном, но клики бывают по краям). */
  track.addEventListener('click', function (e) {
    var card = e.target.closest('[data-tpos]');
    if (!card) return;
    var tPos = parseInt(card.getAttribute('data-tpos'), 10);
    var vidIdx = trackArr[tPos];
    if (tPos === curTrackPos) {
      window.location.href = 'wallpapers.html#' + encodeURIComponent(vids[vidIdx].col);
      return;
    }
    goTo(vidIdx);
  });

  // ── Re-center on resize (debounced via global 150ms dispatcher) ──
  window.__onResize(function () { setTrackX(curTrackPos, false); });

  // ── Init ──
  buildTrack();
  initDots();
  requestAnimationFrame(function () { setTrackX(curTrackPos, false); syncVideos(); });
  if (WallpaperPhone) {
    WallpaperPhone.setVideo(encodeURI(vids[cur].src));
    /* v29: пред-грузим следующий видео на hidEl, чтобы ПЕРВЫЙ свайп имел
       готовый буфер и переключение phone-видео произошло мгновенно
       (иначе первый setVideo идёт через canplay ожидание, phone молчит). */
    requestAnimationFrame(function () {
      if (WallpaperPhone.preload) {
        WallpaperPhone.preload(encodeURI(vids[(cur + 1) % N].src));
      }
    });
  }

  /* iOS Safari fallback: если autoplay заблокирован, при первом touch
     принудительно вызываем play() на visible video. Once — снимаем listener. */
  document.addEventListener('touchstart', function () {
    if (WallpaperPhone) {
      if (WallpaperPhone.forcePlay) WallpaperPhone.forcePlay();
      if (WallpaperPhone.warm)      WallpaperPhone.warm();
    }
  }, { once: true, passive: true });

  // ── Eager preload: buffer nearest neighbours only ──────────────
  // Was N (13 parallel video downloads + decoders on window.load) — a
  // ~200MB memory spike that froze the tab. 3 neighbours = enough for
  // instant-swap on next/prev click without the freeze.
  var _preloadCache = [];
  window.addEventListener('load', function () {
    for (var j = 0; j < 3; j++) {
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
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/swamp_01_guardian.webp',            name: 'Swamps',           id: 'swamps'           },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/com_01_grandad_s_kitchen.webp', name: 'Russian Youth', id: 'russian-youth'    },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_01_ring.webp',         name: 'Northern Lights',  id: 'northern-lights'  },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/puddle_01_stranger-2.webp',           name: 'Puddle',           id: 'puddle'           },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/bel_01_neon.webp',                name: 'Belgrade',         id: 'belgrade'         },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/bw_01_air_of_youth.webp',           name: 'Etudes',           id: 'etudes'           },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/mn_01_wildfire.webp',           name: 'Montenegro',       id: 'montenegro'       },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/portrait_01_witch.webp',  name: 'Nature Portraits', id: 'nature-portraits' },
    { img: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_01_visitor.webp',       name: 'Russian North',    id: 'russian-north'    },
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

  // ── Свайп по стейджу photo collections — 1 карточка + блок vertical scroll ──
  (function () {
    var sX = 0, sY = 0, tracking = false, swipingH = false;
    stageEl.addEventListener('touchstart', function (e) {
      sX = e.touches[0].clientX;
      sY = e.touches[0].clientY;
      tracking = true;
      swipingH = false;
    }, { passive: true });
    stageEl.addEventListener('touchmove', function (e) {
      if (!tracking) return;
      var dx = e.touches[0].clientX - sX;
      var dy = e.touches[0].clientY - sY;
      if (!swipingH && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        swipingH = true;
      }
      if (swipingH) e.preventDefault();
    }, { passive: false });
    stageEl.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sX;
      var dy = e.changedTouches[0].clientY - sY;
      swipingH = false;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      goTo(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }());

  window.__onResize(function () { setTrackX(curTrackPos, false); });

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
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_03_light.webp',     cls: 'mp-nl__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_06_schaman.webp',   cls: 'mp-nl__card--pt' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_04_stargazer.webp', cls: 'mp-nl__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_02_Loznica.webp',   cls: 'mp-nl__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_05_abyss.webp',     cls: 'mp-nl__card--pt' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_07_Gucevo.webp',    cls: 'mp-nl__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_01_ring.webp',      cls: 'mp-nl__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/nor_07_endless.webp',   cls: 'mp-nl__card--pt' },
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

  window.__onResize(function () { setTrackX(curTrackPos, false); });

  buildTrack();
  requestAnimationFrame(function () { setTrackX(BUFFER, false); });
})();


// ─── Russian North carousel (click-to-advance, same {Next} cursor) ───
(function () {
  var photos = [
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_01_visitor.webp',  cls: 'mp-rn__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_02_graveyard.webp', cls: 'mp-rn__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_03_whale.webp',     cls: 'mp-rn__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_04_waiting.webp',   cls: 'mp-rn__card--ls' },
    { src: 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/north_05_leviathan.webp', cls: 'mp-rn__card--ls' },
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

  window.__onResize(function () { setTrackX(curTrackPos, false); });

  buildTrack();
  requestAnimationFrame(function () { setTrackX(BUFFER + 1, false); });
})();


// ─── Russian Youth: 3-slot carousel (preview flows into active, grows in size) ───
(function () {
  var BASE = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/';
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
      // scale(1.08) — buffer so translateY never reveals the hero background
      // (also gives extra photo margin for adaptive viewports)
      img.style.transform = 'scale(1.08) translateY(' + (offset * 0.1275) + 'px)';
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


// ─── Photo Collections carousel — image parallax (same pattern as About author portrait) ──
(function () {
  var section = document.querySelector('.mp-collections');
  if (!section) return;
  var raf = null;
  function update() {
    raf = null;
    var vh = window.innerHeight;
    var rect = section.getBoundingClientRect();
    var imgs = section.querySelectorAll('.mp-ccard__img img');
    if (rect.bottom < -150 || rect.top > vh + 150) {
      imgs.forEach(function (img) { img.style.transform = ''; });
      return;
    }
    var off = Math.max(-200, Math.min(200, vh * 0.5 - (rect.top + rect.height * 0.5)));
    imgs.forEach(function (img) {
      img.style.transform = 'scale(1.08) translateY(' + (off * 0.12) + 'px)';
    });
  }
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  // Re-run once the carousel finishes populating (JS builds cards after DOMContentLoaded)
  window.addEventListener('load', update);
  update();
}());


// ─── INCIPIENCE captions — fade-up on view + scroll parallax ────
(function () {
  var section = document.querySelector('.mp-nl__captions');
  if (!section) return;
  var caps   = section.querySelectorAll('.mp-nl__cap');
  var inners = section.querySelectorAll('.mp-nl__cap > span');
  if (!caps.length) return;

  // 1) Fade-up entrance with stagger
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var idx = Array.prototype.indexOf.call(inners, entry.target);
        entry.target.style.transitionDelay = (idx * 0.12) + 's';
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    inners.forEach(function (el) { observer.observe(el); });
  } else {
    inners.forEach(function (el) { el.classList.add('visible'); });
  }

  // 2) Continuous scroll parallax — each caption drifts at a slightly different rate
  var raf = null;
  function update() {
    raf = null;
    var rect = section.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    var sCenter = rect.top + rect.height * 0.5;
    var vCenter = window.innerHeight * 0.5;
    var offset  = Math.max(-800, Math.min(800, vCenter - sCenter));
    caps.forEach(function (cap) {
      // Unified parallax factor across all objects (matches hero + meta)
      cap.style.transform = 'translateY(' + (offset * 0.1275) + 'px)';
    });
  }
  window.addEventListener('scroll', function () {
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });
  update();
}());


// ─── INCIPIENCE film preview — zoom-in parallax on scroll ────────
(function () {
  var stage = document.getElementById('mpNlFilmStage');
  var video = document.getElementById('mpNlFilmVideo');
  if (!stage || !video) return;

  var ticking = false;

  function update() {
    var rect     = stage.getBoundingClientRect();
    var viewH    = window.innerHeight;
    // progress 0 → stage just entering viewport (top at bottom edge)
    // progress 1 → stage just left viewport (bottom at top edge)
    var progress = (viewH - rect.top) / (viewH + rect.height);
    progress     = Math.max(0, Math.min(1, progress));

    // Bell curve: peak zoom when stage is centered in viewport
    var zoomFactor = 1 - Math.abs(progress - 0.5) * 2;   // 0 → 1 → 0
    var scale      = 1 + 0.15 * zoomFactor;              // 1.0 → 1.15 → 1.0

    video.style.transform = 'scale(' + scale.toFixed(4) + ')';
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', function () {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });

  // Make sure preview keeps playing after tab-switch pauses
  video.addEventListener('loadeddata', function () { video.play().catch(function () {}); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) video.play().catch(function () {});
  });

  /* iOS Safari: muted+playsinline autoplay может быть заблокирован до
     первого user-gesture. loadeddata firer уже пробовал — но play() без
     user gesture тихо reject-ится. При первом touch форсируем play(). */
  document.addEventListener('touchstart', function () {
    video.play().catch(function () {});
  }, { once: true, passive: true });

  update();
}());


// ─── Author name — mobile "lav" alignment via runtime font measurement ──
//   На пропорциональном шрифте ch-приближение даёт погрешность → "l"
//   визуально наезжает на "s". Меряем реальную ширину "Yaros", "Bu",
//   "lav", "in" через offscreen-probe в том же шрифте/кегле, выставляем
//   inline padding так, чтобы "l" каждого "lav" был в одинаковой X-координате,
//   а bbox композиции центрировался на 50% viewport.
(function () {
  var name = document.querySelector('.mp-about__name');
  if (!name) return;

  function apply() {
    var yaros   = name.children[0];
    var bulavin = name.children[1];
    if (!yaros || !bulavin) return;

    /* Desktop — очищаем inline padding, отдаём стилю main-page.css */
    if (!window.matchMedia || !window.matchMedia('(max-width: 768px)').matches) {
      yaros.style.paddingRight = '';
      bulavin.style.paddingLeft = '';
      return;
    }

    var cs = getComputedStyle(name);
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;top:-9999px;left:-9999px;pointer-events:none;';
    probe.style.fontFamily = cs.fontFamily;
    probe.style.fontSize   = cs.fontSize;
    probe.style.fontWeight = cs.fontWeight;
    probe.style.fontStyle  = cs.fontStyle;
    probe.style.letterSpacing = cs.letterSpacing;
    document.body.appendChild(probe);

    function W(s) { probe.textContent = s; return probe.getBoundingClientRect().width; }
    var yarosW = W('Yaros');
    var buW    = W('Bu');
    var lavW   = W('lav');
    var inW    = W('in');

    document.body.removeChild(probe);

    var C = name.getBoundingClientRect().width;
    if (!C) return;

    /* Yaroslav = "Yaros"+"lav"; text-align:right, padding-right = R
       → "v" ends at C-R; "l" position = C - R - lavW.
       Bulavin  = "Bu"+"lav"+"in"; text-align:left, padding-left = L
       → "B" starts at L; "l" position = L + buW.
       Alignment: C - R - lavW = L + buW  →  R + L = C - lavW - buW.
       Bbox = [Yaroslav_left, Bulavin_right] = [C-R-yarosW-lavW, L+buW+lavW+inW].
       Center on 50% → R = (C - lavW - yarosW + inW)/2,
                       L = (C - lavW - 2·buW + yarosW - inW)/2. */
    var R = (C - lavW - yarosW + inW) / 2;
    var L = (C - lavW - 2 * buW + yarosW - inW) / 2;

    yaros.style.paddingRight   = Math.max(0, R) + 'px';
    bulavin.style.paddingLeft  = Math.max(0, L) + 'px';
  }

  if (document.readyState === 'complete') apply();
  else window.addEventListener('load', apply);

  var _rt = null;
  window.addEventListener('resize', function () {
    if (_rt) clearTimeout(_rt);
    _rt = setTimeout(apply, 150);
  }, { passive: true });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(apply);
  }
}());
