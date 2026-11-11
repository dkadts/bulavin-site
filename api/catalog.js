/**
 * Server-side каталог — единственный источник правды о ценах.
 * Клиентским значениям не доверяем: цену считаем здесь, сумму сверяем
 * с фактической оплатой PayPal.
 *
 * ID соответствуют site/data/wallpapers.js и структуре папок в R2.
 */

const PRICES = {
  // Waves — 8 €
  wr01: 8, wr02: 8, wr03: 8, wr04: 8, wr05: 8, wr06: 8,
  // Spheres — 8 €
  sp01: 8, sp03: 8, sp04: 8, sp05: 8, sp07: 8, sp08: 8, sp09: 8,
  // Astro — 6 €
  at01: 6, at02: 6, at03: 6,
  // Solaris — 8 €
  sl01: 8, sl02: 8, sl03: 8, sl04: 8,
  // Urban — 6 €
  ur01: 6, ur02: 6, ur03: 6, ur04: 6, ur05: 6,
  // Alien Puddle — 6 €
  ap01: 6, ap02: 6, ap03: 6, ap04: 6,
  // Bubbles — 8 €
  bb01: 8, bb02: 8, bb03: 8, bb04: 8,
};

const FREE_WALLPAPERS = Object.freeze({
  sv01: 'Svemir I',
  sv02: 'Svemir II',
  sv03: 'Stars I',
  sv04: 'Stars II',
  sv05: 'Silence',
  sv06: 'Svemir III',
});
const DONATION_AMOUNTS = [5, 10, 15, 20];

function isFreeWallpaper(id) {
  return typeof id === "string" && Object.hasOwn(FREE_WALLPAPERS, id);
}

function checkoutPricing(itemIds, donations = {}, donationAmount) {
  if (!Array.isArray(itemIds) || !itemIds.length || new Set(itemIds).size !== itemIds.length) return null;
  if (donationAmount !== undefined) {
    if (itemIds.length !== 1 || !isFreeWallpaper(itemIds[0]) || Object.keys(donations || {}).length) return null;
    donations = { [itemIds[0]]: donationAmount };
  }
  if (!donations || typeof donations !== "object" || Array.isArray(donations)) return null;
  const freeIds = itemIds.filter(isFreeWallpaper).sort();
  const paidIds = itemIds.filter(id => !isFreeWallpaper(id));
  if (paidIds.some(id => typeof id !== "string" || !Object.hasOwn(PRICES, id))) return null;
  if (Object.keys(donations).length !== freeIds.length ||
      freeIds.some(id => !Object.hasOwn(donations, id) || !DONATION_AMOUNTS.includes(donations[id]))) return null;
  const donationTotal = freeIds.reduce((total, id) => total + donations[id], 0);
  const total = computeTotal(paidIds) + donationTotal;
  return { total, donation: freeIds.length > 0,
    customId: "wallpaper-donation:" + freeIds.map(id => id + "=" + donations[id]).join(",") };
}

/** Отображаемое имя товара для email — синхронизировано с wallpapers.js title. */
const TITLES = {
  ...FREE_WALLPAPERS,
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

/**
 * Discount pricing (fixed −2 € for each extra):
 *   - Each item has a per-collection base (6 € or 8 €, see PRICES above)
 *   - Most expensive item at full base
 *   - Every other item at BASE − 2 €  → 8→6, 6→4
 * Example: [Waves 8, Waves 8, Urban 6]
 *   sorted desc → 8, 8, 6
 *   total = 8 + (8−2) + (6−2) = 8 + 6 + 4 = 18 €
 * Client-side cart.html mirrors this formula exactly; server is source of truth.
 */
const EXTRA_DISCOUNT = 2;

function computeTotal(itemIds) {
  if (!itemIds || !itemIds.length) return 0;
  const prices = itemIds
    .map(id => PRICES[id])
    .filter(p => typeof p === 'number')
    .sort((a, b) => b - a);
  if (!prices.length) return 0;
  let total = prices[0];
  for (let i = 1; i < prices.length; i++) {
    total += Math.max(0, prices[i] - EXTRA_DISCOUNT);
  }
  return total;
}

const MIN_ORDER_EUR = 6;   // Cheapest single item (Astro / Urban / Alien Puddle)
const DOWNLOAD_TTL_SECONDS = 48 * 3600; // 48 часов

/** @param {string} id */
function r2Path(id) {
  return `full/${id}.mp4`;
}

module.exports = { PRICES, TITLES, MIN_ORDER_EUR, DOWNLOAD_TTL_SECONDS, r2Path, EXTRA_DISCOUNT, computeTotal, isFreeWallpaper, checkoutPricing };
