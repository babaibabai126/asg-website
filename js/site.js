/* =====================================================================
   A S Geosolutions — shared site helpers
   Renders header / footer / mobile menu, manages the quote cart in
   localStorage, and exposes data helpers (Supabase + static fallback).
   Public API on window.ASG is kept stable for the page scripts.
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
  // inline SVG icon builder (path data in, stroke optional)
  function icon(d, stroke, w) {
    stroke = stroke || "currentColor"; w = w || 22;
    return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w +
      '" fill="none" stroke="' + stroke +
      '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"></path></svg>';
  }
  // ready-made named icons used across the new UI
  var ICONS = {
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.1-8.7A2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.3 1.8.6 2.6a2 2 0 01-.4 2.1L8.1 9.9a16 16 0 006 6l1.5-1.2a2 2 0 012.1-.4c.8.3 1.7.5 2.6.6a2 2 0 011.7 2z"/></svg>',
    mail:  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
    pin:   '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    cart:  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 002 1.6h9.7a2 2 0 002-1.6L23 6H6"/></svg>',
    plus:  '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>'
  };
  function el(id) { return document.getElementById(id); }
  function toast(msg, ms) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.innerHTML = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, ms || 2400);
  }
  // public URL for a stored product image (storage path or full URL)
  function imgUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path) || path.indexOf("data:") === 0) return path;
    if (window.sbReady && window.sbReady()) {
      return CFG.supabaseUrl + "/storage/v1/object/public/" + CFG.storageBucket + "/" + path;
    }
    return path;
  }
  /* ---------- quote cart (localStorage) ---------- */
  var CART_KEY = "asg_cart";
  function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; } }
  function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); bumpCartBadge(); }
  function cartCount() { return getCart().length; }
  function inCart(name) { return getCart().some(function (i) { return i.name === name; }); }
  function addToCart(item) {
    var c = getCart();
    if (!c.some(function (i) { return i.name === item.name; })) {
      c.push({ name: item.name, category: item.category, qty: 1 }); saveCart(c);
      toast(esc(item.name) + " added to your quote request");
    } else {
      toast("Already in your quote request");
    }
  }
  function removeFromCart(name) { saveCart(getCart().filter(function (i) { return i.name !== name; })); }
  function setQty(name, qty) {
    var c = getCart(); c.forEach(function (i) { if (i.name === name) i.qty = Math.max(1, qty | 0); }); saveCart(c);
  }
  function clearCart() { localStorage.removeItem(CART_KEY); bumpCartBadge(); }
  function bumpCartBadge() {
    document.querySelectorAll("[data-cart-count]").forEach(function (n) { n.textContent = cartCount(); n.hidden = !cartCount(); });
    var dock = el("dock"); if (dock) dock.classList.toggle("show", cartCount() > 0);
  }

  /* ---------- data helpers (Supabase with fallback) ---------- */
  // Resolve to the query's rows, or to the fallback on error, no rows, or 6s of silence.
  function rowsOr(query, fallback) {
    var late = new Promise(function (ok) { setTimeout(function () { ok(fallback); }, 6000); });
    var rows = Promise.resolve(query).then(function (r) {
      return (r.data && r.data.length) ? r.data : fallback;
    }, function () { return fallback; });
    return Promise.race([rows, late]);
  }
  function fetchCategories() {
    var fb = CFG.fallbackCategories.slice();
    if (!window.sbReady || !window.sbReady()) return Promise.resolve(fb);
    return rowsOr(window.sb.from("categories")
      .select("name,slug,icon_path,sort_order,is_visible")
      .eq("is_visible", true).order("sort_order"), fb);
  }
  function fetchProducts() {
    var fb = (CFG.fallbackProducts || []).slice();
    if (!window.sbReady || !window.sbReady()) return Promise.resolve(fb);
    return rowsOr(window.sb.from("products")
      .select("id,name,category,sub_category,brand,description,image_url,images,is_visible,sort_order")
      .eq("is_visible", true).order("sort_order"), fb);
  }

  /* ---------- product card (home + catalogue) ---------- */
  function photos(p) {
    var list = p.image_url ? [p.image_url] : [];
    (p.images || []).forEach(function (i) { if (i && list.indexOf(i) === -1) list.push(i); });
    return list.map(imgUrl);
  }
  // the picture to show for a product: an uploaded photo, or one from js/photos.js
  function picture(p) {
    var ph = photos(p)[0];
    return ph ? { src: ph, kind: "photo" } : window.ASG_PICTURE(p);
  }
  var KIND = { similar: "Similar model", render: "3D view", none: "Photo on request" };
  function pictureHtml(p) {
    var pic = picture(p), own = window.ASG_PICTURE(p);
    return '<img class="' + pic.kind + '" src="' + esc(pic.src) + '" alt="" loading="lazy" width="1000" height="750"' +
      (photos(p)[0] ? ' data-spare="' + own.src + '" data-kind="' + own.kind + '"' : "") + ">" +
      (KIND[pic.kind] ? '<span class="tag">' + KIND[pic.kind] + "</span>" : "");
  }
  function addLabel(on) { return on ? "In your quote" : "Add to quote"; }
  // One comparable figure per product, read from its name or description.
  var SPEC = {
    "Levels & Theodolites": [/(\d+)x magnification/i, "description", "x", "magnification"],
    "Laser Distance Meters": [/([\d.]+) m\b/, "name", " m", "range"],
    "Levelling Staffs": [/^([\d.]+) m\b/, "name", " m", "tall"],
    "Poles & Bipods": [/^([\d.]+) m\b/, "name", " m", "long"]
  };
  function spec(p) {
    var s = SPEC[p.category], m = s && String(p[s[1]] || "").match(s[0]);
    return m ? { value: +m[1], text: m[1] + s[2], label: s[3] } : null;
  }
  // opts.lead: the large dark card; opts.max: the longest bar in this group
  function productCard(p, opts) {
    opts = opts && typeof opts === "object" ? opts : {};
    var sp = opts.max ? spec(p) : null;
    var on = inCart(p.name);
    var meta = [p.brand === "ASG" ? "" : p.brand, p.sub_category].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(", ");
    return '<article class="card' + (opts.lead ? " lead-card" : "") + '"><div class="pic">' + pictureHtml(p) + '<span class="scan"></span></div>' +
      '<h3><a href="products.html?item=' + encodeURIComponent(p.id) + '" data-open="' + esc(p.id) + '">' + esc(p.name) + "</a></h3>" +
      '<p class="meta">' + esc(meta || p.category) + "</p>" +
      (sp ? '<p class="spec"><b>' + sp.text + "</b> " + sp.label + '<i style="--w:' + Math.round(sp.value / opts.max * 100) + '%"></i></p>' : "") +
      '<p class="desc">' + esc(p.description) + "</p>" +
      '<button type="button" class="add' + (on ? " on" : "") + '" data-add="' + esc(p.name) + '" data-cat="' + esc(p.category) + '" aria-pressed="' + on + '">' + addLabel(on) + "</button></article>";
  }
  // one listener for every "Add to quote" button; a second press removes the item
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]"); if (!b) return;
    var name = b.getAttribute("data-add");
    if (inCart(name)) { removeFromCart(name); toast(esc(name) + " removed from your quote"); }
    else addToCart({ name: name, category: b.getAttribute("data-cat") });
    document.querySelectorAll("[data-add]").forEach(function (n) {
      var on = inCart(n.getAttribute("data-add"));
      n.classList.toggle("on", on); n.setAttribute("aria-pressed", on); n.textContent = addLabel(on);
    });
  });
  // an uploaded photo that fails to load falls back to the built-in picture
  document.addEventListener("error", function (e) {
    var t = e.target, a = t.getAttribute && t.getAttribute("data-spare");
    if (a) { t.removeAttribute("data-spare"); t.className = t.getAttribute("data-kind"); t.src = a; }
  }, true);

  /* ---------- header, menu, footer ---------- */
  function navLinks(active, cta) {
    return CFG.nav.filter(function (n) { return cta || !n.cta; }).map(function (n) {
      return '<a href="' + n.href + '"' + (n.key === active ? ' aria-current="page"' : "") + ">" + esc(n.label) +
        (n.cta ? ' <span class="count" data-cart-count></span>' : "") + "</a>";
    }).join("");
  }
  function header(active) {
    return '<div class="wrap bar"><a class="logo" href="index.html"><img src="assets/logo.png" alt="" width="53" height="48">' +
      "<span>" + esc(CO.name) + "<small>Importer and dealer, Kolkata</small></span></a>" +
      '<nav class="nav" aria-label="Main">' + navLinks(active) + "</nav>" +
      '<a class="btn" href="quote.html">Request a quote <span class="count" data-cart-count></span></a>' +
      '<a class="sq" href="tel:' + CO.phone1 + '" aria-label="Call ' + CO.phone1Label + '">' + ICONS.phone.replace(/18/g, "24") + "</a>" +
      '<button class="sq" type="button" aria-label="Menu" aria-expanded="false" aria-controls="menu" data-menu-toggle>' +
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button></div>' +
      '<div class="menu" id="menu"><div class="wrap"><nav aria-label="Mobile">' + navLinks(active, true) + "</nav>" +
      '<div class="row"><a class="btn red" href="tel:' + CO.phone1 + '">Call ' + CO.phone1Label + '</a><a class="btn line" href="tel:' + CO.phone2 + '">Call ' + CO.phone2Label + "</a></div></div></div>";
  }
  function footer() {
    var li = function (href, t) { return '<li><a href="' + href + '">' + esc(t) + "</a></li>"; };
    return '<footer class="foot"><div class="wrap"><div class="cols">' +
      '<div class="wide"><img src="assets/logo-white.png" alt="' + esc(CO.name) + '" width="82" height="74"><p>Survey instruments, GPS and accessories. Sold, serviced and calibrated in Kolkata.</p></div>' +
      "<div><h2>Site</h2><ul>" + CFG.nav.map(function (n) { return li(n.href, n.label); }).join("") + li("/blog", "Blog") + "</ul></div>" +
      "<div><h2>Products</h2><ul>" + CFG.fallbackCategories.slice(0, 6).map(function (c) { return li("products.html?cat=" + c.slug, c.name); }).join("") + "</ul></div>" +
      '<div class="wide"><h2>Contact</h2><ul>' +
      CO.partners.map(function (p) { return li("tel:" + p.phone, p.name + ", " + p.label); }).join("") + li("mailto:" + CO.email, CO.email) +
      '</ul><p style="margin-top:6px">' + esc(CO.address) + '</p></div></div>' +
      '<div class="end"><span>© ' + new Date().getFullYear() + " " + esc(CO.name) + "</span><span>GSTIN " + esc(CO.gstin) + '</span><a href="admin.html" style="padding:0">Staff login</a><span>Developed by <a class="by" href="https://www.aarohantechsolutions.in/" target="_blank" rel="noopener">Aarohan Tech Solutions</a></span></div></div></footer>';
  }
  function mountChrome(active) {
    var h = document.querySelector("[data-header]"), f = document.querySelector("[data-footer]");
    if (h) h.innerHTML = header(active);
    if (f) f.innerHTML = footer();
    var btn = document.querySelector("[data-menu-toggle]"), menu = el("menu");
    function set(open) {
      menu.classList.toggle("open", open); btn.setAttribute("aria-expanded", open);
      document.body.style.overflow = open ? "hidden" : "";
    }
    if (btn) {
      btn.addEventListener("click", function () { set(!menu.classList.contains("open")); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { set(false); btn.focus(); } });
      window.matchMedia("(min-width:1181px)").addEventListener("change", function (m) { if (m.matches) set(false); });
    }
    bumpCartBadge();
  }

  /* ---------- public API ---------- */
  window.ASG = {
    esc: esc, icon: icon, ICONS: ICONS, el: el, toast: toast, imgUrl: imgUrl,
    spec: spec, pictureHtml: pictureHtml, picture: picture, photos: photos, productCard: productCard,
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
