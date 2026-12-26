/* =========================================================
   Page behaviour: loader, hero modes, torn edges, reveals, nav.
   ========================================================= */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var S = window.PortfolioScene || { setShape: function () {}, intro: function () {}, current: 0, count: 0 };
  var hasGsap = !!window.gsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  // ---------- torn paper edges (random jagged clip-paths) ----------
  function tornPath(topOnly, amp, seed) {
    var rnd = (function (s) { return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; })(seed);
    var steps = 46, top = [], bot = [];
    for (var i = 0; i <= steps; i++) {
      var x = (i / steps) * 100 + (i && i < steps ? (rnd() - 0.5) * 1.6 : 0);
      top.push(x.toFixed(2) + "% " + (rnd() * amp).toFixed(1) + "px");
      bot.push(x.toFixed(2) + "% calc(100% - " + (rnd() * amp).toFixed(1) + "px)");
    }
    var pts = top.concat(topOnly ? ["100% 100%", "0% 100%"] : bot.reverse());
    return "polygon(" + pts.join(",") + ")";
  }
  $$(".band, .foot").forEach(function (wrap, k) {
    var topOnly = wrap.classList.contains("foot");
    var fr = $(".band-fringe", wrap), blk = $(".band-black, .foot-black", wrap);
    if (fr) fr.style.clipPath = tornPath(topOnly, 22, 7 + k * 13);
    if (blk) blk.style.clipPath = tornPath(topOnly, 30, 11 + k * 17);
  });
  // paper tear that tucks the bottom of the portrait back into the page
  var tf = $(".band-tear-fringe"), tp = $(".band-tear-paper");
  if (tf) tf.style.clipPath = tornPath(true, 24, 101);
  if (tp) tp.style.clipPath = tornPath(true, 26, 211);
  function alignTear() { // line the tear's grid + texture up with the page background
    if (!tp) return;
    var r = tp.getBoundingClientRect(), x = r.left + window.scrollX, y = r.top + window.scrollY;
    tp.style.backgroundPosition = [-x + "px " + -y + "px", -x + "px " + -y + "px", -x + "px " + -y + "px"].join(",");
  }
  alignTear(); window.addEventListener("resize", alignTear); window.addEventListener("load", alignTear);

  // ---------- loader ----------
  // the loader is a 0.4 s flourish, not a wait: the page keeps loading behind it
  var loader = $("#loader"), pct = $("#loaderPct"), start = performance.now(), minT = 400;
  (function step(now) {
    var p = Math.min(1, (now - start) / minT);
    var v = Math.round((1 - Math.pow(1 - p, 3)) * 100);
    pct.textContent = ("00" + v).slice(-3);
    if (p < 1) requestAnimationFrame(step); else done();
  })(start);
  var finished = false;
  setTimeout(function () { done(); }, minT + 100); // fallback if animation frames are throttled (background tab)
  function done() {
    if (finished) return; finished = true;
    loader.classList.add("done"); document.body.classList.remove("is-loading");
    if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
    S.intro(); heroIntro(); startCycle();
  }

  function heroIntro() {
    if (!hasGsap || reduceMotion) return;
    gsap.from(".ht-word", { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: 0.1, delay: 0.25 });
    gsap.from(".hero-lede, .hero-row > *, .glyph-row, .logos, .annot", { opacity: 0, y: 18, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.55 });
  }

  // ---------- modes + annotations ----------
  var notes = ["my pintle injector, in 9,000 dots", "a neural net (it's thinking)", "production is just gears, really", "the line goes up. that's consulting"];
  var annot = $("#annotText"), modes = $$(".mode");
  document.addEventListener("scene:shape", function (e) {
    var i = e.detail;
    modes.forEach(function (m) { var on = +m.dataset.shape === i; m.classList.toggle("active", on); m.setAttribute("aria-selected", on ? "true" : "false"); });
    if (annot) { annot.style.opacity = 0; setTimeout(function () { annot.textContent = notes[i]; annot.style.opacity = 1; }, 300); }
  });
  var timer = null;
  function startCycle() {
    if (reduceMotion) return;
    clearInterval(timer);
    timer = setInterval(function () { S.setShape((S.current + 1) % 4); }, 5200);
  }
  modes.forEach(function (m) { m.addEventListener("click", function () { S.setShape(+m.dataset.shape); startCycle(); }); });

  // ---------- top bar ----------
  var bar = $("#topbar");
  function onScroll() { bar.classList.toggle("scrolled", (window.scrollY || 0) > 20); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var burger = $("#burger");
  burger.addEventListener("click", function () {
    var open = bar.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
  });
  $$(".tb-nav a").forEach(function (a) { a.addEventListener("click", function () { bar.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; }); });
  if ("IntersectionObserver" in window) {
    var links = $$(".tb-nav a");
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) links.forEach(function (l) { l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id); }); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { so.observe(s); });
  }

  // ---------- reveals ----------
  var rv = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, idx = Array.prototype.indexOf.call(el.parentNode.children, el);
        el.style.transitionDelay = Math.min(idx, 6) * 60 + "ms"; el.classList.add("in"); ro.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { ro.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  // ---------- services rows: tap to highlight on touch ----------
  $$(".svc-row").forEach(function (r) {
    r.addEventListener("click", function () { $$(".svc-row").forEach(function (o) { o.classList.toggle("active", o === r); }); S.setShape(+r.dataset.shape); });
  });

  // ---------- stacked cards ----------
  // Each card is position:sticky. A card taller than the screen would otherwise stick before
  // its bottom was ever visible, so its sticky offset is pulled up until the whole card has
  // scrolled into view (top = min(stackOffset, viewportHeight - cardHeight)).
  var cards = $$(".card");
  function stackTops() {
    var small = window.innerWidth <= 860, base = small ? 64 : 84, step = small ? 10 : 14;
    cards.forEach(function (c, i) {
      var want = base + i * step, fit = window.innerHeight - c.offsetHeight - 12;
      c.style.top = Math.min(want, fit) + "px";
      c.dataset.top = Math.min(want, fit);
    });
  }
  stackTops();
  window.addEventListener("resize", stackTops);
  window.addEventListener("load", function () { stackTops(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
  $$(".card img").forEach(function (im) { im.addEventListener("load", function () { stackTops(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }); });

  // earlier cards shrink + dim as the next one slides over them
  if (hasGsap && window.ScrollTrigger && !reduceMotion) {
    cards.forEach(function (c, i) {
      if (i === cards.length - 1) return;
      var next = cards[i + 1];
      gsap.to(c, {
        scale: 0.95, filter: "brightness(0.85)", ease: "none",
        scrollTrigger: { trigger: next, start: "top 85%", end: function () { return "top " + (parseFloat(next.dataset.top) || 84) + "px"; }, scrub: true, invalidateOnRefresh: true }
      });
    });
  }

  // ---------- marquee speeds up while scrolling ----------
  if (hasGsap && !reduceMotion) {
    var track = $(".bm-track");
    if (track && window.ScrollTrigger) {
      gsap.to(".band-marquee", { xPercent: -8, ease: "none", scrollTrigger: { trigger: ".band", start: "top bottom", end: "bottom top", scrub: true } });
      // portrait rises and grows out of the torn band as it scrolls into view
      gsap.fromTo(".portrait", { yPercent: 18, scale: 0.86 }, { yPercent: 0, scale: 1.04, ease: "none", scrollTrigger: { trigger: ".band", start: "top 95%", end: "center 45%", scrub: true } });
    }
  }
})();

/* ---------- Project filter ---------- */
(function () {
  var btns = document.querySelectorAll(".pf");
  if (!btns.length) return;
  var items = document.querySelectorAll(".stack .card, .minis .mini");
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.f;
      btns.forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      items.forEach(function (el) {
        var show = f === "all" || (" " + (el.dataset.cat || "") + " ").indexOf(" " + f + " ") > -1;
        el.classList.toggle("is-hidden", !show);
        if (show) el.classList.add("in");
      });
      var minis = document.querySelectorAll(".minis .mini:not(.is-hidden)").length;
      var mt = document.querySelector(".more-title"); if (mt) mt.style.display = minis ? "" : "none";
      window.dispatchEvent(new Event("resize"));
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      // a new set of cards: keep the filter bar in view
      var bar = document.querySelector(".pfilter");
      if (bar && bar.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + bar.getBoundingClientRect().top - 90, behavior: "smooth" });
    });
  });
})();

/* ---------- Leaf vacuum card: lazy-load the spinnable model ---------- */
(function () {
  var host = document.getElementById("cadViewer");
  if (!host) return;
  var started = false;
  function start() {
    if (started) return;
    if (!window.CadViewer || !window.THREE || !THREE.GLTFLoader || !THREE.OrbitControls) { setTimeout(start, 200); return; }
    started = true;
    var v = window.CadViewer(host, { src: host.dataset.src, zoom: 0.8, autoRotate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    var ex = document.getElementById("explodeBtn"), cur = 0;
    if (ex) ex.addEventListener("click", function () {
      var on = ex.getAttribute("aria-pressed") !== "true";
      ex.setAttribute("aria-pressed", on ? "true" : "false");
      var target = on ? 1 : 0;
      if (window.gsap) { var o = { v: cur }; gsap.to(o, { v: target, duration: 0.8, ease: "power2.inOut", onUpdate: function () { cur = o.v; v.setExplode(cur); } }); }
      else { cur = target; v.setExplode(cur); }
    });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { start(); io.disconnect(); } }, { rootMargin: "400px 0px" });
    io.observe(host);
  } else window.addEventListener("load", start);
})();
