/* =====================================================================
   A S Geosolutions — shared site helpers (v2 design system)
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
    if (/^https?:\/\//i.test(path) || path.charAt(0) === "data:") return path;
    if (window.sbReady && window.sbReady()) {
      return CFG.supabaseUrl + "/storage/v1/object/public/" + CFG.storageBucket + "/" + path;
    }
    return path;
  }
  // category -> local fallback photo (used when a product has no uploaded image,
  // works whether or not Supabase is connected). One representative photo per
  // category, shipped under assets/products/.
  var CAT_SLUG = {};
  (CFG.fallbackCategories || []).forEach(function (c) { CAT_SLUG[c.name] = c.slug; });
  function catImg(category) {
    if (!category) return "assets/products/accessories.jpg";
    var slug = CAT_SLUG[category];
    if (!slug) {
      var k = Object.keys(CAT_SLUG).filter(function (n) {
        return n.toLowerCase() === String(category).toLowerCase();
      })[0];
      slug = k ? CAT_SLUG[k] : "accessories";
    }
    return "assets/products/" + slug + ".jpg";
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
    document.querySelectorAll("[data-cart-count]").forEach(function (n) { n.textContent = cartCount(); });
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
      return q.then(function (r) {
        if (r.data && r.data.length) return r.data;
        // DB empty or table missing (e.g. schema.sql not yet run) -> sample catalogue
        var fb = CFG.fallbackProducts || [];
        if (opts.category && opts.category !== "All") fb = fb.filter(function (p) { return p.category === opts.category; });
        return fb.slice();
      });
    }
    // fallback: show sample products before Supabase is connected
    var fb = CFG.fallbackProducts || [];
    if (opts.category && opts.category !== "All") fb = fb.filter(function (p) { return p.category === opts.category; });
    return Promise.resolve(fb.slice());
  }

  /* ---------- header ---------- */
  function header(activeKey) {
    var nav = CFG.nav.map(function (n) {
      var cls = (n.key === activeKey ? "is-active" : "") + (n.cta ? " is-cta" : "");
      return '<a class="' + cls.trim() + '" href="' + n.href + '">' + esc(n.label) + "</a>";
    }).join("");
    return '<header class="site-header"><div class="wrap header-row">' +
      '<a class="brand" href="index.html" aria-label="' + esc(CO.name) + ' home">' +
      '<img src="assets/logo.png" alt="' + esc(CO.name) + ' logo">' +
      '<span class="brand-text"><b>' + esc(CO.name) + '</b><span>' + esc(CO.tagline) + '</span></span></a>' +
      '<nav class="desktop-nav" aria-label="Primary">' + nav + "</nav>" +
      '<div class="header-actions"><a class="admin-btn" href="admin.html" aria-label="Admin panel login">' + ICONS.lock + '<span>Admin</span></a>' +
      '<button class="hamburger" type="button" aria-label="Open menu" data-menu-open>' +
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#0B2536" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button></div>' +
      "</div></header>";
  }

  /* ---------- mobile menu overlay ---------- */
  function menuOverlay(activeKey) {
    var links = CFG.nav.map(function (n) {
      var chev = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#94A6B8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"></path></svg>';
      return '<a href="' + n.href + '" ' + (n.key === activeKey ? 'style="color:var(--brand)"' : "") + ">" + esc(n.label) + chev + "</a>";
    }).join("");
    return '<div class="menu-overlay" id="menuOverlay" aria-hidden="true"><div class="menu-panel">' +
      '<div class="mh"><a href="index.html" aria-label="' + esc(CO.name) + ' home"><img src="assets/logo.png" alt="' + esc(CO.name) + ' logo"></a>' +
      '<button class="close" type="button" aria-label="Close menu" data-menu-close>' +
      '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#0B2536" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"></path></svg></button></div>' +
      "<nav aria-label=\"Main\">" + links + "</nav>" +
      '<div class="menu-cta">' +
      '<a class="btn btn--amber btn--block" href="quote.html">Request a Quote</a>' +
      '<a class="btn btn--outline btn--block" href="tel:' + CO.phone1 + '">' + ICONS.phone + 'Call ' + CO.phone1Label + "</a>" +
      '<a class="btn btn--ghost btn--block" href="admin.html">' + ICONS.lock + 'Admin Login</a>' +
      '<p class="meta">' + esc(CO.address) + "</p></div></div></div>";
  }

  /* ---------- footer ---------- */
  function footer() {
    var year = new Date().getFullYear();
    var links = CFG.nav.filter(function (n) { return !n.cta; }).map(function (n) {
      return '<a href="' + n.href + '">' + esc(n.label) + "</a>";
    }).join("");
    return '<footer class="site-footer"><div class="wrap">' +
      '<div class="footer-grid">' +
      '<div class="footer-brand"><img src="assets/logo-white.png" alt="' + esc(CO.name) + ' logo">' +
      '<p>Importer &amp; dealer of survey instruments, GPS and accessories — trusted by surveyors, engineers and contractors across Eastern India.</p></div>' +
      '<div class="footer-col"><h4>Explore</h4>' + links + '</div>' +
      '<div class="footer-col"><h4>Products</h4>' +
      CFG.fallbackCategories.slice(0, 6).map(function (c) { return '<a href="products.html?cat=' + encodeURIComponent(c.slug) + '">' + esc(c.name) + "</a>"; }).join("") +
      '<a href="products.html">View all →</a></div>' +
      '<div class="footer-col"><h4>Get in touch</h4><div class="footer-contact">' +
      '<a href="tel:' + CO.phone1 + '">' + ICONS.phone + ' Jayanta De — ' + CO.phone1Label + '</a>' +
      '<a href="tel:' + CO.phone2 + '">' + ICONS.phone + ' Shreyashi Biswas — ' + CO.phone2Label + '</a>' +
      '<a href="mailto:' + CO.email + '">' + ICONS.mail + ' ' + CO.email + '</a>' +
      '<span>' + ICONS.pin + ' ' + esc(CO.address) + '</span>' +
      '<span style="color:#7B93A4">GSTIN: ' + esc(CO.gstin) + '</span>' +
      '</div></div>' +
      '</div>' +
      '<div class="footer-bottom"><span>© ' + year + " " + esc(CO.name) + ". All rights reserved.</span>" +
      '<a class="admin-foot" href="admin.html">' + ICONS.lock + 'Admin Login</a>' +
      "<span>Survey instruments · GPS · Accessories · Kolkata</span></div>" +
      "</div></footer>";
  }

  /* ---------- mount + wire menu + scroll header + reveal ---------- */
  function mountChrome(activeKey) {
    var h = document.querySelector("[data-header]"); if (h) h.innerHTML = header(activeKey);
    var m = document.querySelector("[data-menu]"); if (m) m.innerHTML = menuOverlay(activeKey);
    var f = document.querySelector("[data-footer]"); if (f) f.innerHTML = footer();
    document.querySelectorAll("[data-menu-open]").forEach(function (b) {
      b.addEventListener("click", function () {
        var ov = el("menuOverlay"); if (ov) { ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
      });
    });
    document.querySelectorAll("[data-menu-close]").forEach(function (b) { b.addEventListener("click", closeMenu); });
    document.addEventListener("click", function (e) {
      var ov = el("menuOverlay");
      if (ov && ov.classList.contains("open") && e.target === ov) closeMenu();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
    // sticky header shadow on scroll
    var hdr = document.querySelector(".site-header");
    if (hdr) {
      var onScroll = function () { hdr.classList.toggle("is-scrolled", window.scrollY > 8); };
      onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    }
    // reveal-on-scroll
    revealInit();
    bumpCartBadge();
  }
  function closeMenu() {
    var ov = el("menuOverlay");
    if (ov) { ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }
  }
  // reveal observer
  function revealInit() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
  }

  /* ---------- public API ---------- */
  window.ASG = {
    esc: esc, icon: icon, ICONS: ICONS, el: el, toast: toast, imgUrl: imgUrl, catImg: catImg,
    getCart: getCart, addToCart: addToCart, removeFromCart: removeFromCart,
    setQty: setQty, clearCart: clearCart, cartCount: cartCount, inCart: inCart,
    fetchCategories: fetchCategories, fetchProducts: fetchProducts,
    mountChrome: mountChrome
  };

  // auto-mount if a mount point exists and a page key is set on <body data-page>
  document.addEventListener("DOMContentLoaded", function () {
    var key = document.body.getAttribute("data-page") || "";
    if (document.querySelector("[data-header]")) ASG.mountChrome(key);
    else revealInit();
  });
})();
