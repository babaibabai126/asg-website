/* Contact + Quote form handling. Submits to Supabase
   (contact_messages / quote_requests) and renders the quote cart lines. */
(function () {
  var A = window.ASG;

  function msg(boxId, text, kind) {
    var b = A.el(boxId); if (!b) return;
    b.innerHTML = text ? '<div class="form-msg ' + (kind || "err") + '">' + A.esc(text) + "</div>" : "";
  }

  /* ---------- Quote page: cart lines ---------- */
  function renderLines() {
    var box = A.el("lines"); if (!box) return;
    var cart = A.getCart();
    if (!cart.length) {
      box.innerHTML = '<p class="form-note" style="padding:14px;border:1px dashed var(--border2);border-radius:12px;background:#F7FAFC">No products added yet. Browse the catalogue and tap “Add to quote”, or just describe what you need below.</p>';
      return;
    }
    box.innerHTML = cart.map(function (l, i) {
      return '<div class="qty-line" data-name="' + A.esc(l.name) + '">' +
        '<div class="info"><span class="nm">' + A.esc(l.name) + "</span>" +
        '<span class="ct">' + A.esc(l.category || "") + "</span></div>" +
        '<div class="qty">' +
        '<button type="button" aria-label="Decrease" data-dec="' + i + '">−</button>' +
        '<span class="v">' + l.qty + "</span>" +
        '<button type="button" aria-label="Increase" data-inc="' + i + '">+</button>' +
        "</div></div>";
    }).join("");
    box.querySelectorAll("[data-dec]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-dec");
        var cart = A.getCart();
        if (cart[i].qty > 1) { cart[i].qty -= 1; A.setQty(cart[i].name, cart[i].qty); }
        else { A.removeFromCart(cart[i].name); }
        renderLines();
      });
    });
    box.querySelectorAll("[data-inc]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-inc");
        var cart = A.getCart();
        cart[i].qty += 1; A.setQty(cart[i].name, cart[i].qty); renderLines();
      });
    });
  }

  /* ---------- Contact form ---------- */
  var cf = A.el("contactForm");
  if (cf) {
    cf.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = cf.querySelector("#n").value.trim();
      var phone = cf.querySelector("#p").value.trim();
      var email = cf.querySelector("#e").value.trim();
      var message = cf.querySelector("#m").value.trim();
      if (!name || !message) { msg("contactMsg", "Please add your name and a message."); return; }
      if (!window.sbReady()) { msg("contactMsg", "This form needs the site backend (Supabase) to be configured. See js/config.js."); return; }
      var btn = cf.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Sending…";
      window.sb.from("contact_messages").insert({ name: name, phone: phone, email: email, message: message })
        .then(function (r) {
          btn.disabled = false; btn.textContent = "Send message";
          if (r.error) { msg("contactMsg", "Could not send: " + r.error.message); return; }
          cf.reset();
          msg("contactMsg", "Thank you — your message has been sent. We will be in touch shortly.", "ok");
        });
    });
  }

  /* ---------- Quote form ---------- */
  var qf = A.el("quoteForm");
  if (qf) {
    renderLines();
    qf.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = qf.querySelector("#n").value.trim();
      var company = qf.querySelector("#c").value.trim();
      var phone = qf.querySelector("#p").value.trim();
      var email = qf.querySelector("#e").value.trim();
      var notes = qf.querySelector("#m").value.trim();
      if (!name || !phone) { msg("quoteMsg", "Please add your name and phone number."); return; }
      if (!window.sbReady()) { msg("quoteMsg", "This form needs the site backend (Supabase) to be configured. See js/config.js."); return; }
      var items = A.getCart();
      var btn = qf.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Sending…";
      window.sb.from("quote_requests").insert({
        name: name, company: company, phone: phone, email: email,
        items: items, notes: notes, status: "New"
      }).then(function (r) {
        btn.disabled = false; btn.textContent = "Send request";
        if (r.error) { msg("quoteMsg", "Could not send: " + r.error.message); return; }
        A.clearCart();
        var qf = A.el("quoteForm"); if (qf) qf.style.display = "none";
        var qs = A.el("quoteSection"); if (qs) qs.style.display = "none";
        var sv = A.el("successView"); if (sv) sv.style.display = "";
      });
    });
  }
})();
