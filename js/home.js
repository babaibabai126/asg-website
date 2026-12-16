/* Home page: brand marquee, category grid with counts, featured products,
   and the small feature/service icons. */
(function () {
  var A = window.ASG, CFG = window.ASG_CONFIG, CO = CFG.company;

  // ----- brand marquee (duplicate for seamless loop) -----
  function renderMarquee() {
    var el = A.el("marquee"); if (!el) return;
    var brands = CO.brands || [];
    var item = function (b) { return '<span>' + A.esc(b) + '</span><span class="dot"></span>'; };
    var html = brands.map(item).join("");
    el.innerHTML = html + html; // doubled so the translateX(-50%) loop is seamless
  }

  // ----- category cards -----
  function renderCats(cats, counts) {
    var el = A.el("catGrid"); if (!el) return;
    el.innerHTML = cats.map(function (c) {
      var n = counts[c.name] || 0;
      return '<a class="cat-card reveal" href="products.html?cat=' + encodeURIComponent(c.slug) + '">' +
        '<span class="cat-count">' + n + ' item' + (n === 1 ? "" : "s") + '</span>' +
        '<span class="cat-ico">' + A.icon(c.icon_path, "currentColor", 26) + '</span>' +
        '<h3>' + A.esc(c.name) + '</h3>' +
        '<span class="sub">View range</span>' +
        '<span class="more">Explore ' + A.ICONS.arrow + '</span>' +
        '</a>';
    }).join("");
    revealAgain();
  }
  function revealAgain() {
    if (!("IntersectionObserver" in window)) { document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .12 });
    document.querySelectorAll(".reveal:not(.in)").forEach(function (n) { io.observe(n); });
  }

  // ----- product card helper (shared shape) -----
  function productCard(p) {
    var raw = p.image_url || (p.images && p.images[0]) || "";
    var img = raw ? A.imgUrl(raw) : A.catImg(p.category);
    var thumb = '<img src="' + A.esc(img) + '" alt="' + A.esc(p.name) + '" loading="lazy" ' +
      'onerror="this.onerror=null;this.style.display=&#39;none&#39;;this.nextElementSibling.style.display=&#39;&#39;">' +
      '<span class="p-noimg" style="display:none">' + A.ICONS.image + '</span>';
    return '<article class="product-card reveal">' +
      '<div class="p-thumb">' + (p.brand ? '<span class="p-brand">' + A.esc(p.brand) + '</span>' : '') + thumb + '</div>' +
      '<div class="p-body">' +
      '<h3>' + A.esc(p.name) + '</h3>' +
      (p.sub_category ? '<span class="p-sub">' + A.esc(p.sub_category) + '</span>' : '') +
      (p.description ? '<p class="p-desc">' + A.esc(p.description) + '</p>' : '') +
      '<div class="p-actions">' +
      '<button class="btn btn--outline btn--sm" data-add="' + A.esc(p.name) + '" data-cat="' + A.esc(p.category) + '">' + A.ICONS.cart + 'Add to quote</button>' +
      '<a class="btn btn--blue btn--sm" href="quote.html">Enquire</a>' +
      '</div></div></article>';
  }
  function renderFeatured(products) {
    var el = A.el("featuredGrid"); if (!el) return;
    var list = (products && products.length) ? products.slice(0, 8) : (CFG.fallbackProducts || []).slice(0, 8);
    el.innerHTML = list.map(productCard).join("");
    wireAdd();
    revealAgain();
  }
  function wireAdd() {
    document.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        A.addToCart({ name: b.getAttribute("data-add"), category: b.getAttribute("data-cat") });
      });
    });
  }

  // ----- static feature / service icons -----
  function fillIcons() {
    var set = function (id, d) { var n = A.el(id); if (n) n.innerHTML = A.icon(d, "currentColor", 22); };
    set("ftrBrands", "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10");
    set("ftrService", "M14.7 6.3a4 4 0 11-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.3 2.3-2-2 2.3-2.3z");
    set("ftrImport", "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16");
    set("svcCalib", "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8");
    set("svcImport", "M3 16V8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8");
    set("svcQuote", "M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z");
    ["t1","t2","t3","t4","t5","t6","t7","t8","t9"].forEach(function (id) {
      var n = A.el(id); if (n) n.innerHTML = A.ICONS.check;
    });
  }

  // ----- boot -----
  function boot() {
    renderMarquee();
    fillIcons();
    Promise.all([A.fetchCategories(), A.fetchProducts()])
      .then(function (res) {
        var cats = res[0], products = res[1];
        var counts = {};
        (products || []).forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
        renderCats(cats, counts);
        renderFeatured(products);
      });
  }
  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);

  // expose productCard for reuse by the products page
  window.ASG_Home = { productCard: productCard };
})();
