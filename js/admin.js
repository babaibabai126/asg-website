/* =====================================================================
   A S Geosolutions — admin panel SPA (v2 design system)
   Auth-gated with Supabase Auth. Views: dashboard, products (CRUD with
   image upload/delete + primary selection), quote enquiries, messages.
   ===================================================================== */
(function () {
  var A = window.ASG, CFG = window.ASG_CONFIG, BUCKET = CFG.storageBucket;

  // ---- icon path library (currentColor strokes) ----
  var P = {
    dash: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
    products: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
    quotes: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6",
    messages: "M3 5h18v12H8l-5 4zM8 9h8M8 13h5",
    plus: "M12 5v14M5 12h14",
    edit: "M4 20h4L18 10l-4-4L4 16zM14 6l4 4",
    trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 100 6 3 3 0 000-6z",
    eyeOff: "M3 3l18 18M10.6 10.6a3 3 0 004.2 4.2M9.9 4.2A10 10 0 0112 4c6 0 10 7 10 7a18 18 0 01-3 3.6M6.1 6.1A18 18 0 002 12s4 7 10 7a10 10 0 003.3-.5",
    phone: "M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.1-8.7A2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.3 1.8.6 2.6a2 2 0 01-.4 2.1L8.1 9.9a16 16 0 006 6l1.5-1.2a2 2 0 012.1-.4c.8.3 1.7.5 2.6.6a2 2 0 011.7 2z",
    mail: "M2 4h20v16H2zM2 6l10 7L22 6",
    upload: "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16",
    image: "M3 3h18v18H3zM8.5 8.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM21 15l-5-5L5 21",
    check: "M5 12l5 5 9-10",
    reply: "M9 17l-5-5 5-5M4 12h11a5 5 0 015 5v2",
    search: "M11 11a7 7 0 100-7 7 7 0 000 7zM20 20l-4-4"
  };
  function svg(d, w) {
    w = w || 20;
    return '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"></path></svg>';
  }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return A.esc(s); }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso), now = new Date();
    if (d.toDateString() === now.toDateString()) return "Today, " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  }
  function initials(email) {
    if (!email) return "AS";
    var base = email.split("@")[0], parts = base.split(/[._\-]+/).filter(Boolean);
    return (parts.length >= 2 ? (parts[0][0] + parts[1][0]) : base.slice(0, 2)).toUpperCase();
  }
  // derive storage path from a public storage URL (for deletion)
  function pathFromUrl(url) {
    if (!url || !CFG.supabaseUrl) return null;
    var prefix = CFG.supabaseUrl + "/storage/v1/object/public/" + BUCKET + "/";
    if (url.indexOf(prefix) === 0) return url.slice(prefix.length);
    return null;
  }
  // best-effort delete of one image from storage
  function removeImage(url) {
    var path = pathFromUrl(url);
    if (!path || !window.sbReady()) return;
    window.sb.storage.from(BUCKET).remove([path]).then(function () { /* ignore */ });
  }

  /* ---------- Auth ---------- */
  function ensureConfigured() {
    if (!window.sbReady()) {
      el("loginView").style.display = "";
      el("appView").style.display = "none";
      el("loginMsg").innerHTML = '<div class="form-msg err">Supabase is not configured yet. Open <b>js/config.js</b> and paste your project URL and anon key, then reload.</div>';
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
    el("userEmail").textContent = user.email;
    // inject nav icons
    ["dash","products","quotes","messages"].forEach(function (v) {
      var btn = document.querySelector('.aside-nav button[data-view="' + v + '"]');
      if (btn && !btn.querySelector("svg")) btn.insertAdjacentHTML("afterbegin", svg(P[v], 20));
    });
    updateBadges();
    var start = (location.hash.replace("#", "") || "dash");
    if (["dash", "products", "quotes", "messages"].indexOf(start) === -1) start = "dash";
    setView(start);
  }
  function showLogin() {
    el("loginView").style.display = "";
    el("appView").style.display = "none";
  }
  function updateBadges() {
    if (!window.sbReady()) return;
    window.sb.from("quote_requests").select("id", { count: "exact", head: true }).eq("status", "New").then(function (r) {
      var n = r.count || 0; var b = el("badgeQuotes");
      b.textContent = n; b.style.display = n ? "" : "none";
    });
    window.sb.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_read", false).then(function (r) {
      var n = r.count || 0; var b = el("badgeMsgs");
      b.textContent = n; b.style.display = n ? "" : "none";
    });
  }

  function init() {
    if (!ensureConfigured()) return;
    var lf = el("loginForm");
    lf.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = el("le").value.trim(), pw = el("lp").value;
      if (!email || !pw) { el("loginMsg").innerHTML = '<div class="form-msg err">Enter your email and password.</div>'; return; }
      var btn = el("loginBtn"); btn.disabled = true; btn.textContent = "Signing in…";
      window.sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
        btn.disabled = false; btn.textContent = "Sign in";
        if (r.error) el("loginMsg").innerHTML = '<div class="form-msg err">' + esc(r.error.message) + "</div>";
      });
    });
    el("signOut").addEventListener("click", function () {
      window.sb.auth.signOut().then(function () { showLogin(); el("loginMsg").innerHTML = ""; });
    });
    document.querySelectorAll(".aside-nav button[data-view]").forEach(function (n) {
      n.addEventListener("click", function () { setView(n.getAttribute("data-view")); closeAside(); });
    });
    // mobile aside
    el("menuToggle").addEventListener("click", function () { openAside(); });
    el("asideBackdrop").addEventListener("click", closeAside);
    // modal close handlers
    document.addEventListener("click", function (e) {
      if (e.target.closest("[data-pm-close]")) closePModal();
      if (e.target.closest("[data-em-close]")) closeEModal();
      var pm = el("pModal"); if (pm && pm.classList.contains("open") && e.target === pm) closePModal();
      var em = el("eModal"); if (em && em.classList.contains("open") && e.target === em) closeEModal();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closePModal(); closeEModal(); } });

    window.sb.auth.getSession().then(function (r) { if (r.data && r.data.session) showApp(r.data.session); else showLogin(); });
    window.sb.auth.onAuthStateChange(function (_e, session) { if (session) showApp(session); else showLogin(); });
  }
  function openAside() { el("adminSide").classList.add("open"); el("asideBackdrop").classList.add("open"); }
  function closeAside() { el("adminSide").classList.remove("open"); el("asideBackdrop").classList.remove("open"); }

  /* ---------- Router ---------- */
  var SUBS = { dash: "Overview of activity", products: "Add, edit and organise your catalogue", quotes: "Enquiries from the quote form", messages: "Messages from the contact form" };
  function setView(name) {
    if (["dash", "products", "quotes", "messages"].indexOf(name) === -1) name = "dash";
    location.hash = name;
    document.querySelectorAll(".aside-nav button[data-view]").forEach(function (n) {
      n.classList.toggle("is-active", n.getAttribute("data-view") === name);
    });
    el("viewTitle").textContent = name.charAt(0).toUpperCase() + name.slice(1);
    el("viewSub").textContent = SUBS[name];
    var ta = el("topActions"); ta.innerHTML = "";
    if (name === "products") ta.innerHTML = '<button class="btn btn--blue" id="addProd">' + svg(P.plus, 18) + 'Add product</button>';
    if (name === "dash") ta.innerHTML = '<a class="btn btn--outline" href="#products" data-view="products">Manage products</a>';
    var add = el("addProd"); if (add) add.addEventListener("click", function () { openProductModal(null); });
    ta.querySelectorAll("[data-view]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); setView(a.getAttribute("data-view")); }); });
    var main = el("adminMain");
    main.innerHTML = '<div class="empty">Loading…</div>';
    if (name === "dash") renderDash();
    else if (name === "products") renderProducts();
    else if (name === "quotes") renderQuotes();
    else if (name === "messages") renderMessages();
  }

  /* ---------- Dashboard ---------- */
  function renderDash() {
    var main = el("adminMain");
    main.innerHTML =
      '<div class="dash-stats" id="stats"></div>' +
      '<div class="data-card"><div style="padding:18px 20px;display:flex;align-items:center;justify-content:space-between">' +
      '<h2 style="font-size:18px">Recent quote enquiries</h2>' +
      '<a href="#quotes" data-view="quotes" style="font-size:14px;font-weight:600;color:var(--brand)">View all →</a></div>' +
      '<div id="recentQuotes"></div></div>';
    main.querySelectorAll("[data-view]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); setView(a.getAttribute("data-view")); }); });

    var s = { products: 0, live: 0, cats: 0, newQuotes: 0, unread: 0, totalQuotes: 0, totalMsgs: 0 };
    Promise.all([
      window.sb.from("products").select("id,is_visible", { count: "exact" }),
      window.sb.from("categories").select("id", { count: "exact" }),
      window.sb.from("quote_requests").select("id", { count: "exact" }).eq("status", "New"),
      window.sb.from("contact_messages").select("id", { count: "exact" }).eq("is_read", false),
      window.sb.from("quote_requests").select("id", { count: "exact", head: true }),
      window.sb.from("contact_messages").select("id", { count: "exact", head: true })
    ]).then(function (rs) {
      var prods = rs[0];
      s.products = prods.count || 0; s.live = (prods.data || []).filter(function (p) { return p.is_visible; }).length;
      s.cats = rs[1].count || 0; s.newQuotes = rs[2].count || 0; s.unread = rs[3].count || 0;
      s.totalQuotes = rs[4].count || 0; s.totalMsgs = rs[5].count || 0;
      var cards = [
        { lbl: "New quote enquiries", v: s.newQuotes, ico: "ico--amber", path: P.quotes, view: "quotes", trend: s.totalQuotes + " total" },
        { lbl: "Unread messages", v: s.unread, ico: "ico--blue", path: P.messages, view: "messages", trend: s.totalMsgs + " total" },
        { lbl: "Products", v: s.products, ico: "ico--teal", path: P.products, view: "products", trend: s.live + " live on site" },
        { lbl: "Categories", v: s.cats, ico: "ico--ink", path: P.dash, view: "products", trend: "Live on site" }
      ];
      el("stats").innerHTML = cards.map(function (c) {
        return '<button class="dstat" data-view="' + c.view + '" style="text-align:left;cursor:pointer;border:1px solid var(--line)">' +
          '<span class="ico ' + c.ico + '">' + svg(c.path, 22) + '</span>' +
          '<span class="n">' + c.v + '</span><span class="l">' + esc(c.lbl) + '</span>' +
          '<span class="trend">' + esc(c.trend) + '</span></button>';
      }).join("");
      el("stats").querySelectorAll("[data-view]").forEach(function (b) { b.addEventListener("click", function () { setView(b.getAttribute("data-view")); }); });
    });
    // recent quotes
    window.sb.from("quote_requests").select("*").order("created_at", { ascending: false }).limit(5)
      .then(function (r) {
        var rq = el("recentQuotes");
        if (r.error || !(r.data || []).length) { rq.innerHTML = '<div class="empty"><p>No quote enquiries yet.</p></div>'; return; }
        rq.innerHTML = '<div class="data-table-wrap" style="overflow-x:auto"><table class="data-table"><tbody>' + quoteTable(r.data, true) + "</tbody></table></div>";
        wireQuoteRow(rq);
      });
  }

  /* ---------- Products ---------- */
  var prodState = { q: "", cat: "All", cats: [] }, ALLP = [];
  function renderProducts() {
    var main = el("adminMain");
    main.innerHTML =
      '<div class="admin-toolbar">' +
      '<div class="search-input">' + svg(P.search, 18) + '<input id="ps" type="search" placeholder="Search by name, brand or category…"></div>' +
      '<select id="pc" class="chip" style="padding:11px 14px"><option>All categories</option></select>' +
      '<button class="btn btn--blue" id="addProd2">' + svg(P.plus, 18) + 'Add product</button></div>' +
      '<div class="data-card"><div class="data-table-wrap" style="overflow-x:auto">' +
      '<table class="data-table"><thead><tr>' +
      '<th>Product</th><th>Category</th><th>Brand</th><th>Status</th><th style="text-align:right">Actions</th>' +
      '</tr></thead><tbody id="pbody"></tbody></table></div></div>';
    el("addProd2").addEventListener("click", function () { openProductModal(null); });
    el("ps").addEventListener("input", function () { prodState.q = el("ps").value; renderPlist(); });
    el("pc").addEventListener("change", function () { prodState.cat = el("pc").selectedIndex ? el("pc").value : "All"; renderPlist(); });
    window.sb.from("categories").select("name").order("sort_order").then(function (r) {
      prodState.cats = (r.data || []).map(function (c) { return c.name; });
      el("pc").innerHTML = '<option>All categories</option>' + prodState.cats.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
      loadAllProducts();
    });
  }
  function loadAllProducts() {
    window.sb.from("products").select("*").order("sort_order").order("created_at", { ascending: false })
      .then(function (r) {
        if (r.error) { el("pbody").innerHTML = '<tr><td colspan="5"><div class="form-msg err">' + esc(r.error.message) + '</div></td></tr>'; return; }
        ALLP = r.data || []; renderPlist();
      });
  }
  function renderPlist() {
    var q = prodState.q.toLowerCase();
    var list = ALLP.filter(function (p) {
      if (prodState.cat !== "All" && p.category !== prodState.cat) return false;
      if (!q) return true;
      return [p.name, p.brand, p.sub_category, p.category].filter(Boolean).join(" ").toLowerCase().indexOf(q) !== -1;
    });
    var body = el("pbody");
    if (!list.length) { body.innerHTML = '<tr><td colspan="5"><div class="empty">' + svg(P.image, 48) + '<p>No products yet. Click <b>Add product</b> to create your first.</p></div></td></tr>'; return; }
    body.innerHTML = list.map(function (p) {
      var pic = A.picture(p), img = pic.kind === "photo" ? pic.src : "";
      var thumb = img ? '<img class="tbl-thumb" src="' + esc(img) + '" alt="">' : '<span class="tbl-thumb-ph">' + svg(P.image, 22) + '</span>';
      var vis = p.is_visible ? '<span class="pill pill--visible">Visible</span>' : '<span class="pill pill--hidden">Hidden</span>';
      return '<tr>' +
        '<td data-label="Product"><div style="display:flex;gap:12px;align-items:center">' + thumb + '<div><div class="pname">' + esc(p.name) + '</div>' + (p.sub_category ? '<div class="psub">' + esc(p.sub_category) + '</div>' : '') + '</div></div></td>' +
        '<td data-label="Category">' + esc(p.category) + '</td>' +
        '<td data-label="Brand">' + esc(p.brand || "—") + '</td>' +
        '<td data-label="Status">' + vis + '</td>' +
        '<td data-label="" style="text-align:right"><div class="row-actions" style="justify-content:flex-end">' +
        '<button class="icon-btn" data-toggle="' + p.id + '" aria-label="Toggle visibility" title="' + (p.is_visible ? "Hide" : "Show") + '">' + svg(p.is_visible ? P.eye : P.eyeOff, 17) + '</button>' +
        '<button class="icon-btn" data-edit="' + p.id + '" aria-label="Edit" title="Edit">' + svg(P.edit, 17) + '</button>' +
        '<button class="icon-btn icon-btn--danger" data-del="' + p.id + '" aria-label="Delete" title="Delete">' + svg(P.trash, 17) + '</button>' +
        '</div></td></tr>';
    }).join("");
    body.querySelectorAll("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { var p = ALLP.find(function (x) { return x.id === +b.getAttribute("data-edit"); }); if (p) openProductModal(p); }); });
    body.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = +b.getAttribute("data-toggle"), p = ALLP.find(function (x) { return x.id === id; });
        if (!p) return;
        window.sb.from("products").update({ is_visible: !p.is_visible, updated_at: new Date().toISOString() }).eq("id", id)
          .then(function (r) { if (r.error) { A.toast("Could not update"); return; } p.is_visible = !p.is_visible; renderPlist(); A.toast(p.is_visible ? "Now visible on site" : "Hidden from site"); });
      });
    });
    body.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = +b.getAttribute("data-del"), p = ALLP.find(function (x) { return x.id === id; });
        if (!p) return;
        if (!confirm("Delete \"" + p.name + "\"? This also removes its photos. This cannot be undone.")) return;
        window.sb.from("products").delete().eq("id", id).then(function (r) {
          if (r.error) { A.toast("Could not delete: " + r.error.message); return; }
          // best-effort remove its images from storage
          (p.images || []).forEach(removeImage); if (p.image_url) removeImage(p.image_url);
          ALLP = ALLP.filter(function (x) { return x.id !== id; });
          A.toast("Product deleted"); renderPlist();
        });
      });
    });
  }

  /* ---------- Product modal (add / edit + images) ---------- */
  var editImages = [], editId = null, visOn = true;
  function openProductModal(prod) {
    editId = prod ? prod.id : null;
    editImages = []; visOn = prod ? !!prod.is_visible : true;
    el("pModalTitle").textContent = prod ? "Edit product" : "Add product";
    var catOpts = CFG.fallbackCategories.map(function (c) { return "<option>" + esc(c.name) + "</option>"; }).join("");
    el("pModalBody").innerHTML =
      '<form id="pform" novalidate><div class="form-grid">' +
      '<div class="field full"><label for="pn">Product name <span class="req">*</span></label><input id="pn" type="text" placeholder="e.g. Sokkia B40A" required></div>' +
      '<div class="field"><label for="pcat">Category <span class="req">*</span></label><select id="pcat">' + catOpts + '</select></div>' +
      '<div class="field"><label for="pbrand">Brand</label><input id="pbrand" type="text" placeholder="e.g. Sokkia"></div>' +
      '<div class="field full"><label for="psub">Sub category</label><input id="psub" type="text" placeholder="e.g. Automatic Level"></div>' +
      '<div class="field full"><label for="pdesc">Description</label><textarea id="pdesc" placeholder="Short description shown on the product card"></textarea></div>' +
      '</div>' +
      '<div style="margin-top:18px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
      '<span style="font-family:var(--ff-display);font-weight:600;font-size:14px">Photos</span>' +
      '<span class="form-note">First image is the cover · click a photo to make it cover</span></div>' +
      '<div class="img-drop" id="imgDrop">' + svg(P.upload, 24).replace("<svg ", "<svg style=\"margin:0 auto;display:block\" ") +
      '<div style="margin-top:12px"><b>Click to upload</b> or drag &amp; drop</div><p>PNG, JPG or WEBP · max 4 MB</p></div>' +
      '<input type="file" id="photoInput" accept="image/*" multiple style="display:none">' +
      '<div class="img-thumbs" id="imgThumbs"></div></div>' +
      '<div id="pformMsg" style="margin-top:14px"></div></form>';
    el("pModalFoot").innerHTML =
      '<button class="btn btn--outline" type="button" data-pm-close>Cancel</button>' +
      '<button class="btn btn--blue" type="button" id="pSave">' + svg(P.check, 18) + 'Save product</button>';

    // wire drop zone + file input
    var drop = el("imgDrop"), input = el("photoInput");
    drop.addEventListener("click", function () { input.click(); });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("drag"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("drag"); });
    drop.addEventListener("drop", function (e) {
      e.preventDefault(); drop.classList.remove("drag");
      if (e.dataTransfer && e.dataTransfer.files) uploadFiles(e.dataTransfer.files);
    });
    input.addEventListener("change", function () { uploadFiles(input.files); input.value = ""; });
    el("pSave").addEventListener("click", saveProduct);

    renderThumbs();
    if (!prod) { openPModal(); return; }
    // load existing product
    el("pn").value = prod.name || "";
    el("pcat").value = prod.category || "";
    el("pbrand").value = prod.brand || "";
    el("psub").value = prod.sub_category || "";
    el("pdesc").value = prod.description || "";
    editImages = Array.isArray(prod.images) ? prod.images.slice() : (prod.image_url ? [prod.image_url] : []);
    renderThumbs();
    openPModal();
  }
  function renderThumbs() {
    var box = el("imgThumbs"); if (!box) return;
    box.innerHTML = editImages.map(function (url, i) {
      return '<div class="img-thumb" data-set="' + i + '" title="Click to make cover">' +
        '<img src="' + esc(A.imgUrl(url)) + '" alt="">' +
        (i === 0 ? '<span class="primary-tag">Cover</span>' : '') +
        '<button type="button" class="rm" data-rm="' + i + '" aria-label="Remove photo">' + svg("M5 5l14 14M19 5L5 19", 13) + '</button></div>';
    }).join("");
    box.querySelectorAll("[data-rm]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var i = +b.getAttribute("data-rm");
        removeImage(editImages[i]);      // best-effort storage delete
        editImages.splice(i, 1); renderThumbs();
      });
    });
    box.querySelectorAll("[data-set]").forEach(function (t) {
      t.addEventListener("click", function () {
        var i = +t.getAttribute("data-set");
        if (i === 0) return;
        var m = editImages.splice(i, 1)[0]; editImages.unshift(m); renderThumbs();
      });
    });
  }
  function uploadFiles(files) {
    var arr = Array.prototype.slice.call(files || []);
    if (!arr.length) return;
    var ok = arr.filter(function (f) { return /^image\//.test(f.type) && f.size <= 4 * 1024 * 1024; });
    if (ok.length !== arr.length) A.toast("Some files skipped — images only, max 4 MB");
    if (!ok.length) return;
    var done = 0;
    ok.forEach(function (f) {
      var ext = (f.name.split(".").pop() || "jpg").toLowerCase();
      var path = "products/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
      window.sb.storage.from(BUCKET).upload(path, f, { upsert: false }).then(function (r) {
        if (r.error) { A.toast("Upload failed: " + r.error.message); }
        else { editImages.push(CFG.supabaseUrl + "/storage/v1/object/public/" + BUCKET + "/" + ((r.data && r.data.path) || path)); renderThumbs(); }
        if (++done === ok.length) A.toast(ok.length + " photo(s) added");
      });
    });
  }
  function saveProduct() {
    var name = el("pn").value.trim(), cat = el("pcat").value;
    if (!name || !cat) { el("pformMsg").innerHTML = '<div class="form-msg err">Product name and category are required.</div>'; return; }
    var row = {
      name: name, category: cat,
      sub_category: el("psub").value.trim() || null,
      brand: el("pbrand").value.trim() || null,
      description: el("pdesc").value.trim() || null,
      images: editImages, image_url: editImages[0] || null,
      is_visible: visOn, updated_at: new Date().toISOString()
    };
    var btn = el("pSave"); btn.disabled = true; btn.textContent = "Saving…";
    var op = editId ? window.sb.from("products").update(row).eq("id", editId) : window.sb.from("products").insert(Object.assign({ sort_order: 0 }, row));
    op.then(function (r) {
      btn.disabled = false; btn.innerHTML = svg(P.check, 18) + "Save product";
      if (r.error) { el("pformMsg").innerHTML = '<div class="form-msg err">' + esc(r.error.message) + "</div>"; return; }
      A.toast(editId ? "Product updated" : "Product added");
      closePModal(); loadAllProducts(); updateBadges();
    });
  }
  function openPModal() { var m = el("pModal"); m.classList.add("open"); m.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
  function closePModal() { var m = el("pModal"); m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }

  /* ---------- Quote enquiries ---------- */
  var qState = { f: "All" };
  function renderQuotes() {
    var main = el("adminMain");
    main.innerHTML =
      '<div class="admin-toolbar"><div class="chip-row" id="qchips"></div></div>' +
      '<div class="data-card"><div class="data-table-wrap" style="overflow-x:auto">' +
      '<table class="data-table"><thead><tr><th>Customer</th><th>Items</th><th>Contact</th><th>Status</th><th>Date</th><th style="text-align:right">Actions</th></tr></thead>' +
      '<tbody id="qbody"></tbody></table></div></div>';
    el("qchips").innerHTML = ["All", "New", "Replied", "Closed"].map(function (l) {
      return '<button class="chip ' + (l === qState.f ? "is-active" : "") + '" data-f="' + l + '">' + l + "</button>";
    }).join("");
    el("qchips").querySelectorAll("[data-f]").forEach(function (b) {
      b.addEventListener("click", function () { qState.f = b.getAttribute("data-f"); renderQuotes(); });
    });
    window.sb.from("quote_requests").select("*").order("created_at", { ascending: false }).then(function (r) {
      var body = el("qbody");
      if (r.error) { body.innerHTML = '<tr><td colspan="6"><div class="form-msg err">' + esc(r.error.message) + "</div></td></tr>"; return; }
      var list = r.data || [];
      if (qState.f !== "All") list = list.filter(function (q) { return q.status === qState.f; });
      if (!list.length) { body.innerHTML = '<tr><td colspan="6"><div class="empty"><p>No quote enquiries ' + (qState.f === "All" ? "yet" : "in this filter") + '.</p></div></td></tr>'; return; }
      body.innerHTML = quoteTable(list, false);
      wireQuoteRow(body);
    });
  }
  function quoteTable(list, mini) {
    return list.map(function (q) {
      var stMap = { "New": "pill--new", "Replied": "pill--contacted", "Closed": "pill--closed" };
      var items = (q.items || []);
      var itemTxt = items.length ? items.map(function (i) { return i.name + (i.qty > 1 ? " ×" + i.qty : ""); }).join(", ") : (q.notes ? "—" : "—");
      if (itemTxt === "—" && q.notes) itemTxt = q.notes.slice(0, 40);
      var cols =
        '<td data-label="Customer"><div class="pname">' + esc(q.name) + '</div>' + (q.company ? '<div class="psub">' + esc(q.company) + '</div>' : '') + '</td>' +
        '<td data-label="Items">' + esc(itemTxt) + '</td>' +
        '<td data-label="Contact"><div class="psub">' + esc(q.phone) + '</div>' + (q.email ? '<div class="psub">' + esc(q.email) + '</div>' : '') + '</td>' +
        '<td data-label="Status"><span class="pill ' + (stMap[q.status] || "pill--new") + '">' + esc(q.status) + '</span></td>' +
        '<td data-label="Date">' + esc(fmtDate(q.created_at)) + '</td>';
      var actions = '<td data-label="" style="text-align:right"><div class="row-actions" style="justify-content:flex-end">' +
        '<a class="icon-btn" href="tel:' + esc(q.phone) + '" aria-label="Call" title="Call">' + svg(P.phone, 17) + '</a>' +
        '<button class="icon-btn" data-qview="' + q.id + '" aria-label="View" title="View details">' + svg(P.eye, 17) + '</button></div></td>';
      return '<tr>' + cols + (mini ? '' : '') + (mini ? actions : actions) + '</tr>';
    }).join("");
  }
  function wireQuoteRow(root) {
    root.querySelectorAll("[data-qview]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = +b.getAttribute("data-qview");
        window.sb.from("quote_requests").select("*").eq("id", id).single().then(function (r) {
          if (r.data) openEnquiryModal(r.data, "quote");
        });
      });
    });
  }

  /* ---------- Messages ---------- */
  function renderMessages() {
    var main = el("adminMain");
    main.innerHTML =
      '<div class="data-card"><div class="data-table-wrap" style="overflow-x:auto">' +
      '<table class="data-table"><thead><tr><th>From</th><th>Message</th><th>Contact</th><th>Status</th><th>Date</th><th style="text-align:right">Actions</th></tr></thead>' +
      '<tbody id="mbody"></tbody></table></div></div>';
    window.sb.from("contact_messages").select("*").order("created_at", { ascending: false }).then(function (r) {
      var body = el("mbody");
      if (r.error) { body.innerHTML = '<tr><td colspan="6"><div class="form-msg err">' + esc(r.error.message) + "</div></td></tr>"; return; }
      var list = r.data || [];
      if (!list.length) { body.innerHTML = '<tr><td colspan="6"><div class="empty">' + svg(P.messages, 48) + '<p>No messages yet.</p></div></td></tr>'; return; }
      body.innerHTML = list.map(function (m) {
        var pill = m.is_read ? '<span class="pill pill--read">Read</span>' : '<span class="pill pill--new">New</span>';
        var preview = (m.message || "").slice(0, 60) + ((m.message || "").length > 60 ? "…" : "");
        return '<tr>' +
          '<td data-label="From"><div class="pname">' + esc(m.name) + '</div></td>' +
          '<td data-label="Message" style="max-width:280px"><span class="psub" style="color:var(--slate-600)">' + esc(preview) + '</span></td>' +
          '<td data-label="Contact"><div class="psub">' + esc(m.phone || "—") + '</div>' + (m.email ? '<div class="psub">' + esc(m.email) + '</div>' : '') + '</td>' +
          '<td data-label="Status">' + pill + '</td>' +
          '<td data-label="Date">' + esc(fmtDate(m.created_at)) + '</td>' +
          '<td data-label="" style="text-align:right"><div class="row-actions" style="justify-content:flex-end">' +
          '<a class="icon-btn" href="mailto:' + esc(m.email || "") + '" aria-label="Reply" title="Reply">' + svg(P.reply, 17) + '</a>' +
          '<button class="icon-btn" data-mview="' + m.id + '" aria-label="View" title="View">' + svg(P.eye, 17) + '</button>' +
          '<button class="icon-btn icon-btn--danger" data-mdel="' + m.id + '" aria-label="Delete" title="Delete">' + svg(P.trash, 17) + '</button></div></td></tr>';
      }).join("");
      body.querySelectorAll("[data-mview]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = +b.getAttribute("data-mview");
          window.sb.from("contact_messages").select("*").eq("id", id).single().then(function (r) {
            if (r.data) { openEnquiryModal(r.data, "message"); if (!r.data.is_read) markRead(r.data.id); }
          });
        });
      });
      body.querySelectorAll("[data-mdel]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (!confirm("Delete this message?")) return;
          window.sb.from("contact_messages").delete().eq("id", +b.getAttribute("data-mdel")).then(function () { A.toast("Deleted"); renderMessages(); updateBadges(); });
        });
      });
    });
  }
  function markRead(id) {
    window.sb.from("contact_messages").update({ is_read: true }).eq("id", id).then(function () { updateBadges(); });
  }

  /* ---------- Enquiry detail modal ---------- */
  function openEnquiryModal(row, kind) {
    var title = el("eModalTitle"), body = el("eModalBody"), foot = el("eModalFoot");
    title.textContent = kind === "quote" ? "Quote enquiry" : "Message";
    if (kind === "quote") {
      var items = (row.items || []);
      var itemTags = items.length ? '<div class="item-tags">' + items.map(function (i) {
        return '<span class="item-tag">' + esc(i.name + (i.qty > 1 ? " ×" + i.qty : "")) + "</span>";
      }).join("") + "</div>" : '<p class="form-note">No items selected.</p>';
      var next = row.status === "New" ? "Replied" : (row.status === "Replied" ? "Closed" : "New");
      body.innerHTML = '<div class="enquiry-detail">' +
        '<dl class="dl"><dt>Name</dt><dd>' + esc(row.name) + '</dd>' +
        (row.company ? '<dt>Company</dt><dd>' + esc(row.company) + '</dd>' : '') +
        '<dt>Phone</dt><dd><a href="tel:' + esc(row.phone) + '">' + esc(row.phone) + '</a></dd>' +
        (row.email ? '<dt>Email</dt><dd><a href="mailto:' + esc(row.email) + '">' + esc(row.email) + '</a></dd>' : '') +
        '<dt>Status</dt><dd><span class="pill pill--' + ({New:"new",Replied:"contacted",Closed:"closed"}[row.status]||"new") + '">' + esc(row.status) + '</span></dd>' +
        '<dt>Received</dt><dd>' + esc(fmtDate(row.created_at)) + '</dd></dl>' +
        '<div><span class="form-note" style="display:block;margin-bottom:8px">Requested items</span>' + itemTags + '</div>' +
        (row.notes ? '<div><span class="form-note" style="display:block;margin-bottom:8px">Notes</span><div class="msg-box">' + esc(row.notes) + "</div></div>" : "") +
        "</div>";
      foot.innerHTML = '<a class="btn btn--blue" href="tel:' + esc(row.phone) + '">' + svg(P.phone, 18) + 'Call customer</a>' +
        '<button class="btn btn--outline" type="button" data-em-close>Close</button>' +
        '<button class="btn btn--amber" type="button" data-status="' + row.id + '" data-next="' + next + '">Mark as ' + next.toLowerCase() + "</button>";
      var sb2 = foot.querySelector("[data-status]");
      if (sb2) sb2.addEventListener("click", function () {
        var nx = sb2.getAttribute("data-next");
        window.sb.from("quote_requests").update({ status: nx }).eq("id", +sb2.getAttribute("data-status")).then(function (r) {
          if (r.error) { A.toast("Could not update"); return; }
          A.toast("Marked as " + nx); closeEModal(); updateBadges(); if (location.hash === "#quotes") renderQuotes(); else renderQuotes();
        });
      });
    } else {
      body.innerHTML = '<div class="enquiry-detail">' +
        '<dl class="dl"><dt>Name</dt><dd>' + esc(row.name) + '</dd>' +
        (row.phone ? '<dt>Phone</dt><dd><a href="tel:' + esc(row.phone) + '">' + esc(row.phone) + '</a></dd>' : '') +
        (row.email ? '<dt>Email</dt><dd><a href="mailto:' + esc(row.email) + '">' + esc(row.email) + '</a></dd>' : '') +
        '<dt>Status</dt><dd><span class="pill ' + (row.is_read ? "pill--read" : "pill--new") + '">' + (row.is_read ? "Read" : "New") + '</span></dd>' +
        '<dt>Received</dt><dd>' + esc(fmtDate(row.created_at)) + '</dd></dl>' +
        '<div><span class="form-note" style="display:block;margin-bottom:8px">Message</span><div class="msg-box">' + esc(row.message) + "</div></div></div>";
      foot.innerHTML = '<a class="btn btn--blue" href="mailto:' + esc(row.email || "") + '">' + svg(P.reply, 18) + 'Reply</a>' +
        '<button class="btn btn--outline" type="button" data-em-close>Close</button>' +
        (row.is_read ? '' : '<button class="btn btn--amber" type="button" data-read="' + row.id + '">Mark as read</button>');
      var rb = foot.querySelector("[data-read]");
      if (rb) rb.addEventListener("click", function () { markRead(+rb.getAttribute("data-read")); closeEModal(); renderMessages(); });
    }
    var m = el("eModal"); m.classList.add("open"); m.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden";
  }
  function closeEModal() { var m = el("eModal"); m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }

  // boot
  document.addEventListener("DOMContentLoaded", init);
})();
