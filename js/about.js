/* About page: story + what-we-do icons, partner cards and brand chips. */
(function () {
  var A = window.ASG, CO = window.ASG_CONFIG.company;

  function set(id, d) { var n = A.el(id); if (n) n.innerHTML = A.icon(d, "currentColor", 22); }
  set("storyIco1", "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10");
  set("storyIco2", "M14.7 6.3a4 4 0 11-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.3 2.3-2-2 2.3-2.3z");
  set("storyIco3", "M12 3v6M12 9L5 21M12 9v12M12 9l7 12");
  set("wd1", "M3 16V8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8");
  set("wd2", "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8");
  set("wd3", "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10");

  // partner cards (reuse contact-info card styling)
  var initials = function (name) { return (name || "").split(" ").map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); };
  var pg = A.el("partnerGrid");
  if (pg) pg.innerHTML = CO.partners.map(function (p) {
    return '<div class="cinfo"><div class="ico" style="background:linear-gradient(135deg,var(--brand),var(--teal));color:#fff;font-family:var(--ff-display);font-weight:700">' + A.esc(initials(p.name)) + '</div>' +
      '<h3>' + A.esc(p.name) + '</h3>' +
      '<span class="psub" style="font-size:13px;color:var(--slate-500)">' + A.esc(p.role) + '</span>' +
      '<a href="tel:' + A.esc(p.phone) + '">' + A.ICONS.phone + ' ' + A.esc(p.label) + '</a></div>';
  }).join("");

  var bEl = A.el("brands");
  if (bEl) bEl.innerHTML = CO.brands.map(function (b) {
    return '<span class="chip">' + A.esc(b) + '</span>';
  }).join("");
})();
