/* Home page: render brands, product categories and a few featured products. */
(function () {
  var A = window.ASG, CO = window.ASG_CONFIG.company;

  // brands
  var bEl = A.el("brands");
  if (bEl) bEl.innerHTML = CO.brands.map(function (b) {
    return '<span class="chip">' + A.esc(b) + "</span>";
  }).join("");

  // categories grid
  A.fetchCategories().then(function (cats) {
    var g = A.el("catGrid");
    if (!g) return;
    if (!cats.length) cats = window.ASG_CONFIG.fallbackCategories;
    g.innerHTML = cats.map(function (c) {
      return '<a class="cat-card" href="products.html?cat=' + encodeURIComponent(c.name) + '">' +
        '<span class="ico">' + A.icon(c.icon_path || "M12 8a4 4 0 100 8 4 4 0 000-8z") + "</span>" +
        "<h3>" + A.esc(c.name) + "</h3></a>";
    }).join("");
  });

  // featured products (first visible 4)
  A.fetchProducts().then(function (items) {
    var g = A.el("featuredGrid");
    if (!g) return;
    var feat = items.slice(0, 4);
    if (!feat.length) { g.innerHTML = '<p class="empty-state">Our full catalogue will appear here once products are published from the admin panel.</p>'; return; }
    g.innerHTML = feat.map(cardHtml).join("");
    wireCards(g);
  });

  function cardHtml(p) {
    var img = A.imgUrl(p.image_url);
    var imgEl = img
      ? '<div class="img"><img src="' + A.esc(img) + '" alt="' + A.esc(p.name) + '" loading="lazy"></div>'
      : '<div class="img"><span class="ph">No photo</span></div>';
    var added = A.inCart(p.name);
    return '<article class="product-card" data-name="' + A.esc(p.name) + '">' +
      imgEl +
      '<div class="body">' +
      '<span class="cat">' + A.esc(p.category) + "</span>" +
      "<h3>" + A.esc(p.name) + "</h3>" +
      '<span class="sub">' + A.esc(p.sub_category || "") + "</span>" +
      (p.description ? '<p class="desc">' + A.esc(p.description) + "</p>" : "") +
      '<button class="btn btn--sm ' + (added ? "btn--blue" : "btn--outline") + ' add-btn" data-add="' + A.esc(p.name) + '" data-cat="' + A.esc(p.category) + '">' + (added ? "Added ✓" : "Add to quote") + "</button>" +
      "</div></article>";
  }
  function wireCards(root) {
    root.querySelectorAll("[data-add]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        A.addToCart({ name: btn.getAttribute("data-name"), category: btn.getAttribute("data-cat") });
        btn.className = "btn btn--sm btn--blue add-btn";
        btn.textContent = "Added ✓";
        A.toast("Added to your quote request");
      });
    });
  }
})();
