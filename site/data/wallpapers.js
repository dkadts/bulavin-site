(function (global) {
  var BASE              = '../visual/video wallpapers/video wallpapers-20260626T090514Z-3-001/video wallpapers/';
  var BASE_ASTRO        = '../visual/video wallpapers/astro-20260701T113602Z-3-001/astro/';
  var BASE_SOLARIS      = '../visual/video wallpapers/solaris-20260701T113530Z-3-001/solaris/';
  var BASE_URBAN        = '../visual/video wallpapers/urban-20260701T113544Z-3-001/urban/';
  var BASE_ALIEN_PUDDLE = '../visual/video wallpapers/alien puddle-20260703T152010Z-3-001/alien puddle/';
  var BASE_BUBBLES      = '../visual/video wallpapers/bubbles-20260703T151953Z-3-001/bubbles/';

  global.WALLPAPERS_DATA = {
    collections: [
      { id: 'waves',   label: 'waves',   disabled: false },
      { id: 'spheres', label: 'spheres', disabled: false },
      { id: 'astro',   label: 'astro',   disabled: false },
      { id: 'solaris', label: 'solaris', disabled: false },
      { id: 'urban',        label: 'urban',        disabled: false },
      { id: 'alien-puddle', label: 'alien puddle', disabled: false },
      { id: 'bubbles',      label: 'bubbles',      disabled: false },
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
      // ── Astro ──
      {
        id: 'at01', collection: 'astro',
        title: 'Coastal Aurora I', price: '5 €', badge: 'new',
        video:     BASE_ASTRO + 'Aurora I prv.mp4',
        videoFull: BASE_ASTRO + 'Aurora I.mp4',
        desc: 'A coastal bay at night — teal sky dense with stars, a narrow band of magenta-crimson aurora burning low behind the mountains. City lights and a single lighthouse reflect in still water. The aurora is restrained here, a suggestion rather than a claim.'
      },
      {
        id: 'at02', collection: 'astro',
        title: 'Crimson Aurora II', price: '5 €', badge: 'bestseller',
        video:     BASE_ASTRO + 'Aurora II prv.mp4',
        videoFull: BASE_ASTRO + 'Aurora II.mp4',
        desc: 'The full-sky crimson event. No city, no landmarks — the entire frame is blood-red aurora from horizon to zenith, stars burning through the glow, mountain silhouettes reduced to a thin dark line at the base. The sky chose red and didn\'t explain why.'
      },
      {
        id: 'at03', collection: 'astro',
        title: 'Crescent Moon',    price: '5 €', badge: 'new',
        video:     BASE_ASTRO + 'Moon prv.mp4',
        videoFull: BASE_ASTRO + 'Moon.mp4',
        desc: 'A crescent moon suspended in a gradient between deep teal blue and a burning red-orange horizon over a flat dark sea. The sky layers itself into strata: blue, lavender, grey cloud, fire. The moon is barely lit — a ghost of itself against the last warmth of the day.'
      },
      // ── Solaris ──
      {
        id: 'sl01', collection: 'solaris',
        title: 'Lava I',           price: '5 €', badge: 'new',
        video:     BASE_SOLARIS + 'lava I prv.mp4',
        videoFull: BASE_SOLARIS + 'lava I.mp4',
        desc: 'Macro of active lava flow — dark crimson crust over glowing orange channels, the surface an intricate map of pressure and heat. The planet\'s interior made briefly visible. The crust holds as long as it can, which is not very long.'
      },
      {
        id: 'sl02', collection: 'solaris',
        title: 'Lava II',          price: '5 €', badge: 'special offer',
        video:     BASE_SOLARIS + 'lava II prv.mp4',
        videoFull: BASE_SOLARIS + 'lava II.mp4',
        desc: 'The same lava, but a vortex has formed — the surface folding over itself in a slow dark spiral, orange light catching the raised ridges. Where the first is about texture, this is about direction. Movement that cannot be stopped, only observed.'
      },
      {
        id: 'sl03', collection: 'solaris',
        title: 'Solaris I',        price: '5 €', badge: 'new',
        video:     BASE_SOLARIS + 'solaris I prv.mp4',
        videoFull: BASE_SOLARIS + 'solaris I.mp4',
        desc: 'An aerial view of dark navy water at night — pale blue-silver light catches every ripple and eddy, creating a living map of a surface that never repeats the same pattern twice. The ocean has its own logic. Looping doesn\'t change it.'
      },
      {
        id: 'sl04', collection: 'solaris',
        title: 'Solaris II',       price: '5 €', badge: 'bestseller',
        video:     BASE_SOLARIS + 'solaris II prv.mp4',
        videoFull: BASE_SOLARIS + 'solaris II.mp4',
        desc: 'The same dark ocean, but a larger spiral appears at center — water folding around a point that keeps moving. Same darkness and blue-silver light, different geometry. Tarkovsky named his ocean. This one is politely declining.'
      },
      // ── Urban ──
      {
        id: 'ur01', collection: 'urban',
        title: 'City 17',          price: '5 €', badge: 'new',
        video:     BASE_URBAN + 'City17 prv.mp4',
        videoFull: BASE_URBAN + 'City17.mp4',
        desc: 'A brutalist tower rises through dense yellow-brown smog, the full moon hovering directly above it. Rooftops layer into haze below. Somewhere between a city and a memory of one — the kind of scene a photograph catches because no one thought to describe it first.'
      },
      {
        id: 'ur02', collection: 'urban',
        title: 'Firework',         price: '5 €', badge: 'special offer',
        video:     BASE_URBAN + 'Firework prv.mp4',
        videoFull: BASE_URBAN + 'Firework.mp4',
        desc: 'A drone light show filmed from above the cloud layer — hundreds of green and pink-white points trace a precise arc against absolute black, the fog below lit from the city it covers. The show is happening for an audience out of frame. From this altitude it looks like a constellation deciding what it is.'
      },
      {
        id: 'ur03', collection: 'urban',
        title: 'Neon Arena I',     price: '5 €', badge: 'bestseller',
        video:     BASE_URBAN + 'Neon I prv.mp4',
        videoFull: BASE_URBAN + 'Neon I.mp4',
        desc: 'The Belgrade arena from the air at night — elliptical rings of warm neon trace its form against a blue-to-crimson atmospheric glow, stars visible in the upper left. A building that looks most like itself when the city around it is asleep.'
      },
      {
        id: 'ur04', collection: 'urban',
        title: 'Neon Arena II',    price: '5 €', badge: 'new',
        video:     BASE_URBAN + 'Neon II prv.mp4',
        videoFull: BASE_URBAN + 'Neon II.mp4',
        desc: 'The arena\'s facade head-on: a perfect grid of red neon lines receding in perspective against deep crimson atmospheric glow, light points scattered in the dark. The structure as a pattern, as a logic, as something that earns its presence without asking permission.'
      },
      {
        id: 'ur05', collection: 'urban',
        title: 'Neon Arena III',   price: '5 €', badge: 'special offer',
        video:     BASE_URBAN + 'Neon III prv.mp4',
        videoFull: BASE_URBAN + 'Neon III.mp4',
        desc: 'The arena from below and to the side — its neon ring visible against deep red-pink light, small sparkling points scattered across the frame. Different angle, same authority. The building doesn\'t need multiple perspectives to make its case, but makes them anyway.'
      },
      // ── Alien Puddle ──
      {
        id: 'ap01', collection: 'alien-puddle',
        title: 'Alien Forest',     price: '5 €', badge: 'new',
        video:     BASE_ALIEN_PUDDLE + 'Forest prv.mp4',
        videoFull: BASE_ALIEN_PUDDLE + 'Forest.mp4',
        desc: 'Thin organic spires rise from a mineral floor, each one capped with a silver bubble dome, each one complete in itself. The puddle configured itself into a forest without consultation. The macro world has its own urbanism, its own patience.'
      },
      {
        id: 'ap02', collection: 'alien-puddle',
        title: 'Alien Globe',      price: '5 €', badge: 'special offer',
        video:     BASE_ALIEN_PUDDLE + 'Globe prv.mp4',
        videoFull: BASE_ALIEN_PUDDLE + 'Globe.mp4',
        desc: 'A sphere appears in the alien landscape — smooth, reflective, different in kind from everything that grew around it. The one object that looks like it arrived rather than formed. The puddle kept it anyway.'
      },
      {
        id: 'ap03', collection: 'alien-puddle',
        title: 'Green Globe',      price: '5 €', badge: 'new',
        video:     BASE_ALIEN_PUDDLE + 'Green Globe prv.mp4',
        videoFull: BASE_ALIEN_PUDDLE + 'Green Globe.mp4',
        desc: 'The same perfect sphere, now saturated in deep green — chlorophyll logic absorbed into geometry, organic and mineral agreeing on a form neither could produce alone. The puddle\'s most deliberate composition.'
      },
      {
        id: 'ap04', collection: 'alien-puddle',
        title: 'Alien Pearls',     price: '5 €', badge: 'bestseller',
        video:     BASE_ALIEN_PUDDLE + 'Pearls prv.mp4',
        videoFull: BASE_ALIEN_PUDDLE + 'Pearls.mp4',
        desc: 'Transparent spheres cluster on every surface, each one a lens holding a distorted reflection of the world above. The puddle didn\'t plan this — precision arrived without intention, which is the only kind that counts.'
      },
      // ── Bubbles ──
      {
        id: 'bb01', collection: 'bubbles',
        title: 'Air & Light',      price: '5 €', badge: 'new',
        video:     BASE_BUBBLES + 'Air & Light prv.mp4',
        videoFull: BASE_BUBBLES + 'Air & Light.mp4',
        desc: 'Light moving through suspended air — each bubble a prism, each prism a brief second sun. The frame is full of small illuminated moments that exist exactly as long as the surface tension allows.'
      },
      {
        id: 'bb02', collection: 'bubbles',
        title: 'Bubble I',         price: '5 €', badge: 'special offer',
        video:     BASE_BUBBLES + 'Bubble I prv.mp4',
        videoFull: BASE_BUBBLES + 'Bubble I.mp4',
        desc: 'Close in on a single large bubble: its curved surface bends the room into a miniature — the light, the camera, the world behind it, all compressed into a sphere the size of a thought. A perfect container for everything it excludes.'
      },
      {
        id: 'bb03', collection: 'bubbles',
        title: 'Bubble II',        price: '5 €', badge: 'bestseller',
        video:     BASE_BUBBLES + 'Bubble II prv.mp4',
        videoFull: BASE_BUBBLES + 'Bubble II.mp4',
        desc: 'The same surface from a different angle — the reflection realigns, the geometry shifts. The bubble hasn\'t changed; the perspective did. This is the second version of the same answer to the same question.'
      },
      {
        id: 'bb04', collection: 'bubbles',
        title: 'Gloss',            price: '5 €', badge: 'new',
        video:     BASE_BUBBLES + 'Gloss prv.mp4',
        videoFull: BASE_BUBBLES + 'Gloss.mp4',
        desc: 'A surface so reflective it stops being a surface. Pure sheen, pure light, the kind of material that photographs better than it exists in three dimensions. The object has fully dissolved into its own finish.'
      },
    ]
  };
})(window);
