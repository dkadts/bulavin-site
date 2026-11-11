(function (global) {
  // v36: preview-видео отдаём с Cloudflare R2 public bucket bulavin-preview.
  // Full-версия НЕ раскрывается клиенту — путь к full/{id}.mp4 знает только
  // api/verify-payment.js (через api/catalog.js: r2Path(id)), выдаёт
  // presigned URL с TTL 48ч после верифицированной оплаты PayPal.
  var R2_PREVIEW = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/';
  function prv(id)  { return R2_PREVIEW + id + '-prv.mp4';   }
  function full(id) { return R2_PREVIEW + id + '-phone.mp4'; }

  var WAVES_LOC = '\n\nShot with telescope during the white nights on lake Ladoga, Russia, 2020.';

  var SVE_MIR_DESC = "March 15, 2025, the largest student protest in the history of Serbia. Yaroslav Bulavin, a Russian citizen living in Serbia, used a drone to make a historical video chronicle and a famous panoramic picture called \"Sve Mir\", which captures the minutes of silence on Slavia Square. Shortly after this shooting, Yaroslav was banned from entering Serbia for a year. Now he returned and continues to live and work in Belgrade.\n\nYaroslav shared all the materials, and you can download or print it for free. But If you want to support him and his future art, leave a donation for downloading these video wallpapers, or buy another video wallpaper from this website, or order a signed print of the \"Sve Mir\" from him. Thank you!";

  global.WALLPAPERS_DATA = {
    collections: [
      { id: 'waves',   label: 'waves',   disabled: false },
      { id: 'spheres', label: 'spheres', disabled: false },
      { id: 'astro',   label: 'astro',   disabled: false },
      { id: 'solaris', label: 'solaris', disabled: false },
      { id: 'urban',        label: 'urban',        disabled: false },
      { id: 'alien-puddle', label: 'alien puddle', disabled: false },
      { id: 'bubbles',      label: 'bubbles',      disabled: false },
      { id: 'sve-mir',      label: 'SVE MIR',      disabled: false },
    ],
    items: [
      // Waves — listed first
      {
        id: 'wr01', collection: 'waves',
        title: 'Tiger Waves I',   price: '8 €', badge: 'new',
        video:     prv('wr01'),
        videoFull: full('wr01'),
        desc: 'Early morning: the first horizontal light catching a still water surface. Gold, sharp, slow — the day beginning as a single perfect line across still water.' + WAVES_LOC
      },
      {
        id: 'wr02', collection: 'waves',
        title: 'Tiger Waves II',  price: '8 €', badge: 'new',
        video:     prv('wr02'),
        videoFull: full('wr02'),
        desc: 'The surface breaks slightly — a breath of wind, a ripple. The light fragments and reassembles continuously, never the same twice and never anything less than beautiful.' + WAVES_LOC
      },
      {
        id: 'wr03', collection: 'waves',
        title: 'Neon Pink Waves III', price: '8 €', badge: 'special offer',
        video:     prv('wr03'),
        videoFull: full('wr03'),
        desc: 'Pink-tinted reflections at the beginning of sunrise, when the water becomes a canvas for colour the sky refuses to hold on its own. The surface and the light trade identities.' + WAVES_LOC
      },
      {
        id: 'wr04', collection: 'waves',
        title: 'Neon Pink Waves IV',  price: '8 €', badge: 'special offer',
        video:     prv('wr04'),
        videoFull: full('wr04'),
        desc: 'The first waves appearing. The reflections are harsher, more insistent. Heat made visible on the surface of water — neon warmth suspended in perpetual loop.' + WAVES_LOC
      },
      {
        id: 'wr05', collection: 'waves',
        title: 'Golden Waves V',   price: '8 €', badge: 'bestseller',
        video:     prv('wr05'),
        videoFull: full('wr05'),
        desc: 'The light spreads across the frame — a field of golden sparks across dark water, each one independent, together forming something continuous and impossible to look away from.' + WAVES_LOC
      },
      {
        id: 'wr06', collection: 'waves',
        title: 'Golden Waves VI',  price: '8 €', badge: 'bestseller',
        video:     prv('wr06'),
        videoFull: full('wr06'),
        desc: 'Lots of small golden highlights form a large wave that slowly crosses the frame, creating a hypnotic effect.' + WAVES_LOC
      },
      // Spheres
      {
        id: 'sp01', collection: 'spheres',
        title: 'Aqua Sphere',       price: '8 €', badge: 'new',
        video:     prv('sp01'),
        videoFull: full('sp01'),
        desc: 'A glass sphere lies among colorful algae, reminiscent of the nostalgic landscapes of the frutiger family of styles from the 2000s, only in the real world.'
      },
      {
        id: 'sp07', collection: 'spheres',
        title: 'Green Sphere',      price: '8 €', badge: 'bestseller',
        video:     prv('sp07'),
        videoFull: full('sp07'),
        desc: 'The sphere refracts the sun\'s glare between a bright red stone and dense green algae, similar to moss.'
      },
      {
        id: 'sp03', collection: 'spheres',
        title: 'Blue Sphere',       price: '8 €', badge: 'bestseller',
        video:     prv('sp03'),
        videoFull: full('sp03'),
        desc: 'The glass sphere becomes a witness to the refraction of light rays on the surface of the water, which creates a bizarre contrast between the moving, breathing water and light - and the cold calm of perfect glass form.'
      },
      {
        id: 'sp04', collection: 'spheres',
        title: 'Light Sphere I',    price: '8 €', badge: 'special offer',
        video:     prv('sp04'),
        videoFull: full('sp04'),
        desc: 'The glass sphere is located on the border of the iridescent sea waves above and the dancing of the sun\'s glare cast by them below, as if containing the quintessence of both.'
      },
      {
        id: 'sp05', collection: 'spheres',
        title: 'Light Sphere II',   price: '8 €', badge: 'new',
        video:     prv('sp05'),
        videoFull: full('sp05'),
        desc: 'The glass sphere is located on the border of the iridescent sea waves above and the dancing of the sun\'s glare cast by them below, as if containing the quintessence of both.'
      },
      {
        id: 'sp08', collection: 'spheres',
        title: 'Pearl Sphere',      price: '8 €', badge: 'special offer',
        video:     prv('sp08'),
        videoFull: full('sp08'),
        desc: 'Like an invisible pearl, this sphere appears among the yellow sunlight dancing on the rocks.'
      },
      {
        id: 'sp09', collection: 'spheres',
        title: 'Black Sphere',      price: '8 €', badge: 'new',
        video:     prv('sp09'),
        videoFull: full('sp09'),
        desc: 'A black obsidian pearl surrounded by iridescent sunlight highlights the perfection of its perfect shape in a changing world.'
      },
      // ── Astro ──
      {
        id: 'at01', collection: 'astro',
        title: 'Aurora Bar',        price: '6 €', badge: 'new',
        video:     prv('at01'),
        videoFull: full('at01'),
        desc: 'A unique and one-of-a-kind shot of the Northern Lights over the city of Bar, Montenegro, 01/20/2025'
      },
      {
        id: 'at02', collection: 'astro',
        title: 'Aurora Skadar',     price: '6 €', badge: 'bestseller',
        video:     prv('at02'),
        videoFull: full('at02'),
        desc: 'A unique and one-of-a-kind shot of the Northern Lights over Lake Skadar, Montenegro, 01/20/2025'
      },
      {
        id: 'at03', collection: 'astro',
        title: 'Crescent Moon',    price: '6 €', badge: 'new',
        video:     prv('at03'),
        videoFull: full('at03'),
        desc: 'A crescent moon suspended in a gradient between deep teal blue and a burning red-orange horizon over a flat dark sea. The sky layers itself into strata: blue, lavender, grey cloud, fire. The moon is barely lit — a ghost of itself against the last warmth of the day.'
      },
      // ── Solaris ──
      {
        id: 'sl01', collection: 'solaris',
        title: 'Lava I',           price: '8 €', badge: 'new',
        video:     prv('sl01'),
        videoFull: full('sl01'),
        desc: 'The bubbling mountain river, filmed with a red filter, looks like boiling lava or the surface of a star.'
      },
      {
        id: 'sl02', collection: 'solaris',
        title: 'Lava II',          price: '8 €', badge: 'special offer',
        video:     prv('sl02'),
        videoFull: full('sl02'),
        desc: 'The bubbling mountain river, filmed with a red filter, looks like boiling lava or the surface of a star.'
      },
      {
        id: 'sl03', collection: 'solaris',
        title: 'Solaris I',        price: '8 €', badge: 'new',
        video:     prv('sl03'),
        videoFull: full('sl03'),
        desc: 'The bubbling mountain river, filmed with a blue filter, resembles the Solaris Ocean from Lem\'s novel.'
      },
      {
        id: 'sl04', collection: 'solaris',
        title: 'Solaris II',       price: '8 €', badge: 'bestseller',
        video:     prv('sl04'),
        videoFull: full('sl04'),
        desc: 'The bubbling mountain river, filmed with a blue filter, resembles the Solaris Ocean from Lem\'s novel.'
      },
      // ── Urban ──
      {
        id: 'ur01', collection: 'urban',
        title: 'City 17',          price: '6 €', badge: 'new',
        video:     prv('ur01'),
        videoFull: full('ur01'),
        desc: 'The dystopian urban landscape with low clouds, fluttering pigeons and the gloomy Beogradjanka skyscraper in Belgrade, Serbia, is reminiscent of City 17 from the Half-Life universe.'
      },
      {
        id: 'ur02', collection: 'urban',
        title: 'Firework',         price: '6 €', badge: 'special offer',
        video:     prv('ur02'),
        videoFull: full('ur02'),
        desc: 'A viral shots with firework show filmed from above the cloud layer — hidden for audience, open for drone. New Year\'s Eye in Belgrade, 2025'
      },
      {
        id: 'ur03', collection: 'urban',
        title: 'Neon Arena I',     price: '6 €', badge: 'bestseller',
        video:     prv('ur03'),
        videoFull: full('ur03'),
        desc: 'The Belgrade Waterfront Tower from the air at night — elliptical rings of warm neon trace its form against a blue-to-crimson atmospheric glow.'
      },
      {
        id: 'ur04', collection: 'urban',
        title: 'Neon Arena II',    price: '6 €', badge: 'new',
        video:     prv('ur04'),
        videoFull: full('ur04'),
        desc: 'The Belgrade Waterfront Tower\'s facade head-on: a perfect grid of red neon lines receding in perspective against deep crimson atmospheric glow, light points scattered in the dark.'
      },
      {
        id: 'ur05', collection: 'urban',
        title: 'Neon Arena III',   price: '6 €', badge: 'special offer',
        video:     prv('ur05'),
        videoFull: full('ur05'),
        desc: 'The Belgrade Waterfront Tower from below and to the side — its neon ring visible against deep red-pink light, small sparkling points scattered across the frame. Different angle, same authority.'
      },
      // ── Alien Puddle ──
      {
        id: 'ap01', collection: 'alien-puddle',
        title: 'Alien Forest',        price: '6 €', badge: 'new',
        video:     prv('ap01'),
        videoFull: full('ap01'),
        desc: 'Thin organic spires rise from a mineral floor, each one capped with a silver bubble dome, each one complete in itself. The puddle configured itself into a forest without consultation. The macro world has its own urbanism, its own patience.'
      },
      {
        id: 'ap02', collection: 'alien-puddle',
        title: 'Alien Globe',         price: '6 €', badge: 'special offer',
        video:     prv('ap02'),
        videoFull: full('ap02'),
        desc: 'A sphere of an oxygen bubble appears in the alien landscape — smooth, reflective, different in kind from everything that grew around it. The one object that looks like it arrived rather than formed. The puddle kept it anyway.'
      },
      {
        id: 'ap03', collection: 'alien-puddle',
        title: 'Alien Globe (green)', price: '6 €', badge: 'new',
        video:     prv('ap03'),
        videoFull: full('ap03'),
        desc: 'The same perfect sphere, now saturated in deep green — chlorophyll logic absorbed into geometry, organic and mineral agreeing on a form neither could produce alone. The puddle\'s most deliberate composition.'
      },
      {
        id: 'ap04', collection: 'alien-puddle',
        title: 'Alien Pearls',        price: '6 €', badge: 'bestseller',
        video:     prv('ap04'),
        videoFull: full('ap04'),
        desc: 'Transparent bubbles cluster on every surface, each one a lens holding a distorted reflection of the world above.'
      },
      // ── Bubbles ──
      {
        id: 'bb01', collection: 'bubbles',
        title: 'Air & Light',      price: '8 €', badge: 'new',
        video:     prv('bb01'),
        videoFull: full('bb01'),
        desc: 'Light moving through air bubbles going up to surface — each bubble a prism, each prism a brief second sun. The shot from "Incipience" movie.'
      },
      {
        id: 'bb02', collection: 'bubbles',
        title: 'Bubble I',         price: '8 €', badge: 'special offer',
        video:     prv('bb02'),
        videoFull: full('bb02'),
        desc: 'The camera follows a bubble of air rising from the bottom of a freshwater lake, refracting, transforming, and reflecting the world around it. The shot from "Incipience" movie.'
      },
      {
        id: 'bb03', collection: 'bubbles',
        title: 'Bubble II',        price: '8 €', badge: 'bestseller',
        video:     prv('bb03'),
        videoFull: full('bb03'),
        desc: 'The camera follows a bubble of air rising from the bottom of a freshwater lake, refracting, transforming, and reflecting the world around it.'
      },
      {
        id: 'bb04', collection: 'bubbles',
        title: 'Gloss',            price: '8 €', badge: 'new',
        video:     prv('bb04'),
        videoFull: full('bb04'),
        desc: 'Oil bubbles in the water create mesmerizing lighting effects. The shot from "Incipience" movie.'
      },

      { id: 'sv01', collection: 'sve-mir', title: 'Svemir I', price: '0 €', freeDownload: true,
        video: prv('sv01'), videoFull: full('sv01'), desc: SVE_MIR_DESC },
      { id: 'sv02', collection: 'sve-mir', title: 'Svemir II', price: '0 €', freeDownload: true,
        video: prv('sv02'), videoFull: full('sv02'), desc: SVE_MIR_DESC },
      { id: 'sv03', collection: 'sve-mir', title: 'Stars I', price: '0 €', freeDownload: true,
        video: prv('sv03'), videoFull: full('sv03'), desc: SVE_MIR_DESC },
      { id: 'sv04', collection: 'sve-mir', title: 'Stars II', price: '0 €', freeDownload: true,
        video: prv('sv04'), videoFull: full('sv04'), desc: SVE_MIR_DESC },
      { id: 'sv05', collection: 'sve-mir', title: 'Silence', price: '0 €', freeDownload: true,
        video: prv('sv05'), videoFull: full('sv05'), desc: SVE_MIR_DESC },
      { id: 'sv06', collection: 'sve-mir', title: 'Svemir III', price: '0 €', freeDownload: true,
        video: prv('sv06'), videoFull: full('sv06'), desc: SVE_MIR_DESC },
    ]
  };
})(window);
