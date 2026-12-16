/* Hero carousel: autoplay with progress bar, dots, arrows, swipe,
   pause-on-hover and pause when the tab is hidden. */
(function () {
  var carousel = document.getElementById("heroCarousel");
  if (!carousel) return;
  var track = document.getElementById("carouselTrack");
  var slides = Array.prototype.slice.call(track.querySelectorAll(".slide"));
  var dotsBox = document.getElementById("cDots");
  var progress = document.getElementById("cProgress");
  var prevBtn = document.getElementById("cPrev");
  var nextBtn = document.getElementById("cNext");
  var DURATION = 5500;
  var cur = 0, timer = null, paused = false;

  // build dots
  var dots = slides.map(function (_, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-label", "Go to slide " + (i + 1));
    if (i === 0) b.classList.add("is-active");
    b.addEventListener("click", function () { goTo(i); resume(); });
    dotsBox.appendChild(b);
    return b;
  });

  function restartProgress() {
    if (!progress) return;
    progress.classList.remove("run");
    void progress.offsetWidth; // force reflow so the animation restarts
    progress.classList.add("run");
  }
  function setActive(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, idx) { s.classList.toggle("is-active", idx === cur); });
    dots.forEach(function (d, idx) { d.classList.toggle("is-active", idx === cur); });
  }
  function startTimer() { clearTimeout(timer); timer = setTimeout(function () { if (!paused) next(); }, DURATION); }
  function goTo(i) { setActive(i); restartProgress(); startTimer(); }
  function next() { goTo(cur + 1); }
  function prev() { goTo(cur - 1); }

  function pause() {
    if (paused) return;
    paused = true;
    carousel.classList.add("is-paused");
    clearTimeout(timer);
  }
  function resume() {
    if (!paused) return;
    paused = false;
    carousel.classList.remove("is-paused");
    restartProgress();
    startTimer();
  }

  // arrows
  if (prevBtn) prevBtn.addEventListener("click", function () { prev(); resume(); });
  if (nextBtn) nextBtn.addEventListener("click", function () { next(); resume(); });

  // pause on hover/focus
  carousel.addEventListener("mouseenter", pause);
  carousel.addEventListener("mouseleave", resume);
  carousel.addEventListener("focusin", pause);
  carousel.addEventListener("focusout", resume);

  // pause when tab hidden
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pause(); else resume();
  });

  // swipe
  var sx = 0, sy = 0, tracking = false;
  track.addEventListener("touchstart", function (e) {
    if (!e.touches || !e.touches[0]) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
  }, { passive: true });
  track.addEventListener("touchend", function (e) {
    if (!tracking) return; tracking = false;
    var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prev();
      resume();
    }
  }, { passive: true });

  // keyboard arrows when carousel is hovered/focused
  carousel.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { prev(); resume(); }
    else if (e.key === "ArrowRight") { next(); resume(); }
  });
  carousel.setAttribute("tabindex", "0");

  // boot
  setActive(0);
  restartProgress();
  startTimer();
})();
