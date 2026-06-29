(function (global) {
  var BASE = '../visual/video wallpapers/video wallpapers-20260626T090514Z-3-001/video wallpapers/';

  global.WALLPAPERS_DATA = {
    collections: [
      { id: 'all',     label: 'all',     disabled: false },
      { id: 'waves',   label: 'waves',   disabled: false },
      { id: 'spheres', label: 'spheres', disabled: false },
      { id: 'bubbles', label: 'bubbles', disabled: true  },
    ],
    items: [
      // Waves — listed first
      {
        id: 'wr01', collection: 'waves',
        title: 'Tiger Waves I',   price: '15 €', badge: 'new',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики1 prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики1.mp4',
        desc: 'Early morning: the first horizontal light catching a still water surface. Gold, sharp, slow — the day beginning as a single perfect line across still water.'
      },
      {
        id: 'wr02', collection: 'waves',
        title: 'Tiger Waves II',  price: '15 €', badge: 'new',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики2 prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики2.mp4',
        desc: 'The surface breaks slightly — a breath of wind, a ripple. The light fragments and reassembles continuously, never the same twice and never anything less than beautiful.'
      },
      {
        id: 'wr03', collection: 'waves',
        title: 'Neon Pink Waves III', price: '15 €', badge: 'special offer',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики3prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики3.mp4',
        desc: 'Pink-tinted reflections at the edge of golden hour, when the water becomes a canvas for colour the sky refuses to hold on its own. The surface and the light trade identities.'
      },
      {
        id: 'wr04', collection: 'waves',
        title: 'Neon Pink Waves IV',  price: '15 €', badge: 'special offer',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики4 prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики4.mp4',
        desc: 'Deeper colour; the sun is higher. The reflections are harsher, more insistent. Heat made visible on the surface of still water — neon warmth suspended in perpetual loop.'
      },
      {
        id: 'wr05', collection: 'waves',
        title: 'Golden Waves V',   price: '15 €', badge: 'bestseller',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики5 prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики5.mp4',
        desc: 'Wide. The light spreads across the frame — a field of golden sparks across dark water, each one independent, together forming something continuous and impossible to look away from.'
      },
      {
        id: 'wr06', collection: 'waves',
        title: 'Golden Waves VI',  price: '15 €', badge: 'bestseller',
        video:     BASE + 'sunrise reflections/preview/ЛУП блики6 prv.mp4',
        videoFull: BASE + 'sunrise reflections/ЛУП блики6.mp4',
        desc: 'Last light or first light — the ambiguity is intentional. The reflections have become long and warm. The water is entirely surface, entirely mirror, entirely gold.'
      },
      // Spheres
      {
        id: 'sp01', collection: 'spheres',
        title: 'Purple Sphere I',   price: '15 €', badge: 'new',
        video:     BASE + 'spheres/preview/ЛУП сфера1 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера1.mp4',
        desc: 'The opener: slow rotation in deep black, violet light catching one edge at a time. A surface that holds everything and shows nothing — presence through the minimal logic of a perfect form.'
      },
      {
        id: 'sp02', collection: 'spheres',
        title: 'Blue Sphere II',    price: '15 €', badge: 'special offer',
        video:     BASE + 'spheres/preview/ЛУП сфера2 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера2.mp4',
        desc: 'Closer in, cooler tones. The sphere breathes slightly in deep blue, as if something inside it is alive and unhurried. The light arrives from a direction that keeps changing.'
      },
      {
        id: 'sp03', collection: 'spheres',
        title: 'Gold Sphere III',   price: '15 €', badge: 'bestseller',
        video:     BASE + 'spheres/preview/ЛУП сфера3 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера3.mp4',
        desc: 'Environmental — the sphere in a context, surrounded by golden light scatter or luminous fog. The object as inhabitant of its own atmosphere, entirely at ease inside its own halo.'
      },
      {
        id: 'sp04', collection: 'spheres',
        title: 'Crimson Sphere IV', price: '15 €', badge: 'special offer',
        video:     BASE + 'spheres/preview/ЛУП сфера4 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера4.mp4',
        desc: 'Minimal: pure geometry, pure fire. The sphere as concept, as zero, as the simplest possible form turned to burning crimson at its edges. Nothing here is decorative.'
      },
      {
        id: 'sp05', collection: 'spheres',
        title: 'Emerald Sphere V',  price: '15 €', badge: 'new',
        video:     BASE + 'spheres/preview/ЛУП сфера 5 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера 5-1.mp4',
        desc: 'Slower, more colour — the feeling of something completing a cycle. End of loop, beginning again in deepest green. The sphere that feels most like something growing.'
      },
      {
        id: 'sp06', collection: 'spheres',
        title: 'Rose Sphere VI',    price: '15 €', badge: 'special offer',
        video:     BASE + 'spheres/preview/ЛУП сфера6 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера6.mp4',
        desc: 'Soft and persistent — a rose-tinted surface that absorbs light differently at every angle. Gentle but impossible to ignore. The most quietly confident object in the collection.'
      },
      {
        id: 'sp07', collection: 'spheres',
        title: 'Amber Sphere VII',  price: '15 €', badge: 'bestseller',
        video:     BASE + 'spheres/preview/ЛУП сфера7 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера7.mp4',
        desc: 'Warm amber depths, liquid gold light. A sphere that seems to contain a small sun, rotating just out of reach. The warmest object in the series — the one that makes you feel less alone.'
      },
      {
        id: 'sp08', collection: 'spheres',
        title: 'Pearl Sphere VIII', price: '15 €', badge: 'special offer',
        video:     BASE + 'spheres/preview/ЛУП сфера8 prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера8.mp4',
        desc: 'Iridescent white shifting through pale blues and silvers — a surface built for peripheral vision, always more beautiful than expected when looked at directly.'
      },
      {
        id: 'sp09', collection: 'spheres',
        title: 'Black Sphere IX',   price: '15 €', badge: 'new',
        video:     BASE + 'spheres/preview/ЛУП сфера 8 черная prv.mp4',
        videoFull: BASE + 'spheres/ЛУП сфера 8 черная.mp4',
        desc: 'Obsidian geometry in absolute darkness. The black sphere holds no light and gives none back — presence through absence. The rarest object: one that exists by refusing to reflect.'
      },
    ]
  };
})(window);
