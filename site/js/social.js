(function () {
  var SOCIAL = {
    instagram: 'https://www.instagram.com/bulovein/',
    youtube:   'https://www.youtube.com/@bulovein_art',
    patreon:   '#'
  };
  document.querySelectorAll('[data-social]').forEach(function (el) {
    var key = el.getAttribute('data-social');
    var url = SOCIAL[key];
    if (url && url !== '#') {
      el.href = url;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    }
  });
})();
