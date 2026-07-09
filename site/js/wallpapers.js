(function () {
  var data   = window.WALLPAPERS_DATA;
  var grid   = document.getElementById('wpGrid');
  var pills  = document.querySelectorAll('.wp-pill[data-filter]');
  if (!data || !grid) return;

  var activeFilter = 'waves';

  // Encode a raw file path: each segment encoded, slashes and .. preserved
  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

  var vidObserver; // declared before loop so mouseenter can reference it

  // Build all cards once
  data.items.forEach(function (item) {
    var article = document.createElement('article');
    article.className = 'wp-card';
    article.setAttribute('data-collection', item.collection);
    article.setAttribute('data-id', item.id);

    var media = document.createElement('div');
    media.className = 'wp-card__media';

    var video = document.createElement('video');
    video.className = 'wp-card__video';
    video.muted     = true;
    video.loop      = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('preload', 'metadata');
    video.dataset.src = encodePath(item.video); // lazy: src set by IntersectionObserver
    media.appendChild(video);

    var foot = document.createElement('footer');
    foot.className = 'wp-card__foot';

    var row1 = document.createElement('div');
    row1.className = 'wp-card__row';
    row1.innerHTML =
      '<span class="wp-card__title">' + item.title + '</span>' +
      '<span class="wp-card__price">' + item.price + '</span>';

    var row2 = document.createElement('div');
    row2.className = 'wp-card__row';
    row2.innerHTML =
      '<span class="wp-card__coll">collection: ' + item.collection + '</span>' +
      (item.badge ? '<span class="wp-badge">' + item.badge + '</span>' : '');

    foot.appendChild(row1);
    foot.appendChild(row2);

    article.appendChild(media);
    article.appendChild(foot);
    grid.appendChild(article);

    // Video hover: load src on demand if not yet loaded, then play
    media.addEventListener('mouseenter', function () {
      if (video.dataset.src) {
        video.src = video.dataset.src;
        delete video.dataset.src;
        if (vidObserver) vidObserver.unobserve(video);
      }
      video.play().catch(function () {});
    });
    media.addEventListener('mouseleave', function () {
      video.pause();
      video.currentTime = 0;
    });

    // Card click → open product modal
    article.addEventListener('click', function () {
      if (typeof window.openProductModal === 'function') {
        window.openProductModal(item);
      }
    });
  });

  // Lazy-load video src via IntersectionObserver (600px pre-load margin)
  var lazyVids = grid.querySelectorAll('.wp-card__video[data-src]');
  if ('IntersectionObserver' in window) {
    vidObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var v = entry.target;
          if (v.dataset.src) {
            v.src = v.dataset.src;
            delete v.dataset.src;
          }
          vidObserver.unobserve(v);
        }
      });
    }, { rootMargin: '600px 0px' });
    lazyVids.forEach(function (v) { vidObserver.observe(v); });
  } else {
    lazyVids.forEach(function (v) { v.src = v.dataset.src; });
  }

  // Filter logic
  function applyFilter(filter) {
    activeFilter = filter;
    grid.querySelectorAll('.wp-card').forEach(function (card) {
      var col = card.getAttribute('data-collection');
      card.classList.toggle('wp-card--hidden', col !== filter);
    });
    pills.forEach(function (pill) {
      pill.classList.toggle('wp-pill--active', pill.getAttribute('data-filter') === filter);
    });
  }

  // Pill click handler
  pills.forEach(function (pill) {
    if (pill.classList.contains('wp-pill--soon')) return;
    pill.addEventListener('click', function () {
      applyFilter(pill.getAttribute('data-filter'));
    });
  });

  // Init: use URL ?filter= param if present and valid, else default to waves
  var urlFilter = new URLSearchParams(window.location.search).get('filter');
  var validFilters = Array.from(pills).map(function (p) { return p.getAttribute('data-filter'); });
  applyFilter(urlFilter && validFilters.indexOf(urlFilter) !== -1 ? urlFilter : 'waves');
})();


// ─── Header hide/show on scroll ──────────────────────────────────
// Hides when scrolling DOWN past the heading area (before cards appear).
// Reappears immediately on any scroll UP.
(function () {
  var header    = document.getElementById('siteHeader');
  var wpHeader  = document.querySelector('.wp-header');
  if (!header || !wpHeader) return;

  var lastY   = window.scrollY;
  var trigger = 0;

  function measure() {
    // Trigger = bottom of the wp-header section (heading + subtitle area),
    // minus the header height so it hides just as the first card reaches the header.
    trigger = wpHeader.getBoundingClientRect().bottom + window.scrollY - header.offsetHeight;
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
      // Scrolling UP: reveal white header
      header.classList.remove('header--hidden');
      header.classList.add('header--scrolled');
    } else {
      // Scrolling DOWN past heading: hide header
      header.classList.add('header--hidden');
    }

    lastY = y;
  }, { passive: true });
})();
