/* Home and About: brand links, category tiles, a few catalogue items. */
(function () {
  var A = window.ASG, CFG = window.ASG_CONFIG;

  var brands = A.el("brands");
  if (brands) brands.innerHTML = CFG.company.brands.map(function (b) {
    return '<li><a href="products.html?q=' + encodeURIComponent(b) + '">' + A.esc(b) + "</a></li>";
  }).join("");

  var tiles = A.el("cats"), featured = A.el("featured");
  if (!tiles) return;

  function renderTiles(cats, products) {
    tiles.innerHTML = cats.map(function (c) {
      var n = products.filter(function (p) { return p.category === c.name; }).length;
      return '<a class="tile" href="products.html?cat=' + encodeURIComponent(c.slug) + '">' +
        '<img src="' + window.ASG_CATEGORY_PICTURE(c.name) + '" alt="" loading="lazy" width="1000" height="750"><h3>' + A.esc(c.name) + "</h3>" +
        (n ? "<span>" + n + (n === 1 ? " product" : " products") + "</span>" : "") + "</a>";
    }).join("") + '<a class="tile all" href="products.html"><h3>See everything</h3><span>' + products.length + " products in one list</span></a>";
  }
  // one product per category so the row shows the range, real photos first
  function renderFeatured(products) {
    var seen = {};
    var own = products.filter(function (p) { return A.picture(p).kind === "photo"; });
    featured.innerHTML = own.concat(products).filter(function (p) {
      if (seen[p.category]) return false;
      return (seen[p.category] = true);
    }).slice(0, 8).map(function (p) { return A.productCard(p); }).join("");
  }

  // show the built-in list at once, then swap in the database rows
  renderTiles(CFG.fallbackCategories, CFG.fallbackProducts); renderFeatured(CFG.fallbackProducts);
  Promise.all([A.fetchCategories(), A.fetchProducts()]).then(function (r) {
    renderTiles(r[0], r[1]); renderFeatured(r[1]);
  });
})();
