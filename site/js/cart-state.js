/* ── Shared cart state — persists via sessionStorage across page navigations ── */
(function (global) {
  var KEY = 'yb_cart';

  function load() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || '{}'); }
    catch (e) { return {}; }
  }

  function save(items) {
    try { sessionStorage.setItem(KEY, JSON.stringify(items)); }
    catch (e) {}
  }

  var items = load();

  /* Fire 'cart:change' so subscribers (wallpapers grid, popup price) can
     reactively update discount display without waiting for a page reload. */
  function notify() {
    try { global.dispatchEvent(new CustomEvent('cart:change')); }
    catch (e) { /* older browsers — silent fallback */ }
  }

  global.CART = {
    items: items,

    add: function (item) {
      if (this.items[item.id]) {
        this.items[item.id].qty++;
      } else {
        this.items[item.id] = {
          qty: 1,
          item: {
            id:       item.id,
            title:    item.title,
            price:    item.price,
            category: item.category || 'dynamic wallpaper',
            video:    item.video
          }
        };
      }
      save(this.items);
      notify();
    },

    remove: function (id) {
      delete this.items[id];
      save(this.items);
      notify();
    },

    setQty: function (id, qty) {
      if (!this.items[id]) return;
      this.items[id].qty = Math.max(1, qty);
      save(this.items);
      notify();
    },

    clear: function () {
      var keys = Object.keys(this.items);
      for (var i = 0; i < keys.length; i++) delete this.items[keys[i]];
      save(this.items);
      notify();
    },

    has: function (id) { return !!this.items[id]; },

    priceOf: function (id) {
      if (!this.items[id]) return 0;
      return parseFloat(String(this.items[id].item.price).replace(/[^0-9.]/g, '')) || 0;
    },

    subtotal: function () {
      var self = this, sum = 0;
      Object.keys(this.items).forEach(function (id) {
        sum += self.priceOf(id) * self.items[id].qty;
      });
      return sum;
    },

    count: function () { return Object.keys(this.items).length; }
  };
})(window);
