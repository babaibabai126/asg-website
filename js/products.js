/* Catalogue: search, category filter, product detail. State lives in the URL. */
(function () {
  var A = window.ASG;
  var url = new URLSearchParams(location.search);
  var cat = url.get("cat") || "", query = url.get("q") || "";   // cat is a slug
  var products = [], cats = [];
  var input = A.el("q"), grid = A.el("grid"), dialog = A.el("detail");
  input.value = query;

  function catName() {
    var c = cats.filter(function (c) { return c.slug === cat || c.name === cat; })[0];
    return c ? c.name : "";
  }
  function matches() {
    var words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter(function (p) {
      var text = [p.name, p.brand, p.sub_category, p.category, p.description].join(" ").toLowerCase();
      return words.every(function (w) { return text.indexOf(w) !== -1; });
    });
  }
  function render() {
    var found = matches(), name = catName();
    var list = name ? found.filter(function (p) { return p.category === name; }) : found;
    var button = function (slug, label, n) {
      return '<button type="button" data-slug="' + A.esc(slug) + '" aria-pressed="' + (label === (name || "All products")) + '">' + A.esc(label) + " <small>" + n + "</small></button>";
    };
    var box = A.el("cats"), left = box.scrollLeft;
    box.innerHTML = button("", "All products", found.length) + cats.map(function (c) {
      return button(c.slug, c.name, found.filter(function (p) { return p.category === c.name; }).length);
    }).join("");
    box.scrollLeft = left;
    A.el("heading").textContent = name || "All products";
    A.el("count").textContent = list.length + (list.length === 1 ? " product" : " products") + (query ? ' for "' + query + '"' : "");
    grid.innerHTML = list.map(A.productCard).join("") ||
      '<div class="empty"><h3>Nothing matches</h3><p>We may still be able to get it. Tell us the model.</p>' +
      '<button type="button" class="btn line" data-clear>Clear search</button> <a class="btn" href="quote.html">Ask for it</a></div>';
  }
  function save() {
    var u = new URLSearchParams();
    if (cat) u.set("cat", cat);
    if (query) u.set("q", query);
    history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
  }

  A.el("cats").addEventListener("click", function (e) {
    var b = e.target.closest("[data-slug]"); if (!b) return;
    cat = b.getAttribute("data-slug"); save(); render();
    var on = A.el("cats").querySelector("[aria-pressed=true]");
    on.focus({ preventScroll: true });
    if (grid.getBoundingClientRect().top < 0) A.el("heading").scrollIntoView();
  });
  input.addEventListener("input", function () { query = input.value.trim(); save(); render(); });
  grid.addEventListener("click", function (e) {
    if (e.target.closest("[data-clear]")) { cat = query = input.value = ""; save(); render(); return; }
    var a = e.target.closest("[data-open]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); open(a.getAttribute("data-open"));
  });

  function open(id) {
    var p = products.filter(function (p) { return String(p.id) === String(id); })[0];
    if (!p) return;
    var ph = A.photos(p), on = A.inCart(p.name);
    var row = function (k, v) { return v ? "<dt>" + k + "</dt><dd>" + A.esc(v) + "</dd>" : ""; };
    dialog.innerHTML = '<div class="detail"><div class="shot"><div class="pic">' + A.pictureHtml(p) + "</div>" +
      (ph.length > 1 ? '<div class="thumbs">' + ph.map(function (u, i) {
        return '<button type="button" data-src="' + A.esc(u) + '" aria-label="Photo ' + (i + 1) + '" aria-pressed="' + !i + '"><img src="' + A.esc(u) + '" alt=""></button>';
      }).join("") + "</div>" : "") +
      '</div><div class="info"><h2 id="dTitle">' + A.esc(p.name) + "</h2><p>" + A.esc(p.description) + "</p><dl>" +
      row("Category", p.category) + row("Type", p.sub_category) + row("Brand", p.brand) + "</dl>" +
      '<button type="button" class="add' + (on ? " on" : "") + '" data-add="' + A.esc(p.name) + '" data-cat="' + A.esc(p.category) + '" aria-pressed="' + on + '">' + (on ? "In your quote" : "Add to quote") + "</button>" +
      '<a class="btn red" href="tel:+918910888750">Call about this item</a></div></div>' +
      '<button type="button" class="x" aria-label="Close" data-close><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button>';
    dialog.showModal();
  }
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target.closest("[data-close]")) { dialog.close(); return; }
    var t = e.target.closest("[data-src]"); if (!t) return;
    dialog.querySelector(".shot .pic img").src = t.getAttribute("data-src");
    dialog.querySelectorAll("[data-src]").forEach(function (n) { n.setAttribute("aria-pressed", n === t); });
  });

  // show the built-in list at once, then swap in the database rows
  cats = window.ASG_CONFIG.fallbackCategories; products = window.ASG_CONFIG.fallbackProducts; render();
  Promise.all([A.fetchCategories(), A.fetchProducts()]).then(function (r) {
    cats = r[0]; products = r[1]; render();
    if (url.get("item")) open(url.get("item"));
  });
})();
