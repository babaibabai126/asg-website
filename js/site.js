/* =====================================================================
   A S Geosolutions — shared site helpers
   Renders the public header, footer and mobile menu; manages the quote
   request cart in localStorage; and exposes data helpers that read from
   Supabase with a static fallback when Supabase is not configured.
   ===================================================================== */
(function () {
  var CFG = window.ASG_CONFIG;
  var CO = CFG.company;

  /* ---------- small utils ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(d, stroke, w) {
    stroke = stroke || "#0077B6"; w = w || 22;
    return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w +
      '" fill="none" stroke="' + stroke +
      '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      d + '"></path></svg>';
  }
  function el(id) { return document.getElementById(id); }
  function toast(msg, ms) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, ms || 2200);
  }
  // Build a public URL for a stored product image (path or full URL).
  function imgUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    if (window.sbReady && window.sbReady()) {
      return CFG.supabaseUrl + "/storage/v1/object/public/" + CFG.storageBucket + "/" + path;
    }
    return path;
  }

  /* ---------- quote cart (localStorage) ---------- */
  var CART_KEY = "asg_cart";
  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); }
    catch (e) { return []; }
  }
  function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); bumpCartBadge(); }
  function cartCount() { return getCart().length; }
  function inCart(name) { return getCart().some(function (i) { return i.name === name; }); }
  function addToCart(item) {
    var c = getCart();
    if (!c.some(function (i) { return i.name === item.name; })) {
      c.push({ name: item.name, category: item.category, qty: 1 });
      saveCart(c);
    }
  }
  function removeFromCart(name) {
    saveCart(getCart().filter(function (i) { return i.name !== name; }));
  }
  function setQty(name, qty) {
    var c = getCart();
    c.forEach(function (i) { if (i.name === name) i.qty = Math.max(1, qty | 0); });
    saveCart(c);
  }
  function clearCart() { localStorage.removeItem(CART_KEY); bumpCartBadge(); }
  function bumpCartBadge() {
    document.querySelectorAll("[data-cart-count]").forEach(function (n) {
      n.textContent = cartCount();
    });
  }

  /* ---------- data helpers (Supabase with fallback) ---------- */
  function fetchCategories() {
    if (window.sbReady && window.sbReady()) {
      return window.sb.from("categories")
        .select("name,slug,icon_path,sort_order,is_visible")
        .eq("is_visible", true).order("sort_order").then(function (r) {
          return (r.data && r.data.length) ? r.data : CFG.fallbackCategories.slice();
        });
    }
    return Promise.resolve(CFG.fallbackCategories.slice());
  }
  function fetchProducts(opts) {
    opts = opts || {};
    if (window.sbReady && window.sbReady()) {
      var q = window.sb.from("products")
        .select("id,name,category,sub_category,brand,description,image_url,images,is_visible,sort_order")
        .eq("is_visible", true).order("sort_order");
      if (opts.category && opts.category !== "All") q = q.eq("category", opts.category);
      return q.then(function (r) { return r.data || []; });
    }
    // fallback: no products to show before Supabase is connected
    return Promise.resolve([]);
  }

  /* ---------- header ---------- */
  function header(activeKey) {
    var nav = CFG.nav.map(function (n) {
      var cls = (n.key === activeKey ? "is-active" : "") + (n.cta ? " is-cta" : "");
      return '<a class="' + cls.trim() + '" href="' + n.href + '">' + esc(n.label) + "</a>";
    }).join("");
    return '<header class="site-header">' +
      '<a class="brand" href="index.html" aria-label="' + esc(CO.name) + ' home">' +
      '<img src="assets/logo.png" alt="' + esc(CO.name) + ' logo"></a>' +
      '<nav class="desktop-nav" aria-label="Primary">' + nav + "</nav>" +
      '<button class="hamburger" type="button" aria-label="Open menu" data-menu-open>' +
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#0B2536" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button>' +
      "</header>";
  }

  /* ---------- mobile menu overlay ---------- */
  function menuOverlay(activeKey) {
    var links = CFG.nav.filter(function (n) { return !n.cta; }).map(function (n) {
      return '<a href="' + n.href + '" ' + (n.key === activeKey ? 'style="color:var(--blue)"' : "") + ">" +
        esc(n.label) +
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#7B93A4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"></path></svg></a>';
    }).join("");
    return '<div class="menu-overlay" id="menuOverlay" aria-hidden="true">' +
      '<div class="mh"><a href="index.html" aria-label="' + esc(CO.name) + ' home"><img src="assets/logo.png" alt="' + esc(CO.name) + ' logo"></a>' +
      '<button class="close" type="button" aria-label="Close menu" data-menu-close>' +
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#0B2536" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"></path></svg></button></div>' +
      "<nav aria-label=\"Main\">" + links + "</nav>" +
      '<div class="cta-box">' +
      '<a class="btn btn--yellow btn--block" href="quote.html">Request a Quote</a>' +
      '<a class="btn btn--outline btn--block" href="tel:' + CO.phone1 + '">Call ' + CO.phone1Label + "</a>" +
      '<p class="meta">' + esc(CO.address) + "</p></div></div>";
  }

  /* ---------- footer ---------- */
  function footer() {
    var nav = CFG.nav.map(function (n) {
      return '<a ' + (n.cta ? 'class="cta" ' : "") + 'href="' + n.href + '">' + esc(n.label) + "</a>";
    }).join("");
    var year = new Date().getFullYear();
    return '<footer class="site-footer"><div class="wrap" style="display:contents">' +
      '<div class="top"><img src="assets/logo-white.png" alt="' + esc(CO.name) + ' logo">' +
      "<p>Importer &amp; dealer of survey instruments, GPS and accessories.</p></div>" +
      '<nav aria-label="Footer">' + nav + "</nav>" +
      '<div class="divider"></div>' +
      "<address>" +
      "<span>" + esc(CO.address) + "</span>" +
      '<a href="tel:' + CO.phone1 + '">Jayanta De: ' + CO.phone1Label + "</a>" +
      '<a href="tel:' + CO.phone2 + '">Shreyashi Biswas: ' + CO.phone2Label + "</a>" +
      '<a href="mailto:' + CO.email + '">' + CO.email + "</a>" +
      "<span>GSTIN: " + esc(CO.gstin) + "</span></address>" +
      '<p class="copy">© ' + year + " " + esc(CO.name) + ". All rights reserved.</p>" +
      "</div></footer>";
  }

  /* ---------- mount + wire menu ---------- */
  function mountChrome(activeKey) {
    var h = document.querySelector("[data-header]"); if (h) h.innerHTML = header(activeKey);
    var m = document.querySelector("[data-menu]"); if (m) m.innerHTML = menuOverlay(activeKey);
    var f = document.querySelector("[data-footer]"); if (f) f.innerHTML = footer();
    // menu open/close
    document.querySelectorAll("[data-menu-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var ov = el("menuOverlay"); if (ov) { ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
      });
    });
    document.querySelectorAll("[data-menu-close]").forEach(function (b) {
      b.addEventListener("click", closeMenu);
    });
    document.addEventListener("click", function (e) {
      var ov = el("menuOverlay");
      if (ov && ov.classList.contains("open") && e.target === ov) closeMenu();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    bumpCartBadge();
  }
  function closeMenu() {
    var ov = el("menuOverlay");
    if (ov) { ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
  }

  /* ---------- public API ---------- */
  window.ASG = {
    esc: esc, icon: icon, el: el, toast: toast, imgUrl: imgUrl,
    getCart: getCart, addToCart: addToCart, removeFromCart: removeFromCart,
    setQty: setQty, clearCart: clearCart, cartCount: cartCount, inCart: inCart,
    fetchCategories: fetchCategories, fetchProducts: fetchProducts,
    mountChrome: mountChrome
  };

  // auto-mount if a mount point exists and a page key is set on <body data-page>
  document.addEventListener("DOMContentLoaded", function () {
    var key = document.body.getAttribute("data-page") || "";
    if (document.querySelector("[data-header]")) ASG.mountChrome(key);
  });
})();
