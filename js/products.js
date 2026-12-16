/* Products page: category chips + search + product grid + detail modal + quote fab. */
(function () {
  var A = window.ASG, CFG = window.ASG_CONFIG;
  var cardFn = (window.ASG_Home && window.ASG_Home.productCard) || null;
  var state = { cat: "All", q: "" };
  var ALL = [], CATS = [];

  // preselect category from URL (?cat=levels-theodolites or raw name)
  var p = new URLSearchParams(location.search);
  if (p.get("cat")) state.cat = decodeURIComponent(p.get("cat"));

  function loadCats() {
    return A.fetchCategories().then(function (c) { CATS = (c && c.length) ? c : CFG.fallbackCategories; });
  }
  function loadProducts() {
    var cnt = A.el("count"); if (cnt) cnt.textContent = "Loading products…";
    return A.fetchProducts().then(function (items) { ALL = items || []; });
  }

  function renderChips() {
    // map slugs to names so a URL ?cat=slug still highlights the right chip
    var bySlug = {}; CATS.forEach(function (c) { bySlug[c.slug] = c.name; });
    if (bySlug[state.cat]) state.cat = bySlug[state.cat];
    var labels = ["All"].concat(CATS.map(function (c) { return c.name; }));
    var wrap = A.el("chips"); if (!wrap) return;
    wrap.innerHTML = labels.map(function (l) {
      var on = l === state.cat;
      return '<button class="chip ' + (on ? "is-active" : "") + '" data-cat="' + A.esc(l) + '">' + A.esc(l) + '</button>';
    }).join("");
    wrap.querySelectorAll("[data-cat]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.cat = b.getAttribute("data-cat");
        renderChips(); renderGrid();
      });
    });
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return ALL.filter(function (p) {
      if (state.cat !== "All" && p.category !== state.cat) return false;
      if (!q) return true;
      return [p.name, p.brand, p.sub_category, p.category].filter(Boolean).join(" ").toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderGrid() {
    var g = A.el("grid"), cnt = A.el("count"); if (!g) return;
    if (!ALL.length) {
      if (cnt) cnt.textContent = "";
      g.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M21 15l-5-5L5 21"/></svg><h3>No products yet</h3><p>Our catalogue will appear here once products are published from the admin panel.</p><p style="margin-top:14px"><a class="btn btn--outline" href="quote.html">Request a quote instead</a></p></div>';
      return;
    }
    var list = filtered();
    if (cnt) cnt.textContent = list.length + " product" + (list.length === 1 ? "" : "s");
    if (!list.length) {
      g.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><h3>No matches</h3><p>Try a different search term or category.</p></div>';
      return;
    }
    // build cards with click-to-open (re-use shared card markup from home)
    g.innerHTML = list.map(function (p) {
      var base = cardFn ? cardFn(p) : fallbackCard(p);
      // make the whole card clickable for details, keep add-button working
      return base.replace('<article class="product-card reveal"', '<article class="product-card reveal" data-open="' + p.id + '" style="cursor:pointer"');
    }).join("");
    wireAdd(g);
    wireOpen(g);
    revealAgain();
  }

  function fallbackCard(p) {
    return '<article class="product-card reveal"><div class="p-body"><h3>' + A.esc(p.name) + '</h3></div></article>';
  }

  function wireAdd(root) {
    root.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        A.addToCart({ name: b.getAttribute("data-add"), category: b.getAttribute("data-cat") });
        bumpFab();
      });
    });
  }
  function wireOpen(root) {
    root.querySelectorAll("[data-open]").forEach(function (card) {
      card.addEventListener("click", function (e) {
        // ignore clicks that originated on a button/link
        if (e.target.closest("button,a")) return;
        var id = +card.getAttribute("data-open");
        var prod = ALL.filter(function (x) { return x.id === id; })[0];
        if (prod) openModal(prod);
      });
    });
  }

  // ----- product detail modal -----
  function openModal(p) {
    var m = A.el("pModal"), title = A.el("pmTitle"), body = A.el("pmBody"), foot = A.el("pmFoot");
    if (!m) return;
    title.textContent = p.name;
    var imgs = [];
    if (p.image_url) imgs.push(p.image_url);
    if (p.images && p.images.length) p.images.forEach(function (i) { if (imgs.indexOf(i) === -1) imgs.push(i); });
    var mainImg = imgs[0];
    var gallery = imgs.length
      ? '<div class="pm-gallery"><div class="pm-main" id="pmMain">' +
          (mainImg ? '<img src="' + A.esc(A.imgUrl(mainImg)) + '" alt="' + A.esc(p.name) + '">' : '<span class="ph">' + A.ICONS.image + '</span>') +
        '</div>' + (imgs.length > 1 ? '<div class="pm-thumbs">' + imgs.map(function (i, idx) {
          return '<div class="pm-thumb ' + (idx === 0 ? "is-active" : "") + '" data-src="' + A.esc(A.imgUrl(i)) + '"><img src="' + A.esc(A.imgUrl(i)) + '" alt=""></div>';
        }).join("") + '</div>' : '') + '</div>'
      : '<div class="pm-gallery"><div class="pm-main"><span class="ph">' + A.ICONS.image + '</span></div></div>';
    body.innerHTML = gallery +
      '<div class="dl" style="grid-template-columns:120px 1fr">' +
        '<dt>Category</dt><dd>' + A.esc(p.category) + '</dd>' +
        (p.sub_category ? '<dt>Type</dt><dd>' + A.esc(p.sub_category) + '</dd>' : '') +
        (p.brand ? '<dt>Brand</dt><dd>' + A.esc(p.brand) + '</dd>' : '') +
      '</div>' +
      (p.description ? '<p style="margin-top:16px;color:var(--slate-600);line-height:1.6">' + A.esc(p.description) + '</p>' : '');
    // wire thumb clicks
    body.querySelectorAll(".pm-thumb").forEach(function (t) {
      t.addEventListener("click", function () {
        var main = A.el("pmMain");
        body.querySelectorAll(".pm-thumb").forEach(function (x) { x.classList.remove("is-active"); });
        t.classList.add("is-active");
        if (main) main.innerHTML = '<img src="' + t.getAttribute("data-src") + '" alt="">';
      });
    });
    var added = A.inCart(p.name);
    foot.innerHTML = '<button class="btn btn--outline" data-pm-close>Close</button>' +
      '<button class="btn ' + (added ? "btn--blue" : "btn--amber") + '" id="pmAdd">' + (added ? "Added to quote" : "Add to quote") + '</button>';
    var addBtn = A.el("pmAdd");
    if (addBtn) addBtn.addEventListener("click", function () {
      A.addToCart({ name: p.name, category: p.category });
      addBtn.className = "btn btn--blue"; addBtn.textContent = "Added to quote";
      bumpFab();
    });
    m.classList.add("open"); m.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    var m = A.el("pModal");
    if (m) { m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); }
    document.body.style.overflow = "";
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-pm-close]")) closeModal();
    var m = A.el("pModal");
    if (m && m.classList.contains("open") && e.target === m) closeModal();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  // ----- floating quote fab -----
  function bumpFab() {
    var fab = A.el("quoteFab");
    if (fab) fab.classList.toggle("show", A.cartCount() > 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (n) { n.textContent = A.cartCount(); });
  }

  function revealAgain() {
    if (!("IntersectionObserver" in window)) { document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .1 });
    document.querySelectorAll(".reveal:not(.in)").forEach(function (n) { io.observe(n); });
  }

  var qEl = A.el("q");
  if (qEl) {
    var h; qEl.addEventListener("input", function () { state.q = qEl.value; clearTimeout(h); h = setTimeout(renderGrid, 120); });
  }

  Promise.all([loadCats(), loadProducts()]).then(function () { renderChips(); renderGrid(); bumpFab(); });
})();
