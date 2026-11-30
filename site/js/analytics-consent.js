(function () {
  'use strict';

  var measurementId = 'G-KYRQJ003Y3';
  var storageKey = 'yb_analytics_consent';
  var disableKey = 'ga-disable-' + measurementId;
  var allowed = false;
  var tagStarted = false;
  var preference;

  try {
    preference = localStorage.getItem(storageKey);
  } catch (error) {
    // The choice still applies to this page when browser storage is unavailable.
  }

  function startAnalytics() {
    if (tagStarted) {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    tagStarted = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(tag);
  }

  function applyPreference(next) {
    allowed = next === 'granted';
    if (allowed) {
      window[disableKey] = false;
      startAnalytics();
    } else {
      if (tagStarted) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      window[disableKey] = true;
    }
  }

  window.YBAnalytics = {
    trackFreeWallpaperDownload: function (id, proceed) {
      if (typeof proceed !== 'function') proceed = function () {};
      if (!allowed) {
        proceed();
        return;
      }
      var finished = false;
      function finish() {
        if (finished) return;
        finished = true;
        window.clearTimeout(fallback);
        proceed();
      }
      var fallback = window.setTimeout(finish, 400);
      window.gtag('event', 'free_wallpaper_download', {
        wallpaper_id: id,
        event_callback: finish,
        event_timeout: 400,
      });
    },
  };
  applyPreference(preference);

  var banner = document.createElement('section');
  banner.className = 'analytics-consent';
  banner.hidden = true;
  banner.setAttribute('aria-label', 'Analytics cookies');
  banner.innerHTML = '<p>Allow analytics cookies so we can understand how visitors use the site? ' +
    '<a href="/privacy-policy.html">Privacy policy</a></p>' +
    '<div class="analytics-consent__actions">' +
    '<button type="button" data-choice="denied">Decline analytics</button>' +
    '<button type="button" data-choice="granted">Allow analytics</button></div>';
  document.body.appendChild(banner);

  var settings = document.querySelector('[data-analytics-settings]');
  if (settings) {
    settings.hidden = false;
    settings.addEventListener('click', function () {
      banner.hidden = false;
      banner.querySelector('button').focus();
    });
  }

  banner.addEventListener('click', function (event) {
    var next = event.target.getAttribute('data-choice');
    if (!next) return;
    try {
      localStorage.setItem(storageKey, next);
    } catch (error) {
      // Keep the in-page choice when browser storage is unavailable.
    }
    applyPreference(next);
    banner.hidden = true;
    if (settings) settings.focus();
  });

  banner.hidden = preference === 'granted' || preference === 'denied';
}());
