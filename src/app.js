/* ================================================================
   THE DRUNKEN BEAN — DOM behaviour
   ================================================================ */
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer:fine)").matches;
  var body = document.body;

  /* ---------------- the gate ----------------
     Shows once per browser session. Set GATE_ONCE to false to make it
     play on every load instead.

     Reduced motion shortens the gate, it does not remove it: someone with
     animation turned off still arrives through the front door, it just
     doesn't shudder and swing. */
  var GATE_ONCE = true;

  var gate = document.getElementById("gate");
  var enter = document.getElementById("enter");
  var seen = false;
  if (GATE_ONCE) {
    try { seen = sessionStorage.getItem("tdb_in") === "1"; } catch (e) {}
  }

  function open() {
    if (body.classList.contains("opened")) return;
    body.classList.add("unlocking");
    if (GATE_ONCE) { try { sessionStorage.setItem("tdb_in", "1"); } catch (e) {} }
    setTimeout(function () {
      body.classList.add("opened");
      body.classList.remove("locked");
    }, reduce ? 0 : 420);
    setTimeout(function () { if (gate) gate.classList.add("gone"); }, reduce ? 520 : 2300);
  }

  if (gate && !seen) {
    body.classList.add("locked");
    if (enter) enter.addEventListener("click", open);
    addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && !body.classList.contains("opened")) {
        e.preventDefault(); open();
      }
    });
  } else {
    if (gate) gate.classList.add("gone");
    body.classList.add("opened");
  }

  /* ---------------- nav ---------------- */
  var nav = document.getElementById("nav");
  var burger = document.getElementById("burger");
  var sheet = document.getElementById("sheet");

  addEventListener("scroll", function () {
    if (nav) nav.classList.toggle("stuck", scrollY > 50);
  }, { passive: true });

  function closeMenu() {
    body.classList.remove("menu-open");
    if (burger) burger.setAttribute("aria-expanded", "false");
    if (sheet) sheet.setAttribute("aria-hidden", "true");
  }
  if (burger) burger.addEventListener("click", function () {
    var o = body.classList.toggle("menu-open");
    burger.setAttribute("aria-expanded", o ? "true" : "false");
    if (sheet) sheet.setAttribute("aria-hidden", o ? "false" : "true");
  });
  if (sheet) sheet.addEventListener("click", function (e) {
    if (e.target.closest("a")) closeMenu();
  });

  /* the nav mark only appears once the hero's mark has left */
  var heroSeal = document.querySelector(".hero .seal");
  if (heroSeal && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      body.classList.toggle("past-hero", !es[0].isIntersecting);
    }, { rootMargin: "-68px 0px 0px 0px", threshold: 0 }).observe(heroSeal);
  } else {
    body.classList.add("past-hero");
  }

  /* smooth anchor jumps */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#" || id.length < 2) return;
    var el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });

  /* ---------------- split text into words ---------------- */
  [].forEach.call(document.querySelectorAll(".sp"), function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (w, i) {
      var wrap = document.createElement("span");
      wrap.className = "sp-w";
      var inner = document.createElement("i");
      inner.textContent = w;
      inner.style.transitionDelay = (i * 0.035).toFixed(3) + "s";
      wrap.appendChild(inner);
      el.appendChild(wrap);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });

  /* ---------------- reveals ---------------- */
  function observe(sel, thr, cb) {
    var els = document.querySelectorAll(sel);
    if (!("IntersectionObserver" in window)) {
      [].forEach.call(els, function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (cb) cb(e.target); else e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { threshold: thr, rootMargin: "0px 0px -6% 0px" });
    [].forEach.call(els, function (el) { io.observe(el); });
  }
  observe(".rv", 0.12);
  observe(".sp", 0.3);

  /* headings: their lines step in one after another */
  observe("h1, h2.display", 0.25, function (h) {
    var lns = h.querySelectorAll(".ln");
    if (!lns.length) { h.classList.add("in"); return; }
    [].forEach.call(lns, function (l, i) {
      setTimeout(function () { l.classList.add("in"); }, i * 140);
    });
  });

  /* ---------------- magnetic buttons ---------------- */
  if (fine && !reduce) {
    [].forEach.call(document.querySelectorAll(".mag"), function (el) {
      var raf = null, tx = 0, ty = 0, cx = 0, cy = 0;
      function run() {
        cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
        el.style.transform = "translate(" + cx.toFixed(2) + "px," + cy.toFixed(2) + "px)";
        if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) {
          raf = requestAnimationFrame(run);
        } else { raf = null; }
      }
      function kick() { if (!raf) raf = requestAnimationFrame(run); }
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * 0.32;
        ty = (e.clientY - (r.top + r.height / 2)) * 0.42;
        kick();
      });
      el.addEventListener("mouseleave", function () { tx = 0; ty = 0; kick(); });
    });
  }

  /* ---------------- background parallax ---------------- */
  var paraLayers = [
    [document.querySelector(".hero-bg"), 0.16],
    [document.querySelector(".cult-bg"), 0.10]
  ].filter(function (p) { return p[0]; });

  if (paraLayers.length && !reduce) {
    var ticking = false;
    function para() {
      ticking = false;
      for (var i = 0; i < paraLayers.length; i++) {
        var el = paraLayers[i][0], k = paraLayers[i][1];
        var host = el.parentElement.getBoundingClientRect();
        if (host.bottom < -200 || host.top > innerHeight + 200) continue;
        var mid = host.top + host.height / 2 - innerHeight / 2;
        el.style.transform = "translate3d(0," + (-mid * k).toFixed(1) + "px,0)";
      }
    }
    addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(para); }
    }, { passive: true });
    addEventListener("resize", para);
    para();
  }

  function closeDrawer() {}

  /* ---------------- archive rail: endless ----------------
     The set is cloned either side of the original, and scrollLeft is
     wrapped back into the middle copy whenever it drifts out. The reader
     can drag forever in either direction and never finds an edge.

     No wheel handling on purpose: turning a vertical wheel into sideways
     movement traps the reader here, scrolling down while the page refuses
     to leave. Sideways comes from dragging, touch, a trackpad swipe or
     shift+wheel, all native on an overflow-x container. */
  var rail = document.getElementById("rail");
  var inner = document.getElementById("railInner");

  if (rail && inner && inner.children.length) {
    var setWidth = 0;

    (function cloneSet() {
      var originals = [].slice.call(inner.children);
      function clone(hidden) {
        originals.forEach(function (node) {
          var c = node.cloneNode(true);
          c.setAttribute("aria-hidden", "true");
          [].forEach.call(c.querySelectorAll("img"), function (i) {
            i.setAttribute("loading", "lazy");
          });
          if (hidden === "before") inner.insertBefore(c, inner.firstChild);
          else inner.appendChild(c);
        });
      }
      clone("after");
      clone("before");
    })();

    function measure() {
      var kids = inner.children, n = kids.length / 3;
      var style = getComputedStyle(inner);
      var gap = parseFloat(style.columnGap || style.gap) || 0;
      var w = 0;
      for (var i = 0; i < n; i++) w += kids[i].getBoundingClientRect().width + gap;
      setWidth = w;
      if (setWidth > 0) rail.scrollLeft = setWidth;
    }

    if (document.readyState === "complete") measure();
    else addEventListener("load", measure);
    measure();
    addEventListener("resize", measure);

    function wrap() {
      if (!setWidth) return;
      if (rail.scrollLeft < setWidth * 0.5) rail.scrollLeft += setWidth;
      else if (rail.scrollLeft > setWidth * 1.5) rail.scrollLeft -= setWidth;
    }
    rail.addEventListener("scroll", wrap, { passive: true });

    /* drag */
    var down = false, startX = 0, startL = 0, moved = 0;
    rail.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      down = true; moved = 0;
      startX = e.clientX; startL = rail.scrollLeft;
      rail.classList.add("dragging");
      rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener("pointermove", function (e) {
      if (!down) return;
      var d = e.clientX - startX;
      moved = Math.max(moved, Math.abs(d));
      rail.scrollLeft = startL - d;
    });
    function up(e) {
      if (!down) return;
      down = false;
      rail.classList.remove("dragging");
      try { rail.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    rail.addEventListener("pointerup", up);
    rail.addEventListener("pointercancel", up);
    rail.addEventListener("click", function (e) {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* a slow drift so the strip reads as moving, paused on touch or hover */
    if (!reduce) {
      var hover = false, last = 0;
      rail.addEventListener("pointerenter", function () { hover = true; });
      rail.addEventListener("pointerleave", function () { hover = false; });
      /* Visibility comes from an observer, not a getBoundingClientRect on
         every frame: that read forces a layout each frame and is what makes
         scrolling feel sticky. The loop is not scheduled at all while the
         gallery is off screen. */
      var onScreen = false, raf = null;
      function drift(t) {
        if (!onScreen) { raf = null; last = 0; return; }
        raf = requestAnimationFrame(drift);
        if (!last) { last = t; return; }
        var dt = Math.min(t - last, 60); last = t;
        if (hover || down || !setWidth) return;
        rail.scrollLeft += dt * 0.022;
        wrap();
      }
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          onScreen = es[0].isIntersecting;
          if (onScreen && raf === null) raf = requestAnimationFrame(drift);
        }, { threshold: 0 }).observe(rail);
      } else {
        onScreen = true; raf = requestAnimationFrame(drift);
      }
    }
  }

  /* ---------------- cursor ---------------- */
  var ring = document.querySelector(".cur"), dot = document.querySelector(".cur-d");
  if (ring && fine && !reduce) {
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = "translate(" + (mx - 2) + "px," + (my - 2) + "px)";
    });
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = "translate(" + (rx - 17) + "px," + (ry - 17) + "px)";
      requestAnimationFrame(loop);
    })();
    var hot = "a,button,.brew,.cart,.card,.rail";
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest(hot)) body.classList.add("hot");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest(hot)) body.classList.remove("hot");
    });
  } else {
    if (ring) ring.remove();
    if (dot) dot.remove();
  }
})();
