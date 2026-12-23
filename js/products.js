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
  function section(c, list) {
    var max = Math.max.apply(null, [0].concat(list.map(function (p) { var s = A.spec(p); return s ? s.value : 0; })));
    // the large card goes to the first product with a photo of its own
    var lead = list.filter(function (p) { return A.picture(p).kind === "photo"; })[0] || list[0];
    var rest = list.filter(function (p) { return p !== lead; });
    var gap = list.length === 2 ? 2 : (4 - (list.length + 3) % 4) % 4;      // free cells in the last row of four
    return '<section class="group' + (list.length === 2 ? " pair" : "") + '" aria-label="' + A.esc(c.name) + '"><header><h2>' + A.esc(c.name) + "</h2><p>" +
      list.length + (list.length === 1 ? " product" : " products") + '</p></header><div class="grid">' +
      A.productCard(lead, { lead: true, max: max }) + rest.map(function (p) { return A.productCard(p, { max: max }); }).join("") +
      (gap ? '<a class="ask span' + gap + '" href="quote.html"><b>Need a different one?</b><span>Tell us the model and we will check.</span></a>' : "") +
      "</div></section>";
  }
  function render(animate) {
    var found = matches(), name = catName();
    var list = name ? found.filter(function (p) { return p.category === name; }) : found;
    var of = function (c) { return found.filter(function (p) { return p.category === c.name; }); };
    var button = function (slug, label, n, img) {
      return '<button type="button" data-slug="' + A.esc(slug) + '" aria-pressed="' + (label === (name || "Everything")) + '"' + (n ? "" : ' class="nil"') + ">" +
        (img ? '<img src="' + img + '" alt="" width="1000" height="750">' : '<span class="allico" aria-hidden="true"><i></i><i></i><i></i><i></i></span>') +
        "<span>" + A.esc(label) + "</span></button>";
    };
    var box = A.el("cats"), left = box.scrollLeft;
    box.innerHTML = button("", "Everything", found.length) + cats.map(function (c) {
      return button(c.slug, c.name, of(c).length, window.ASG_CATEGORY_PICTURE(c.name));
    }).join("");
    box.scrollLeft = left;
    A.el("count").textContent = list.length + (list.length === 1 ? " product" : " products") + (query ? ' for "' + query + '"' : name ? " in " + name : " in " + cats.length + " categories");
    if (!list.length) {
      grid.innerHTML = '<div class="empty"><h3>Nothing matches</h3><p>We may still be able to get it. Tell us the model.</p>' +
        '<button type="button" class="btn line" data-clear>Clear search</button> <a class="btn" href="quote.html">Ask for it</a></div>';
    } else if (query) {
      grid.innerHTML = '<div class="grid">' + list.map(function (p) { return A.productCard(p); }).join("") + "</div>";
    } else {
      // products in a category the list does not know still show, at the end
      var known = cats.map(function (c) { return c.name; });
      grid.innerHTML = cats.filter(function (c) { return !name || c.name === name; }).concat(name ? [] : [{ name: "More" }]).map(function (c) {
        var l = c.slug ? of(c) : list.filter(function (p) { return known.indexOf(p.category) === -1; });
        return l.length ? section(c, l) : "";
      }).join("");
    }
    grid.classList.remove("enter");
    if (animate) { void grid.offsetWidth; grid.classList.add("enter"); }
  }
  function save() {
    var u = new URLSearchParams();
    if (cat) u.set("cat", cat);
    if (query) u.set("q", query);
    history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
  }

  A.el("cats").addEventListener("click", function (e) {
    var b = e.target.closest("[data-slug]"); if (!b) return;
    cat = b.getAttribute("data-slug"); save(); render(true);
    var on = A.el("cats").querySelector("[aria-pressed=true]");
    on.focus({ preventScroll: true });
    var bar = A.el("rail").offsetHeight + 76, top = grid.getBoundingClientRect().top;
    if (top < bar) window.scrollTo({ top: window.scrollY + top - bar - 24 });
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
    dialog.innerHTML = '<div class="detail"><div class="shot"><div class="pic">' + A.pictureHtml(p) + '<span class="loupe" aria-hidden="true"></span></div>' +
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
  // loupe: a round magnifier with cross-hairs over the photo in the detail view
  dialog.addEventListener("pointermove", function (e) {
    var pic = e.target.closest(".pic"), l = dialog.querySelector(".loupe"); if (!l) return;
    var img = dialog.querySelector(".pic img");
    if (!pic || e.pointerType === "touch" || img.classList.contains("none")) { l.classList.remove("on"); return; }
    var b = pic.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, k = 2.4, r = 85;
    var ratio = img.naturalWidth / img.naturalHeight, w = Math.min(b.width, b.height * ratio), h = w / ratio;
    l.classList.add("on"); l.style.left = x + "px"; l.style.top = y + "px";
    l.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")'; l.style.backgroundSize = w * k + "px " + h * k + "px";
    l.style.backgroundPosition = (r - (x - (b.width - w) / 2) * k) + "px " + (r - (y - (b.height - h) / 2) * k) + "px";
  });
  dialog.addEventListener("pointerleave", function () { var l = dialog.querySelector(".loupe"); if (l) l.classList.remove("on"); });

  Promise.all([A.fetchCategories(), A.fetchProducts()]).then(function (r) {
    cats = r[0]; products = r[1]; render();
    if (url.get("item")) open(url.get("item"));
  });
})();
