/* Moving 3D visuals: contour terrain (WebGL), product stage, tripod turntable,
   and the tilt on picture tiles. All of them hold still for visitors who ask
   for reduced motion, and pause when off screen. */
(function () {
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function whileVisible(node, frame) {
    var on = false, raf = 0;
    function loop(t) { raf = 0; if (!on || document.hidden) return; frame(t); raf = requestAnimationFrame(loop); }
    function wake() { if (on && !raf) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; wake(); }).observe(node);
    document.addEventListener("visibilitychange", wake);
  }

  /* ---------- terrain ---------- */
  var VERT = "#version 300 es\nin vec2 p;uniform float t;uniform float a;out float h;out float d;out vec2 w;" +
    "float r(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}" +
    "float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}" +
    "void main(){vec2 q=vec2(p.x*9.,p.y*9.);w=q+vec2(0.,t*.22);" +
    "h=n(w*.42)*1.5+n(w*.95+7.)*.55+n(w*2.1)*.16;h*=.55+.45*smoothstep(0.,4.,abs(q.x)+q.y*.35);" +
    "vec3 v=vec3(q.x,h-2.15,-q.y-1.1);float c=cos(.30),s=sin(.30);v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);v.y-=.95;" +
    "d=-v.z;gl_Position=vec4(v.x*1.5/a,v.y*1.5,-v.z*1.002-.1,-v.z);}";
  var FRAG = "#version 300 es\nprecision highp float;in float h;in float d;in vec2 w;uniform float t;out vec4 o;" +
    "float l(float x,float k){float f=fwidth(x);return 1.-smoothstep(0.,1.,abs(fract(x-.5)-.5)/max(f,1e-4)/k);}" +
    "void main(){float e=h/2.2;vec3 low=vec3(.012,.10,.15),hi=vec3(.0,.42,.62);vec3 c=mix(low,hi,smoothstep(.15,.95,e));" +
    "c+=vec3(.25,.75,.95)*l(h*6.,1.)*.20;c+=vec3(.55,.92,1.)*l(h*6./4.,1.3)*.30;" +
    "float s=abs(w.y-t*.22-mod(t*.9,11.)+.6);c+=vec3(1.,.72,.08)*(exp(-s*26.)*.9+exp(-s*3.)*.12);" +
    "float f=exp(-max(d-2.,0.)*.27);o=vec4(c*f,f*.96);}";
  document.querySelectorAll("canvas[data-terrain]").forEach(function (cv) {
    var gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;                                       // the CSS gradient behind stays
    var pr = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(pr, o);
    });
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var N = window.innerWidth < 700 ? 110 : 190, pts = new Float32Array((N + 1) * (N + 1) * 2), idx = new Uint32Array(N * N * 6), i = 0, x, y;
    for (y = 0; y <= N; y++) for (x = 0; x <= N; x++) { pts[i++] = x / N * 2 - 1; pts[i++] = y / N; }
    for (i = y = 0; y < N; y++) for (x = 0; x < N; x++) { var a = y * (N + 1) + x, b = a + N + 1; idx.set([a, a + 1, b, a + 1, b + 1, b], i); i += 6; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    var T = gl.getUniformLocation(pr, "t"), A = gl.getUniformLocation(pr, "a");
    function draw(ms) {
      var k = Math.min(window.devicePixelRatio || 1, 1.5), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(T, ms / 1000); gl.uniform1f(A, W / H); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    }
    if (still) { draw(5200); new ResizeObserver(function () { draw(5200); }).observe(cv); }
    else whileVisible(cv, draw);
  });

  /* ---------- dragging, shared by the stage and the turntable ---------- */
  function drag(node, move, end) {
    var x = null, moved = 0;
    node.addEventListener("dragstart", function (e) { e.preventDefault(); });
    node.addEventListener("pointerdown", function (e) { if (e.button) return; x = e.clientX; moved = 0; });
    window.addEventListener("pointermove", function (e) {
      if (x === null) return;
      var dx = e.clientX - x; x = e.clientX; moved += Math.abs(dx); move(dx);
    });
    ["pointerup", "pointercancel"].forEach(function (n) {
      window.addEventListener(n, function () { if (x !== null) { x = null; if (end) end(); } });
    });
    node.addEventListener("click", function (e) { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } }, true);
  }

  /* ---------- product stage: photos on a turning ring ---------- */
  document.querySelectorAll("[data-stage]").forEach(function (root) {
    var ring = root.querySelector(".ring"), items = [].slice.call(ring.children), n = items.length;
    var name = root.querySelector("[data-name]"), link = root.querySelector("[data-link]");
    var pos = 0, goal = 0, front = -1, last = 0, held = false, tx = 0, ty = 0, x = 0, y = 0;
    // One product in front, its neighbours small and faint at the edges.
    function paint() {
      var W = ring.clientWidth;
      items.forEach(function (el, i) {
        var d = ((i - pos) % n + n) % n; if (d > n / 2) d -= n;
        var far = Math.abs(d), near = Math.max(0, 1 - far);
        el.style.transform = "translate(-50%,-50%) translateX(" + (d * W * .47) + "px) scale(" + (1 / (1 + far * 1.9)).toFixed(3) + ") rotateY(" + (Math.max(-1, Math.min(1, d)) * -38 + x * 10 * near) + "deg) rotateX(" + (-y * 7 * near) + "deg)";
        el.style.opacity = Math.max(0, 1 - far * .68).toFixed(3); el.style.zIndex = 100 - Math.round(far * 10);
        el.style.visibility = far > 1.45 ? "hidden" : "visible";
      });
      var f = ((Math.round(pos) % n) + n) % n;
      if (f !== front) {
        front = f; name.textContent = items[f].getAttribute("data-title"); link.href = items[f].getAttribute("href");
        items.forEach(function (el, i) { el.tabIndex = i === f ? 0 : -1; el.setAttribute("aria-hidden", i !== f); });
      }
    }
    function step(d) { goal = Math.round(goal) + d; last = performance.now(); if (still) { pos = goal; paint(); } }
    root.querySelector("[data-prev]").addEventListener("click", function () { step(-1); });
    root.querySelector("[data-next]").addEventListener("click", function () { step(1); });
    items.forEach(function (el, i) {       // a click on a product at the back brings it forward
      el.addEventListener("click", function (e) {
        if (i === front) return;
        e.preventDefault(); var d = ((i - front) % n + n) % n; step(d > n / 2 ? d - n : d);
      });
    });
    drag(ring, function (dx) { held = true; goal -= dx / ring.clientWidth * 2.4; if (still) { pos = goal; paint(); } }, function () { held = false; step(0); });
    root.addEventListener("pointermove", function (e) { var b = root.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width * 2 - 1; ty = (e.clientY - b.top) / b.height * 2 - 1; });
    var over = false;
    ["pointerenter", "focusin"].forEach(function (k) { root.addEventListener(k, function (e) { over = e.pointerType !== "touch"; }); });
    ["pointerleave", "focusout"].forEach(function (k) { root.addEventListener(k, function () { over = false; tx = ty = 0; last = performance.now(); }); });
    paint(); new ResizeObserver(paint).observe(ring);
    if (still) return;
    whileVisible(root, function (t) {
      if (!last) last = t;
      if (!held && !over && t - last > 3600) step(1);
      pos += (goal - pos) * .075; x += (tx - x) * .06; y += (ty - y) * .06; paint();
    });
  });

  /* ---------- tripod turntable: 20 frames cover 120 degrees, and a
     three-legged tripod repeats every 120, so they loop into a full turn ---------- */
  document.querySelectorAll("[data-spin]").forEach(function (root) {
    var pic = root.querySelector(".frames"), at = 0, held = false, prev = 0;
    function show() { var f = ((Math.floor(at) % 20) + 20) % 20; pic.style.backgroundPosition = (f % 5) * 25 + "% " + Math.floor(f / 5) * 100 / 3 + "%"; }
    drag(root, function (dx) { held = true; at += dx / 9; show(); }, function () { held = false; });
    root.addEventListener("keydown", function (e) { var d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) { e.preventDefault(); at += d; show(); } });
    show();
    if (!still) whileVisible(root, function (t) { if (!held && document.activeElement !== root) at += Math.min(50, t - prev) * .006; prev = t; show(); });
  });

  /* ---------- tiles tilt toward the pointer ---------- */
  if (!still && window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest(".tile,.card");
      if (el && el.classList.contains("card")) el = el.classList.contains("lead-card") ? null : el.querySelector(".pic");
      document.querySelectorAll(".tilting").forEach(function (o) { if (o !== el) { o.classList.remove("tilting"); o.style.removeProperty("--rx"); o.style.removeProperty("--ry"); } });
      if (!el) return;
      var b = el.getBoundingClientRect(), u = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), v = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      el.classList.add("tilting");
      el.style.setProperty("--ry", ((u - .5) * 14).toFixed(2) + "deg"); el.style.setProperty("--rx", ((.5 - v) * 12).toFixed(2) + "deg");
      el.style.setProperty("--gx", (u * 100).toFixed(0) + "%"); el.style.setProperty("--gy", (v * 100).toFixed(0) + "%");
    }, { passive: true });
  }
})();
