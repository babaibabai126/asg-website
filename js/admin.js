/* =====================================================================
   A S Geosolutions — admin panel SPA
   Auth-gated with Supabase Auth. Views: dashboard, products, product
   edit (add/update + image upload), quote requests, contact messages.
   ===================================================================== */
(function () {
  var A = window.ASG;
  var CFG = window.ASG_CONFIG;
  var BUCKET = CFG.storageBucket;

  var ICONS = {
    dash: "M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z",
    products: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
    quotes: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6",
    messages: "M3 5h18v12H8l-5 4z",
    plus: "M12 5v14M5 12h14",
    back: "M15 5l-7 7 7 7",
    check: "M5 12l5 5 9-10",
    phone: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z",
    mail: "M3 6h18v12H3zM3 7l9 7 9-7",
    edit: "M4 20h4L18 10l-4-4L4 16zM14 6l4 4",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"
  };
  function svg(d, stroke, w) {
    stroke = stroke || "#fff"; w = w || 22;
    return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="' + stroke +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"></path></svg>';
  }
  function el(id) { return document.getElementById(id); }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso), now = new Date();
    var sameDay = d.toDateString() === now.toDateString();
    var yest = new Date(now); yest.setDate(now.getDate() - 1);
    if (sameDay) return "Today, " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === yest.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  }
  function initials(email) {
    if (!email) return "AS";
    var base = email.split("@")[0];
    var parts = base.split(/[._\-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return base.slice(0, 2).toUpperCase();
  }

  /* ---------- Auth ---------- */
  function ensureConfigured() {
    if (!window.sbReady()) {
      el("loginView").style.display = "";
      el("appView").style.display = "none";
      var m = el("loginMsg");
      m.innerHTML = '<div class="form-msg err">Supabase is not configured yet. Open <b>js/config.js</b> and paste your project URL and anon key, then reload.</div>';
      return false;
    }
    return true;
  }

  function showApp(session) {
    var user = session && session.user;
    if (!user) { showLogin(); return; }
    el("loginView").style.display = "none";
    el("appView").style.display = "";
    el("avatar").textContent = initials(user.email);
    // inject nav icons
    document.querySelectorAll(".admin-side .nav[data-view] .ico, .admin-tabs a[data-view] .ico").forEach(function (s) {
      var v = s.closest("[data-view]").getAttribute("data-view");
      s.innerHTML = svg(ICONS[v] || ICONS.dash, "");
    });
    var start = location.hash.replace("#", "") || "dash";
    if (["dash", "products", "quotes", "messages"].indexOf(start) === -1) start = "dash";
    setView(start);
  }
  function showLogin() {
    el("loginView").style.display = "";
    el("appView").style.display = "none";
  }

  function init() {
    if (!ensureConfigured()) return;
    // wire login
    var lf = el("loginForm");
    lf.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = el("le").value.trim(), pw = el("lp").value;
      if (!email || !pw) { el("loginMsg").innerHTML = '<div class="form-msg err">Enter your email and password.</div>'; return; }
      var btn = el("loginBtn"); btn.disabled = true; btn.textContent = "Signing in…";
      window.sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        btn.disabled = false; btn.textContent = "Sign in";
        if (r.error) el("loginMsg").innerHTML = '<div class="form-msg err">' + A.esc(r.error.message) + "</div>";
      });
    });
    // sign out
    document.querySelectorAll("[id=signOut], [id=avatar]").forEach(function (n) {
      n.addEventListener("click", function (e) {
        e.preventDefault();
        window.sb.auth.signOut().then(function () { showLogin(); el("loginMsg").innerHTML = ""; });
      });
    });
    // nav clicks
    document.querySelectorAll("[data-view]").forEach(function (n) {
      n.addEventListener("click", function (e) {
        e.preventDefault();
        setView(n.getAttribute("data-view"));
      });
    });
    // session
    window.sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) showApp(r.data.session); else showLogin();
    });
    window.sb.auth.onAuthStateChange(function (_e, session) {
      if (session) showApp(session); else showLogin();
    });
  }

  /* ---------- Router ---------- */
  function setView(name) {
    var allowed = ["dash", "products", "quotes", "messages", "product-edit"];
    if (allowed.indexOf(name) === -1) name = "dash";
    location.hash = name === "product-edit" ? "products" : name;
    document.querySelectorAll("[data-view]").forEach(function (n) {
      n.classList.toggle("active", n.getAttribute("data-view") === (name === "product-edit" ? "products" : name));
    });
    var titles = { dash: "Dashboard", products: "Products", quotes: "Quote requests", messages: "Messages", "product-edit": "Product" };
    el("viewTitle").textContent = titles[name];
    var main = el("adminMain");
    main.innerHTML = '<div class="empty-state">Loading…</div>';
    if (name === "dash") renderDash();
    else if (name === "products") renderProducts();
    else if (name === "quotes") renderQuotes();
    else if (name === "messages") renderMessages();
    else if (name === "product-edit") renderProductEdit(currentEditId);
  }

  /* ---------- Dashboard ---------- */
  function renderDash() {
    var main = el("adminMain");
    main.innerHTML =
      '<div class="stat-grid" id="stats"></div>' +
      '<a class="btn btn--blue" id="goAdd" href="#" style="align-self:flex-start">' + svg(ICONS.plus, "#fff", 20) + "Add product</a>" +
      '<section style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;align-items:center;justify-content:space-between">' +
      '<h2 style="font-size:18px;font-weight:600">New quote requests</h2>' +
      '<a href="#quotes" data-view="quotes" style="font-size:14px;font-weight:600;color:var(--blue)">View all</a></div>' +
      '<div id="recentQuotes" style="display:flex;flex-direction:column;gap:10px"></div></section>';
    el("goAdd").addEventListener("click", function (e) { e.preventDefault(); currentEditId = null; setView("product-edit"); });
    el("goAdd").querySelector("svg").outerHTML = svg(ICONS.plus, "#fff", 20);

    // counts
    var s = { products: 0, live: 0, cats: 0, newQuotes: 0, unread: 0 };
    Promise.all([
      window.sb.from("products").select("id,is_visible", { count: "exact" }),
      window.sb.from("categories").select("id", { count: "exact" }),
      window.sb.from("quote_requests").select("id", { count: "exact" }).eq("status", "New"),
      window.sb.from("contact_messages").select("id", { count: "exact" }).eq("is_read", false)
    ]).then(function (rs) {
      var prods = rs[0];
      s.products = prods.count || 0;
      s.live = (prods.data || []).filter(function (p) { return p.is_visible; }).length;
      s.cats = rs[1].count || 0;
      s.newQuotes = rs[2].count || 0;
      s.unread = rs[3].count || 0;
      var stats = [
        { lbl: "New quote requests", v: s.newQuotes, note: "Needs reply", color: "#9A4A00", href: "quotes" },
        { lbl: "Unread messages", v: s.unread, note: "From contact form", color: "#4A5F6E", href: "messages" },
        { lbl: "Products", v: s.products, note: s.live + " live on site", color: "#4A5F6E", href: "products" },
        { lbl: "Categories", v: s.cats, note: "Live on site", color: "#0A6B3A", href: "products" }
      ];
      el("stats").innerHTML = stats.map(function (x) {
        return '<a class="stat-card" href="#" data-view="' + x.href + '"><span class="lbl">' + A.esc(x.lbl) + "</span>" +
          '<span class="v">' + x.v + "</span>" +
          '<span class="note" style="color:' + x.color + '">' + A.esc(x.note) + "</span></a>";
      }).join("");
      el("stats").querySelectorAll("[data-view]").forEach(function (n) {
        n.addEventListener("click", function (e) { e.preventDefault(); setView(n.getAttribute("data-view")); });
      });
    });
    // recent quotes
    window.sb.from("quote_requests").select("*").order("created_at", { ascending: false }).limit(4)
      .then(function (r) {
        var rq = el("recentQuotes");
        if (r.error || !(r.data || []).length) { rq.innerHTML = '<p class="form-note">No quote requests yet.</p>'; return; }
        rq.innerHTML = r.data.map(quoteRow).join("");
      });
  }

  function quoteRow(q) {
    var stMap = { "New": "badge--new", "Replied": "badge--replied", "Closed": "badge--closed" };
    var what = (q.items || []).map(function (i) { return i.name + (i.qty > 1 ? " × " + i.qty : ""); }).join(", ");
    if (q.notes) what += (what ? " · " : "") + q.notes;
    return '<article class="quote-card"><div class="top"><div><h2>' + A.esc(q.name) + "</h2>" +
      '<span class="when">' + A.esc(fmtDate(q.created_at)) + "</span></div>" +
      '<span class="badge ' + (stMap[q.status] || "badge--new") + '">' + A.esc(q.status) + "</span></div>" +
      '<p>' + A.esc(what || "—") + "</p>" +
      '<div class="row"><a class="btn btn--blue btn--sm" href="tel:' + A.esc(q.phone) + '">' + svg(ICONS.phone, "#fff", 18) + "Call</a>" +
      '<a class="btn btn--ghost btn--sm" href="#quotes" data-view="quotes">Open</a></div></article>';
  }

  /* ---------- Products list ---------- */
  var prodState = { q: "", cat: "All categories", cats: [] };
  function renderProducts() {
    var main = el("adminMain");
    main.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<h2 style="font-size:18px;font-weight:600">Products</h2>' +
      '<button class="btn btn--yellow btn--sm" id="addProd">' + svg(ICONS.plus, "#0B2536", 18) + "Add product</button></div>" +
      '<div class="admin-search-row">' +
      '<input id="ps" type="search" placeholder="Search products">' +
      '<select id="pc"><option>All categories</option></select></div>' +
      '<p class="form-note" id="pcnt"></p>' +
      '<div class="admin-product-list" id="plist"></div>';
    el("addProd").addEventListener("click", function () { currentEditId = null; setView("product-edit"); });
    el("addProd").querySelector("svg").outerHTML = svg(ICONS.plus, "#0B2536", 18);
    el("ps").addEventListener("input", function () { prodState.q = el("ps").value; renderPlist(); });
    el("pc").addEventListener("change", function () { prodState.cat = el("pc").value; renderPlist(); });

    // load categories for the filter dropdown
    window.sb.from("categories").select("name").order("sort_order").then(function (r) {
      prodState.cats = (r.data || []).map(function (c) { return c.name; });
      el("pc").innerHTML = '<option>All categories</option>' + prodState.cats.map(function (c) {
        return "<option>" + A.esc(c) + "</option>";
      }).join("");
      loadAllProducts();
    });
  }
  var ALLP = [];
  function loadAllProducts() {
    window.sb.from("products").select("*").order("sort_order").order("created_at", { ascending: false })
      .then(function (r) {
        if (r.error) { el("plist").innerHTML = '<p class="form-msg err">' + A.esc(r.error.message) + "</p>"; return; }
        ALLP = r.data || [];
        renderPlist();
      });
  }
  function renderPlist() {
    var q = prodState.q.toLowerCase();
    var list = ALLP.filter(function (p) {
      if (prodState.cat !== "All categories" && p.category !== prodState.cat) return false;
      if (!q) return true;
      return [p.name, p.brand, p.sub_category, p.category].filter(Boolean).join(" ").toLowerCase().indexOf(q) !== -1;
    });
    var live = list.filter(function (p) { return p.is_visible; }).length;
    el("pcnt").textContent = list.length + " shown · " + live + " live on website";
    var box = el("plist");
    if (!list.length) { box.innerHTML = '<p class="form-note">No products found.</p>'; return; }
    box.innerHTML = list.map(function (p) {
      var img = A.imgUrl(p.image_url);
      var imgEl = img ? '<div class="img"><img src="' + A.esc(img) + '" alt=""></div>' : '<div class="img"></div>';
      return '<div class="admin-product-row">' + imgEl +
        '<a class="meta" href="#" data-edit="' + p.id + '"><span class="nm">' + A.esc(p.name) + "</span>" +
        '<span class="ct">' + A.esc(p.category) + (p.sub_category ? " · " + A.esc(p.sub_category) : "") + "</span></a>" +
        '<button class="switch" role="switch" aria-checked="' + (p.is_visible ? "true" : "false") + '" data-toggle="' + p.id + '" aria-label="Show on website">' +
        '<span class="track"></span><span class="knob"></span></button>' +
        '<button class="btn btn--ghost btn--sm" data-del="' + p.id + '" aria-label="Delete">' + svg(ICONS.trash, "#4A5F6E", 18) + "</button></div>";
    }).join("");
    box.querySelectorAll("[data-edit]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); currentEditId = +a.getAttribute("data-edit"); setView("product-edit"); });
    });
    box.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = +b.getAttribute("data-toggle");
        var on = b.getAttribute("aria-checked") === "true";
        window.sb.from("products").update({ is_visible: !on, updated_at: new Date().toISOString() }).eq("id", id)
          .then(function (r) {
            if (r.error) { A.toast("Could not update"); return; }
            b.setAttribute("aria-checked", !on ? "true" : "false");
            var p = ALLP.find(function (x) { return x.id === id; }); if (p) p.is_visible = !on;
            renderPlist();
          });
      });
    });
    box.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = +b.getAttribute("data-del");
        var p = ALLP.find(function (x) { return x.id === id; });
        if (!confirm("Delete “" + (p ? p.name : "this product") + "”? This cannot be undone.")) return;
        window.sb.from("products").delete().eq("id", id).then(function (r) {
          if (r.error) { A.toast("Could not delete: " + r.error.message); return; }
          ALLP = ALLP.filter(function (x) { return x.id !== id; });
          A.toast("Product deleted"); renderPlist();
        });
      });
    });
  }

  /* ---------- Product edit (add / update) ---------- */
  var currentEditId = null;
  var editImages = [];
  function renderProductEdit(id) {
    var main = el("adminMain");
    editImages = [];
    var isNew = !id;
    el("viewTitle").textContent = isNew ? "Add product" : "Edit product";
    var catOpts = CFG.fallbackCategories.map(function (c) { return "<option>" + A.esc(c.name) + "</option>"; }).join("");
    main.innerHTML =
      '<a class="btn btn--ghost btn--sm" href="#" id="backBtn" style="align-self:flex-start">' + svg(ICONS.back, "#0B2536", 20) + "Back to products</a>" +
      '<form class="admin-form" id="pform" novalidate>' +
      '<div class="field"><label for="pn">Product name</label><input id="pn" type="text" placeholder="e.g. Sokkia B40A" required></div>' +
      '<div class="field"><label for="pcat">Category</label><select id="pcat">' + catOpts + "</select></div>" +
      '<div class="field"><label for="psub">Sub category</label><input id="psub" type="text" placeholder="e.g. Automatic Level"></div>' +
      '<div class="field"><label for="pbrand">Brand</label><input id="pbrand" type="text" placeholder="e.g. Sokkia"></div>' +
      '<div class="field"><label for="pdesc">Description</label><textarea id="pdesc"></textarea></div>' +
      '<div><span style="font-size:14px;font-weight:600">Photos</span>' +
      '<div class="photo-grid" id="photoGrid" style="margin-top:8px"></div>' +
      '<input type="file" id="photoInput" accept="image/*" style="display:none"></div>' +
      '<div class="toggle-row"><div class="ti"><span class="t">Show on website</span><span class="s">Visible in the Products page</span></div>' +
      '<button class="switch" type="button" id="visSwitch" role="switch" aria-checked="true"><span class="track"></span><span class="knob"></span></button></div>' +
      '<div id="pformMsg"></div>' +
      '<div class="admin-footer-bar">' +
      '<button class="btn btn--ghost" type="button" id="cancelBtn">Cancel</button>' +
      '<button class="btn btn--blue" type="submit" style="flex:2">Save product</button></div>' +
      "</form>";
    el("backBtn").querySelector("svg").outerHTML = svg(ICONS.back, "#0B2536", 20);

    // visibility switch
    var visOn = true;
    var vs = el("visSwitch");
    vs.addEventListener("click", function () { visOn = !visOn; vs.setAttribute("aria-checked", visOn ? "true" : "false"); });

    // photo upload
    el("photoInput").addEventListener("change", handleUpload);
    function renderPhotos() {
      var g = el("photoGrid");
      var slots = editImages.map(function (url, i) {
        return '<div class="photo-slot"><img src="' + A.esc(url) + '" alt=""><button type="button" class="rm" data-rm="' + i + '" aria-label="Remove">×</button></div>';
      }).join("");
      g.innerHTML = slots + '<button class="upload-btn" type="button" id="uploadBtn">+ Upload</button>';
      g.querySelector("#uploadBtn").addEventListener("click", function () { el("photoInput").click(); });
      g.querySelectorAll("[data-rm]").forEach(function (b) {
        b.addEventListener("click", function () { editImages.splice(+b.getAttribute("data-rm"), 1); renderPhotos(); });
      });
    }
    function handleUpload() {
      var f = el("photoInput").files[0]; if (!f) return;
      if (f.size > 4 * 1024 * 1024) { A.toast("Image too large (max 4 MB)"); return; }
      var ext = (f.name.split(".").pop() || "jpg").toLowerCase();
      var path = "products/" + (Date.now()) + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
      window.sb.storage.from(BUCKET).upload(path, f, { upsert: false }).then(function (r) {
        if (r.error) { A.toast("Upload failed: " + r.error.message); return; }
        var pub = CFG.supabaseUrl + "/storage/v1/object/public/" + BUCKET + "/" + path;
        editImages.push(pub);
        el("photoInput").value = "";
        renderPhotos();
      });
    }

    // cancel / back
    el("cancelBtn").addEventListener("click", function () { currentEditId = null; setView("products"); });
    el("backBtn").addEventListener("click", function (e) { e.preventDefault(); currentEditId = null; setView("products"); });

    // save (attached for both new and existing products)
    el("pform").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = el("pn").value.trim();
      var cat = el("pcat").value;
      if (!name || !cat) { el("pformMsg").innerHTML = '<div class="form-msg err">Product name and category are required.</div>'; return; }
      var row = {
        name: name,
        category: cat,
        sub_category: el("psub").value.trim() || null,
        brand: el("pbrand").value.trim() || null,
        description: el("pdesc").value.trim() || null,
        images: editImages,
        image_url: editImages[0] || null,
        is_visible: visOn,
        updated_at: new Date().toISOString()
      };
      var btn = el("pform").querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Saving…";
      var op;
      if (isNew) {
        row.sort_order = 0;
        op = window.sb.from("products").insert(row);
      } else {
        op = window.sb.from("products").update(row).eq("id", id);
      }
      op.then(function (r) {
        btn.disabled = false; btn.textContent = "Save product";
        if (r.error) { el("pformMsg").innerHTML = '<div class="form-msg err">' + A.esc(r.error.message) + "</div>"; return; }
        A.toast(isNew ? "Product added" : "Product saved");
        currentEditId = null; setView("products");
      });
    });
    renderPhotos();
    if (isNew) return;
    // load existing product into the form
    window.sb.from("products").select("*").eq("id", id).single().then(function (r) {
      if (r.error || !r.data) { A.toast("Product not found"); currentEditId = null; setView("products"); return; }
      var p = r.data;
      el("pn").value = p.name || "";
      el("pcat").value = p.category || "";
      el("psub").value = p.sub_category || "";
      el("pbrand").value = p.brand || "";
      el("pdesc").value = p.description || "";
      visOn = !!p.is_visible; vs.setAttribute("aria-checked", visOn ? "true" : "false");
      editImages = Array.isArray(p.images) ? p.images.slice() : (p.image_url ? [p.image_url] : []);
      renderPhotos();
    });
  }

  /* ---------- Quote requests ---------- */
  var qState = { f: "All" };
  function renderQuotes() {
    var main = el("adminMain");
    main.innerHTML =
      '<h2 style="font-size:18px;font-weight:600">Quote requests</h2>' +
      '<div class="chips-row" id="qchips"></div>' +
      '<div id="qlist" style="display:flex;flex-direction:column;gap:12px"></div>';
    el("qchips").innerHTML = ["All", "New", "Replied", "Closed"].map(function (l) {
      return '<button class="chip-btn ' + (l === qState.f ? "is-active" : "") + '" data-f="' + l + '">' + l + "</button>";
    }).join("");
    el("qchips").querySelectorAll("[data-f]").forEach(function (b) {
      b.addEventListener("click", function () { qState.f = b.getAttribute("data-f"); renderQuotes(); });
    });
    window.sb.from("quote_requests").select("*").order("created_at", { ascending: false }).then(function (r) {
      var box = el("qlist");
      if (r.error) { box.innerHTML = '<p class="form-msg err">' + A.esc(r.error.message) + "</p>"; return; }
      var list = r.data || [];
      if (qState.f !== "All") list = list.filter(function (q) { return q.status === qState.f; });
      if (!list.length) { box.innerHTML = '<p class="form-note">No quote requests.</p>'; return; }
      box.innerHTML = list.map(function (q) {
        var stMap = { "New": "badge--new", "Replied": "badge--replied", "Closed": "badge--closed" };
        var items = (q.items || []).map(function (i) { return A.esc(i.name + (i.qty > 1 ? " × " + i.qty : "")); }).join("<br>");
        var detail = (q.company ? A.esc(q.company) + " · " : "") + A.esc(q.phone) + (q.email ? " · " + A.esc(q.email) : "");
        var next = q.status === "New" ? "Replied" : (q.status === "Replied" ? "Closed" : "New");
        return '<article class="quote-card"><div class="top"><div><h2>' + A.esc(q.name) + "</h2>" +
          '<span class="when">' + A.esc(fmtDate(q.created_at)) + "</span></div>" +
          '<span class="badge ' + (stMap[q.status] || "badge--new") + '">' + A.esc(q.status) + "</span></div>" +
          '<p style="font-size:14px">' + (items || "—") + "</p>" +
          (q.notes ? '<p style="font-size:14px;color:var(--muted)">Note: ' + A.esc(q.notes) + "</p>" : "") +
          '<p class="form-note">' + detail + "</p>" +
          '<div class="row"><a class="btn btn--blue btn--sm" href="tel:' + A.esc(q.phone) + '">' + svg(ICONS.phone, "#fff", 18) + "Call</a>" +
          '<button class="btn btn--ghost btn--sm" data-status="' + q.id + '" data-next="' + next + '">Mark as ' + next.toLowerCase() + "</button></div></article>";
      }).join("");
      box.querySelectorAll("[data-status]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-status"), next = b.getAttribute("data-next");
          window.sb.from("quote_requests").update({ status: next }).eq("id", id).then(function (r) {
            if (r.error) { A.toast("Could not update"); return; }
            A.toast("Marked as " + next); renderQuotes();
          });
        });
      });
    });
  }

  /* ---------- Messages ---------- */
  function renderMessages() {
    var main = el("adminMain");
    main.innerHTML =
      '<h2 style="font-size:18px;font-weight:600">Messages</h2>' +
      '<div id="mlist" style="display:flex;flex-direction:column;gap:12px"></div>';
    window.sb.from("contact_messages").select("*").order("created_at", { ascending: false }).then(function (r) {
      var box = el("mlist");
      if (r.error) { box.innerHTML = '<p class="form-msg err">' + A.esc(r.error.message) + "</p>"; return; }
      var list = r.data || [];
      if (!list.length) { box.innerHTML = '<p class="form-note">No messages yet.</p>'; return; }
      box.innerHTML = list.map(function (m) {
        return '<article class="quote-card"><div class="top"><div><h2>' + A.esc(m.name) + "</h2>" +
          '<span class="when">' + A.esc(fmtDate(m.created_at)) + (m.is_read ? " · read" : " · new") + "</span></div>" +
          '<span class="badge ' + (m.is_read ? "badge--closed" : "badge--new") + '">' + (m.is_read ? "Read" : "New") + "</span></div>" +
          '<p>' + A.esc(m.message) + "</p>" +
          '<p class="form-note">' + A.esc(m.phone || "") + (m.email ? " · " + A.esc(m.email) : "") + "</p>" +
          '<div class="row"><a class="btn btn--blue btn--sm" href="mailto:' + A.esc(m.email || "") + '">' + svg(ICONS.mail, "#fff", 18) + "Reply</a>" +
          '<button class="btn btn--ghost btn--sm" data-read="' + m.id + '">Mark read</button>' +
          '<button class="btn btn--ghost btn--sm" data-mdel="' + m.id + '">' + svg(ICONS.trash, "#4A5F6E", 18) + "</button></div></article>";
      }).join("");
      box.querySelectorAll("[data-read]").forEach(function (b) {
        b.addEventListener("click", function () {
          window.sb.from("contact_messages").update({ is_read: true }).eq("id", b.getAttribute("data-read")).then(function () { renderMessages(); });
        });
      });
      box.querySelectorAll("[data-mdel]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (!confirm("Delete this message?")) return;
          window.sb.from("contact_messages").delete().eq("id", b.getAttribute("data-mdel")).then(function () { A.toast("Deleted"); renderMessages(); });
        });
      });
    });
  }

  // boot
  document.addEventListener("DOMContentLoaded", init);
})();
