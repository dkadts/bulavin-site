/**
 * Server-side каталог — единственный источник правды о ценах.
 * Клиентским значениям не доверяем: цену считаем здесь, сумму сверяем
 * с фактической оплатой PayPal.
 *
 * ID соответствуют site/data/wallpapers.js и структуре папок в R2.
 */

const PRICES = {
  // Waves — 5 €
  wr01: 5, wr02: 5, wr03: 5, wr04: 5, wr05: 5, wr06: 5,
  // Spheres — 5 €
  sp01: 5, sp03: 5, sp04: 5, sp05: 5, sp07: 5, sp08: 5, sp09: 5,
  // Astro — 5 €
  at01: 5, at02: 5, at03: 5,
  // Solaris — 5 €
  sl01: 5, sl02: 5, sl03: 5, sl04: 5,
  // Urban — 5 €
  ur01: 5, ur02: 5, ur03: 5, ur04: 5, ur05: 5,
  // Alien Puddle — 5 €
  ap01: 5, ap02: 5, ap03: 5, ap04: 5,
  // Bubbles — 5 €
  bb01: 5, bb02: 5, bb03: 5, bb04: 5,
};

/** Отображаемое имя товара для email — синхронизировано с wallpapers.js title. */
const TITLES = {
  wr01: 'Tiger Waves I',      wr02: 'Tiger Waves II',
  wr03: 'Neon Pink Waves III', wr04: 'Neon Pink Waves IV',
  wr05: 'Golden Waves V',     wr06: 'Golden Waves VI',
  sp01: 'Aqua Sphere',   sp03: 'Blue Sphere',    sp04: 'Light Sphere I',
  sp05: 'Light Sphere II', sp07: 'Green Sphere', sp08: 'Pearl Sphere',
  sp09: 'Black Sphere',
  at01: 'Aurora Bar',    at02: 'Aurora Skadar',  at03: 'Crescent Moon',
  sl01: 'Lava I',        sl02: 'Lava II',        sl03: 'Solaris I',
  sl04: 'Solaris II',
  ur01: 'City 17',       ur02: 'Firework',       ur03: 'Neon Arena I',
  ur04: 'Neon Arena II', ur05: 'Neon Arena III',
  ap01: 'Alien Forest',  ap02: 'Alien Globe',    ap03: 'Alien Globe (green)',
  ap04: 'Alien Pearls',
  bb01: 'Air & Light',   bb02: 'Bubble I',       bb03: 'Bubble II',
  bb04: 'Gloss',
};

const MIN_ORDER_EUR = 15;
const DOWNLOAD_TTL_SECONDS = 48 * 3600; // 48 часов

/** @param {string} id */
function r2Path(id) {
  return `full/${id}.mp4`;
}

module.exports = { PRICES, TITLES, MIN_ORDER_EUR, DOWNLOAD_TTL_SECONDS, r2Path };
