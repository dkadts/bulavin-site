// ─── Hero Slider (auto-advance every 3s) ────────────────────────
(function () {
  var slides     = document.querySelectorAll('.hero__slide');
  var indicators = document.querySelectorAll('#heroIndicators .pill');
  if (!slides.length) return;

  var current = 0;
  var total   = slides.length;
  var timer;

  function goTo(i) {
    slides[current].classList.remove('active');
    if (indicators[current]) indicators[current].classList.remove('active');
    current = (i + total) % total;
    slides[current].classList.add('active');
    if (indicators[current]) indicators[current].classList.add('active');
  }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(function () { goTo(current + 1); }, 3000);
  }

  indicators.forEach(function (pill, i) {
    pill.addEventListener('click', function () { goTo(i); startAuto(); });
  });

  startAuto();
})();


// ─── Custom {Next} cursor over hero ─────────────────────────────
(function () {
  var hero   = document.getElementById('hero');
  var cursor = document.getElementById('heroCursor');
  if (!hero || !cursor) return;

  var inside = false;

  hero.addEventListener('mousemove', function (e) {
    cursor.style.left = e.clientX + 'px';
    cursor.style.top  = e.clientY + 'px';
    if (!inside) { cursor.style.opacity = '1'; inside = true; }
  });

  hero.addEventListener('mouseleave', function () {
    cursor.style.opacity = '0';
    inside = false;
  });

  // click on hero → next slide
  hero.addEventListener('click', function () {
    var s   = document.querySelectorAll('.hero__slide');
    var cur = Array.from(s).findIndex(function (x) { return x.classList.contains('active'); });
    var nxt = (cur + 1) % s.length;
    s[cur].classList.remove('active');
    s[nxt].classList.add('active');
    var pills = document.querySelectorAll('#heroIndicators .pill');
    if (pills[cur]) pills[cur].classList.remove('active');
    if (pills[nxt]) pills[nxt].classList.add('active');
  });
})();


// ─── Scrolled header (transparent → #F2F2F2) ────────────────────
(function () {
  var hero   = document.getElementById('hero');
  var header = document.getElementById('siteHeader');
  if (!hero || !header) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        header.classList.remove('header--scrolled');
      } else {
        header.classList.add('header--scrolled');
      }
    });
  }, { threshold: 0.05 });

  io.observe(hero);
})();


// ─── Block 2: magnetic-drift pills + spotlight hover ────────────
(function () {
  var block = document.querySelector('.block-2');
  var wraps = document.querySelectorAll('.pill-wrap');
  if (!block || !wraps.length) return;

  var maxPull = 36;  // px, max drift toward cursor
  var radius  = 1000; // px, falloff range
  var bases   = [];

  function computeBases() {
    var rect = block.getBoundingClientRect();
    bases = Array.from(wraps).map(function (wrap) {
      var mx = wrap.style.getPropertyValue('--mx');
      var my = wrap.style.getPropertyValue('--my');
      wrap.style.setProperty('--mx', '0px');
      wrap.style.setProperty('--my', '0px');
      var r = wrap.getBoundingClientRect();
      if (mx) wrap.style.setProperty('--mx', mx);
      if (my) wrap.style.setProperty('--my', my);
      return {
        cx: r.left + r.width / 2 - rect.left,
        cy: r.top + r.height / 2 - rect.top
      };
    });
  }
  computeBases();
  window.addEventListener('resize', computeBases);

  block.addEventListener('mousemove', function (e) {
    var rect = block.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;
    wraps.forEach(function (wrap, i) {
      var b    = bases[i];
      var dx   = mx - b.cx;
      var dy   = my - b.cy;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var pull = Math.max(0, Math.min(1, (radius - dist) / radius));
      var tx   = (dx / dist) * pull * maxPull;
      var ty   = (dy / dist) * pull * maxPull;
      wrap.style.setProperty('--mx', tx.toFixed(2) + 'px');
      wrap.style.setProperty('--my', ty.toFixed(2) + 'px');
    });
  });

  block.addEventListener('mouseleave', function () {
    wraps.forEach(function (wrap) {
      wrap.style.setProperty('--mx', '0px');
      wrap.style.setProperty('--my', '0px');
    });
  });

  // hover spotlight gradient follows cursor inside each pill
  document.querySelectorAll('.collection-pill').forEach(function (pill) {
    pill.addEventListener('mousemove', function (e) {
      var r = pill.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width) * 100;
      var y = ((e.clientY - r.top) / r.height) * 100;
      pill.style.setProperty('--gx', x + '%');
      pill.style.setProperty('--gy', y + '%');
    });
  });
})();


// ─── Section title reveal (fade up + blur, Apple-style) ─────────
(function () {
  if (!('IntersectionObserver' in window)) return;
  var titles = document.querySelectorAll('.section-title');
  if (!titles.length) return;

  titles.forEach(function (title) {
    var lines = title.querySelectorAll('.section-title__line');
    if (!lines.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          lines.forEach(function (l) { l.classList.add('visible'); });
          io.disconnect();
        }
      });
    }, { threshold: 0.3 });

    io.observe(title);
  });
})();


// ─── Block 3: click-to-advance carousel (infinite loop) ─────────
(function () {
  var tracks = document.querySelectorAll('.marquee__track');
  if (!tracks.length) return;

  tracks.forEach(function (track) {
    var cards = track.querySelectorAll('.marquee__card');
    var half = cards.length / 2; // one unique set (track is duplicated x2)
    var isRow1 = !!track.closest('.marquee--row1');
    var pos = 0;       // px scrolled so far
    var widths = [];   // width + gap for cards[0..half-1] (duplicates match)
    var setWidth = 0;  // total width of one unique set
    var clickCount = 0;
    var firstMeasure = true;

    function measure() {
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      widths = [];
      setWidth = 0;
      for (var k = 0; k < half; k++) {
        var w = cards[k].getBoundingClientRect().width + gap;
        widths.push(w);
        setWidth += w;
      }
      if (firstMeasure) {
        if (isRow1) pos = widths[0] / 2; // row 1: start half a card in, so a partial card shows on the left
        firstMeasure = false;
      }
      track.style.transition = 'none';
      track.style.transform = 'translateX(' + (-pos) + 'px)';
    }
    measure();
    window.addEventListener('resize', measure);

    track.addEventListener('transitionend', function (e) {
      if (e.propertyName !== 'transform') return;
      if (pos >= setWidth) {
        pos -= setWidth;
        track.style.transition = 'none';
        track.style.transform = 'translateX(' + (-pos) + 'px)';
      }
    });

    cards.forEach(function (card) {
      card.addEventListener('click', function (e) {
        e.preventDefault();
        pos += widths[clickCount % half];
        clickCount++;
        track.style.transition = 'transform 0.7s var(--ease)';
        track.style.transform = 'translateX(' + (-pos) + 'px)';
      });
    });
  });
})();


// ─── Block 3: {Next} cursor over marquee cards ──────────────────
(function () {
  var cursor    = document.getElementById('heroCursor');
  var marquees  = document.querySelectorAll('.marquee');
  if (!cursor || !marquees.length) return;

  marquees.forEach(function (m) {
    m.addEventListener('mousemove', function (e) {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top  = e.clientY + 'px';
      cursor.style.opacity = '1';
    });
    m.addEventListener('mouseleave', function () {
      cursor.style.opacity = '0';
    });
  });
})();


// ─── Filter tabs (catalog page) ─────────────────────────────────
(function () {
  var tabs = document.querySelectorAll('.filter-tab');
  if (!tabs.length) return;
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('active'); });
      tab.classList.add('active');
    });
  });
})();


// ─── Collection indicator pills ─────────────────────────────────
(function () {
  document.querySelectorAll('.collection__indicators').forEach(function (group) {
    var pills = group.querySelectorAll('.pill');
    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        pills.forEach(function (p) { p.classList.remove('active'); });
        pill.classList.add('active');
      });
    });
  });
})();


// ─── Fade-up on scroll ───────────────────────────────────────────
(function () {
  if (!('IntersectionObserver' in window)) return;
  var style = document.createElement('style');
  style.textContent =
    '.fade-up{opacity:0;transform:translateY(14px);transition:opacity .9s cubic-bezier(.16,1,.3,1),transform .9s cubic-bezier(.16,1,.3,1)}' +
    '.fade-up.visible{opacity:1;transform:none}';
  document.head.appendChild(style);

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08 });

  document.querySelectorAll('.photo-item, .catalog-card, .about__portrait, .about__content')
    .forEach(function (el) { el.classList.add('fade-up'); io.observe(el); });
})();
