/* Services page: render instruments serviced grid and how-it-works steps. */
(function () {
  var A = window.ASG;
  var inst = [
    { name: "Autolevel", d: "M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 100 8 4 4 0 000-8z" },
    { name: "Theodolite", d: "M12 3v6M12 9L5 21M12 9v12M12 9l7 12" },
    { name: "Total station (TS)", d: "M4 4h16v10H4zM8 18h8M12 14v4" },
    { name: "Other survey instruments", d: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" }
  ];
  var ig = A.el("instGrid");
  if (ig) ig.innerHTML = inst.map(function (i) {
    return '<div class="cat-card"><span class="ico">' + A.icon(i.d) + "</span><h3>" + A.esc(i.name) + "</h3></div>";
  }).join("");

  var steps = [
    { n: "1", title: "Bring or send your instrument", text: "Visit our Old China Bazar Street shop or send it to us." },
    { n: "2", title: "We inspect it", text: "We check the instrument and tell you what it needs." },
    { n: "3", title: "Service and calibrate", text: "Servicing and calibration of your instrument." },
    { n: "4", title: "Collect it", text: "We let you know when it is ready to collect." }
  ];
  var st = A.el("steps");
  if (st) st.innerHTML = steps.map(function (s) {
    return '<div class="step"><span class="n">' + A.esc(s.n) + "</span><div><h3>" + A.esc(s.title) +
      "</h3><p>" + A.esc(s.text) + "</p></div></div>";
  }).join("");
})();
