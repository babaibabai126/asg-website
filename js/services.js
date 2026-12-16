/* Services page: instruments serviced grid, how-it-works steps, why-calibrate icons. */
(function () {
  var A = window.ASG;

  var inst = [
    { name: "Autolevel", d: "M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 100 8 4 4 0 000-8z" },
    { name: "Theodolite", d: "M12 3v6M12 9L5 21M12 9v12M12 9l7 12" },
    { name: "Total station (TS)", d: "M4 4h16v10H4zM8 18h8M12 14v4" },
    { name: "Prisms &amp; accessories", d: "M12 3l8 4.5v9L12 21l-8-4.5v-9z" },
    { name: "GPS / GNSS rovers", d: "M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 7a3 3 0 100 6 3 3 0 000-6z" },
    { name: "Other survey instruments", d: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" }
  ];
  var ig = A.el("instGrid");
  if (ig) ig.innerHTML = inst.map(function (i) {
    return '<div class="cat-card reveal"><span class="cat-ico">' + A.icon(i.d, "currentColor", 26) + '</span><h3>' + i.name + '</h3><span class="more">Book service ' + A.ICONS.arrow + '</span></div>';
  }).join("");
  ig && ig.querySelectorAll(".cat-card").forEach(function (c) { c.addEventListener("click", function () { window.location.href = "contact.html"; }); });

  var steps = [
    { n: "1", title: "Bring or send your instrument", text: "Visit our Old China Bazar Street shop, or send the instrument to us by courier." },
    { n: "2", title: "We inspect &amp; quote", text: "We check the instrument and tell you exactly what it needs before any work starts." },
    { n: "3", title: "Service &amp; calibrate", text: "Servicing and calibration carried out, with compensator and axis checks." },
    { n: "4", title: "Collect or return", text: "We let you know when it's ready — collect it or have it sent back to you." }
  ];
  var st = A.el("steps");
  if (st) st.innerHTML = steps.map(function (s) {
    return '<div class="step reveal"><span class="num">' + s.n + '</span><h3>' + s.title + '</h3><p>' + s.text + '</p></div>';
  }).join("");

  function set(id, d) { var n = A.el(id); if (n) n.innerHTML = A.icon(d, "currentColor", 22); }
  set("whyCalib", "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8");
  set("why1", "M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 100 8 4 4 0 000-8z");
  set("why2", "M4 4h16v10H4zM8 18h8M12 14v4");
  set("why3", "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16");
})();
