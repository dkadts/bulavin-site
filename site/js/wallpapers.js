(function () {
  var data   = window.WALLPAPERS_DATA;
  var grid   = document.getElementById('wpGrid');
  var pills  = document.querySelectorAll('.wp-pill[data-filter]');
  if (!data || !grid) return;

  var activeFilter = 'all';

  // Encode a raw file path: each segment encoded, slashes and .. preserved
  function encodePath(raw) {
    return raw.split('/').map(function (seg) {
      return (seg === '..' || seg === '.') ? seg : encodeURIComponent(seg);
    }).join('/');
  }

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
    video.src = encodePath(item.video);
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

    // Video hover: play on enter, pause+reset on leave
    media.addEventListener('mouseenter', function () {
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

  // Filter logic
  function applyFilter(filter) {
    activeFilter = filter;
    grid.querySelectorAll('.wp-card').forEach(function (card) {
      var col  = card.getAttribute('data-collection');
      var show = (filter === 'all' || col === filter);
      card.classList.toggle('wp-card--hidden', !show);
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

  // Init: show all
  applyFilter('all');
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
