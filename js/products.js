/* Products page: category chips + search + product grid + add-to-quote cart. */
(function () {
  var A = window.ASG;
  var state = { cat: "All", q: "" };
  var ALL = [];
  var CATS = [];

  // preselect category from URL (?cat=Levels%20%26%20Theodolites)
  var p = new URLSearchParams(location.search);
  if (p.get("cat")) state.cat = p.get("cat");

  function loadCats() {
    return A.fetchCategories().then(function (c) {
      CATS = (c && c.length) ? c : window.ASG_CONFIG.fallbackCategories;
    });
  }
  function loadProducts() {
    var cnt = A.el("count");
    if (cnt) cnt.textContent = "Loading products…";
    return A.fetchProducts().then(function (items) {
      ALL = items || [];
    });
  }

  function renderChips() {
    var labels = ["All"].concat(CATS.map(function (c) { return c.name; }));
    var wrap = A.el("chips"); if (!wrap) return;
    wrap.innerHTML = labels.map(function (l) {
      var on = l === state.cat;
      return '<button class="chip-btn ' + (on ? "is-active" : "") + '" data-cat="' + A.esc(l) + '">' + A.esc(l) + "</button>";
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
    var g = A.el("grid"); if (!g) return;
    var cnt = A.el("count");
    if (!ALL.length) {
      if (cnt) cnt.textContent = "";
      g.innerHTML = '<div class="empty-state"><p>Our product catalogue will appear here once products are published from the admin panel.</p><p style="margin-top:8px"><a class="btn btn--outline" href="quote.html">Request a quote instead →</a></p></div>';
      return;
    }
    var list = filtered();
    if (cnt) cnt.textContent = list.length + " product" + (list.length === 1 ? "" : "s");
    if (!list.length) { g.innerHTML = '<div class="empty-state">No products match your search.</div>'; return; }
    g.innerHTML = list.map(card).join("");
    wireAdd(g);
  }

  function card(p) {
    var img = A.imgUrl(p.image_url);
    var imgEl = img
      ? '<div class="img"><img src="' + A.esc(img) + '" alt="' + A.esc(p.name) + '" loading="lazy"></div>'
      : '<div class="img"><span class="ph">No photo</span></div>';
    var added = A.inCart(p.name);
    return '<article class="product-card">' + imgEl +
      '<div class="body">' +
      '<span class="cat">' + A.esc(p.category) + "</span>" +
      "<h3>" + A.esc(p.name) + "</h3>" +
      '<span class="sub">' + A.esc(p.sub_category || "") + (p.brand ? " · " + A.esc(p.brand) : "") + "</span>" +
      (p.description ? '<p class="desc">' + A.esc(p.description) + "</p>" : "") +
      '<button class="btn btn--sm ' + (added ? "btn--blue" : "btn--outline") + ' add-btn" data-name="' + A.esc(p.name) + '" data-cat="' + A.esc(p.category) + '">' + (added ? "Added ✓" : "Add to quote") + "</button>" +
      "</div></article>";
  }
  function wireAdd(root) {
    root.querySelectorAll("[data-name]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        A.addToCart({ name: btn.getAttribute("data-name"), category: btn.getAttribute("data-cat") });
        btn.className = "btn btn--sm btn--blue add-btn";
        btn.textContent = "Added ✓";
        A.toast("Added to your quote request");
      });
    });
  }

  var qEl = A.el("q");
  if (qEl) {
    var h; qEl.addEventListener("input", function () {
      state.q = qEl.value; clearTimeout(h); h = setTimeout(renderGrid, 120);
    });
  }

  Promise.all([loadCats(), loadProducts()]).then(function () {
    renderChips(); renderGrid();
  });
})();
