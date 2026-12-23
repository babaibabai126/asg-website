/* Calibration demo: how a tilted line of sight shifts a staff reading.
   error (mm) = distance x tan(tilt) */
(function () {
  var PX = 1.5, TRUE_MM = 1500;            // drawing scale, reading of a true instrument
  function staff() {
    var out = '<rect x="-52" y="-900" width="104" height="1800" fill="#fff"/>';
    for (var dm = 10; dm < 20; dm++) {
      var base = (TRUE_MM - dm * 100) * PX, col = dm % 2 ? "#d3290f" : "#07212e", s = 10 * PX, y = function (n) { return base - s * n; };
      out += '<g fill="' + col + '"><rect x="-52" y="' + y(5) + '" width="14" height="' + s * 5 + '"/>';
      [1, 3, 5].forEach(function (n) { out += '<rect x="-52" y="' + y(n) + '" width="44" height="' + s + '"/>'; });
      [6, 8, 10].forEach(function (n) { out += '<rect x="-8" y="' + y(n) + '" width="26" height="' + s + '"/>'; });
      out += '<text x="48" y="' + (base - 6) + '" text-anchor="end" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="54">' + dm + "</text></g>";
    }
    return out;
  }
  document.querySelectorAll("[data-drift]").forEach(function (root, i) {
    var id = "drift" + i;
    root.className = "drift";
    root.innerHTML = '<svg viewBox="-170 -170 340 340" role="img" aria-label="View through the eyepiece of a level: cross-hair on a levelling staff">' +
      '<defs><clipPath id="' + id + '"><circle r="148"/></clipPath>' +
      '<linearGradient id="' + id + 'b" x2="0" y2="1"><stop stop-color="#c9dbe2"/><stop offset=".45" stop-color="#e6ebe6"/><stop offset=".6" stop-color="#9aa58c"/><stop offset="1" stop-color="#4f5a45"/></linearGradient>' +
      '<radialGradient id="' + id + 'v"><stop offset=".62" stop-opacity="0"/><stop offset=".9" stop-opacity=".45"/><stop offset="1" stop-opacity=".95"/></radialGradient>' +
      '<linearGradient id="' + id + 'r" x2="1" y2="1"><stop stop-color="#5c6a72"/><stop offset=".4" stop-color="#0c1216"/><stop offset=".7" stop-color="#0c1216"/><stop offset="1" stop-color="#46535a"/></linearGradient>' +
      '<linearGradient id="' + id + 's"><stop stop-opacity=".28"/><stop offset=".18" stop-opacity="0"/><stop offset=".8" stop-opacity="0"/><stop offset="1" stop-opacity=".34"/></linearGradient>' +
      '<filter id="' + id + 'f" x="-20%" width="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>' +
      '<circle r="169" fill="url(#' + id + 'r)"/><circle r="154" fill="#05090b"/>' +
      '<g clip-path="url(#' + id + ')"><rect x="-150" y="-150" width="300" height="300" fill="url(#' + id + 'b)"/>' +
      '<g filter="url(#' + id + 'f)" opacity=".75"><path d="M-160 34q24-52 60-20t52-6V60H-160Z" fill="#5d6f55"/><path d="M60 40V-34h42V-8h58V44Z" fill="#8f9698"/><rect x="118" y="-60" width="16" height="60" fill="#7b8385"/></g>' +
      '<g data-staff>' + staff() + '<rect x="-52" y="-900" width="104" height="1800" fill="url(#' + id + 's)"/><path d="M-74 0H74" stroke="#009fe3" stroke-width="5"/></g>' +
      '<path d="M-150 0H150M0-150V150M-26-62H26M-26 62H26" stroke="#07212e" stroke-width="1.6"/><circle r="149" fill="url(#' + id + 'v)"/></g></svg>' +
      '<div><output></output><p class="note">error in the reading</p>' +
      '<label for="' + id + 't">Tilt <b data-t></b></label><input id="' + id + 't" type="range" min="0" max="60" value="30">' +
      '<label for="' + id + 'd">Distance to staff <b data-d></b></label><input id="' + id + 'd" type="range" min="10" max="100" step="5" value="60">' +
      '<p class="note">The blue line is the true reading, 1.500 m. The cross-hair shows <b data-r></b>.</p></div>';
    var t = root.querySelector("#" + id + "t"), d = root.querySelector("#" + id + "d");
    function set(sel, v) { root.querySelector(sel).textContent = v; }
    function draw() {
      var mm = d.value * 1000 * Math.tan(t.value / 3600 * Math.PI / 180);
      root.querySelector("[data-staff]").setAttribute("transform", "translate(0 " + (mm * PX).toFixed(1) + ")");
      set("output", mm.toFixed(1) + " mm");
      set("[data-t]", t.value + " arc-seconds"); set("[data-d]", d.value + " m");
      set("[data-r]", ((TRUE_MM + mm) / 1000).toFixed(3) + " m");
    }
    t.addEventListener("input", draw); d.addEventListener("input", draw); draw();
  });
})();
