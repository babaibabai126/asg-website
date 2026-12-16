/* About page: render the "what we do" list, partner cards and brands. */
(function () {
  var A = window.ASG, CO = window.ASG_CONFIG.company;

  var what = [
    { title: "Import & dealership", text: "Survey instruments, GPS and accessories from leading brands.", d: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" },
    { title: "Servicing & calibration", text: "Autolevel, theodolite and total station servicing and calibration.", d: "M14 6l4-4 4 4-4 4zM2 22l9-9M9 5l10 10-5 5L4 10z" },
    { title: "Accessories & spares", text: "Prisms, poles, tripods, staffs, batteries, chargers and more.", d: "M12 3v6M12 9L5 21M12 9v12M12 9l7 12" }
  ];
  var wl = A.el("whatList");
  if (wl) wl.innerHTML = what.map(function (w) {
    return '<div class="feat"><span class="ico">' + A.icon(w.d) + "</span><div><h3>" + A.esc(w.title) +
      "</h3><p>" + A.esc(w.text) + "</p></div></div>";
  }).join("");

  var pg = A.el("partnerGrid");
  if (pg) pg.innerHTML = CO.partners.map(function (p) {
    return '<div class="partner-card"><h3>' + A.esc(p.name) + "</h3>" +
      '<span class="role">' + A.esc(p.role) + "</span>" +
      '<a href="tel:' + A.esc(p.phone) + '">' + A.esc(p.label) + "</a></div>";
  }).join("");

  var bEl = A.el("brands");
  if (bEl) bEl.innerHTML = CO.brands.map(function (b) {
    return '<span class="chip">' + A.esc(b) + "</span>";
  }).join("");
})();
