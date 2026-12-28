var root = document.documentElement;

// Theme toggle: dark by default, remembers the visitor's choice
var themeBtn = document.querySelector(".theme-toggle");
if (themeBtn) themeBtn.addEventListener("click", function () {
  var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// Mobile menu
(function () {
  var toggle = document.querySelector(".menu-toggle");
  var links = document.getElementById("nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  links.addEventListener("click", function (e) {
    if (e.target.closest("a")) {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
})();

// Desktop menu: closed it shows the photo and the current section; a click slides it open
(function () {
  var root = document.documentElement, bar = document.getElementById("sidebar");
  var brand = bar && bar.querySelector(".brand");
  if (!brand) return;
  var wide = window.matchMedia("(min-width: 901px)");
  if (!bar.querySelector('.nav-links a[href^="#"]')) root.classList.add("nav-none");

  function setOpen(open) {
    root.classList.toggle("nav-mini", !open);
    brand.setAttribute("aria-expanded", String(open));
    brand.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    brand.title = open ? "Close menu" : "Open menu";
  }
  function sync() {
    if (wide.matches) {
      brand.setAttribute("role", "button");
      brand.setAttribute("aria-controls", "nav-links");
      setOpen(false);
    } else { // phones and tablets: the photo is a plain link again
      root.classList.remove("nav-mini");
      ["role", "aria-controls", "aria-expanded", "aria-label"].forEach(function (a) { brand.removeAttribute(a); });
      brand.title = "Ashwani Gupta";
    }
  }
  function isOpen() { return !root.classList.contains("nav-mini"); }

  bar.addEventListener("click", function (e) {
    if (!wide.matches) return;
    if (!isOpen()) { e.preventDefault(); e.stopPropagation(); setOpen(true); }
    else if (e.target.closest(".brand")) { e.preventDefault(); setOpen(false); }
    else if (e.target.closest(".nav-links a")) setOpen(false);
  }, true);
  brand.addEventListener("keydown", function (e) {
    if (wide.matches && e.key === " ") { e.preventDefault(); brand.click(); }
  });
  document.addEventListener("click", function (e) {
    if (wide.matches && isOpen() && !bar.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && wide.matches && isOpen()) { setOpen(false); brand.focus(); }
  });
  wide.addEventListener("change", sync);
  sync();
})();

// Highlight the menu link (or sub-link) for the section in view
(function () {
  var items = [];
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (a) {
    var el = document.getElementById(a.getAttribute("href").slice(1));
    if (el) items.push({ a: a, el: el });
  });
  if (!items.length) return;
  var locked = null, queued = false; // locked: set when a link is clicked, cleared when the reader scrolls themselves

  function setActive(item) {
    items.forEach(function (it) {
      var on = it === item;
      it.a.classList.toggle("active", on);
      if (on) it.a.setAttribute("aria-current", "location"); else it.a.removeAttribute("aria-current");
      // The parent of the current sub-link stays lightly marked
      var sub = it.a.parentNode.querySelector(".nav-sub");
      it.a.classList.toggle("in-group", !!sub && !on && sub.contains(item.a));
    });
  }
  function update() {
    queued = false;
    if (locked) return setActive(locked);
    var line = window.innerHeight * 0.35, current = items[0];
    items.forEach(function (it) { if (it.el.getBoundingClientRect().top <= line) current = it; });
    // At the very bottom, the last section may never reach the line: highlight it anyway
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = items[items.length - 1];
    setActive(current);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  items.forEach(function (it) {
    it.a.addEventListener("click", function () { locked = it; setActive(it); });
  });
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach(function (ev) {
    window.addEventListener(ev, function () { locked = null; }, { passive: true });
  });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();

// Case-study pages: highlight the sticky in-page nav link for the section in view
(function () {
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc-bar a"));
  if (!tocLinks.length) return;
  var sections = tocLinks.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var bar = document.querySelector(".toc-bar .toc");
  var locked = -1; // set when a link is clicked, cleared when the reader scrolls themselves
  function setActive(idx) {
    tocLinks.forEach(function (a, i) { a.classList.toggle("active", i === idx); });
    var a = tocLinks[idx];
    if (bar && a) {
      var left = a.offsetLeft - bar.offsetLeft;
      if (left < bar.scrollLeft || left + a.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = left - 16;
    }
  }
  function update() {
    if (locked >= 0) return setActive(locked);
    var idx = 0;
    var line = window.innerHeight * 0.3;
    sections.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top <= line) idx = i; });
    // At the very bottom, the last section may never reach the line: highlight it anyway
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = sections.length - 1;
    setActive(idx);
  }
  tocLinks.forEach(function (a, i) {
    a.addEventListener("click", function () { locked = i; setActive(i); });
  });
  ["wheel", "touchstart", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () { locked = -1; }, { passive: true });
  });
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// Tab groups (Skills, Engineering at scale): one detail panel at a time. Each group rotates on its own
// timer (data-interval on .sk-tabs, default 3s) while it is on screen; picking a tab restarts the timer.
document.querySelectorAll(".sk-tabs").forEach(function (list) {
  var tabs = Array.prototype.slice.call(list.querySelectorAll(".sk-tab"));
  var ind = list.querySelector(".sk-ind");
  var section = list.closest("section") || list;
  var every = parseInt(list.getAttribute("data-interval"), 10) || 3000;
  var current = 0, timer = null, inView = false;
  var phone = window.matchMedia("(max-width: 760px)");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function moveIndicator() {
    var t = tabs[current];
    ind.style.width = t.offsetWidth + "px";
    ind.style.transform = "translateX(" + t.offsetLeft + "px)";
  }
  function select(i, focus) {
    current = i;
    tabs.forEach(function (t, k) {
      var on = k === i, panel = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      panel.classList.toggle("active", on);
      if (on) { panel.removeAttribute("aria-hidden"); panel.removeAttribute("inert"); }
      else { panel.setAttribute("aria-hidden", "true"); panel.setAttribute("inert", ""); }
    });
    moveIndicator();
    // phones: slide the tab strip so the selected tab sits at the left edge (as far as the strip allows);
    // scrolls only the strip sideways, never the page
    var t = tabs[i];
    if (list.scrollWidth > list.clientWidth + 1) {
      var pad = parseFloat(getComputedStyle(list).paddingLeft) || 0;
      var left = Math.max(0, t.offsetLeft - pad);
      if (list.scrollTo) list.scrollTo({ left: left, behavior: reduce ? "auto" : "smooth" });
      else list.scrollLeft = left;
    }
    if (focus) t.focus({ preventScroll: true });
  }
  function run() {
    clearInterval(timer); timer = null;
    // Phones: each panel is as tall as its own content, so rotating would make the page jump
    if (reduce || phone.matches || !inView || document.hidden) return;
    timer = setInterval(function () { select((current + 1) % tabs.length); }, every);
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); run(); });
    t.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { select(i); run(); } });
    t.addEventListener("keydown", function (e) {
      var n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === "Home") n = -current; else if (e.key === "End") n = tabs.length - 1 - current;
      if (n === undefined) return;
      e.preventDefault(); select((current + n + tabs.length) % tabs.length, true); run();
    });
  });
  document.addEventListener("visibilitychange", run);
  window.addEventListener("resize", function () { moveIndicator(); if (phone.matches !== !timer) run(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; run(); }, { threshold: 0.4 }).observe(section);
  }
  select(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
});

// Work Experience: live duration for current roles (counted like LinkedIn, inclusive of both months)
document.querySelectorAll(".xp-dur[data-start]").forEach(function (el) {
  var p = el.getAttribute("data-start").split("-");
  var now = new Date();
  var months = (now.getFullYear() - +p[0]) * 12 + (now.getMonth() + 1 - +p[1]) + 1;
  var y = Math.floor(months / 12), m = months % 12;
  el.textContent = [y ? y + (y === 1 ? " yr" : " yrs") : "", m ? m + (m === 1 ? " mo" : " mos") : ""].filter(Boolean).join(" ");
});

var yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Work Experience: companies show up to the tech line; details open on hover (mouse) or tap/keyboard.
// Opening never closes another company or scrolls the page, so nothing above the pointer moves.
(function () {
  var section = document.getElementById("experience");
  if (!section) return;
  var items = Array.prototype.slice.call(section.querySelectorAll(".xp-co"));
  if (!items.length) return;
  section.classList.add("xp-collapsible");
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  function setOpen(item, open) {
    var btn = item.querySelector(".xp-toggle");
    item.classList.toggle("open", open);
    if (btn) {
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", (open ? "Hide" : "Show") + " details for " + item.querySelector(".xp-name").textContent.trim());
    }
  }
  function toggle(item) { setOpen(item, !item.classList.contains("open")); }

  items.forEach(function (item) {
    var timer = null;
    // Mouse: open after resting briefly on the company (a quick pass-over does nothing)
    item.addEventListener("mouseenter", function () {
      if (!canHover.matches || item.classList.contains("open")) return;
      timer = setTimeout(function () { setOpen(item, true); }, 250);
    });
    item.addEventListener("mouseleave", function () { clearTimeout(timer); });

    var btn = item.querySelector(".xp-toggle");
    if (btn) btn.addEventListener("click", function (e) { e.stopPropagation(); clearTimeout(timer); toggle(item); });

    // Touch: tap the company header (not a link) to open or close
    item.addEventListener("click", function (e) {
      if (canHover.matches || e.target.closest("a, .xp-body")) return;
      toggle(item);
    });
  });
})();

// Fade sections in as they scroll into view (skipped for reduced motion)
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = document.querySelectorAll(
    "main > .section h2, #cases .cs-grid, #experience .xp-co, #education .edu, " +
    "main.case > .section > .container > *, .footer-inner"
  );
  if (!els.length) return;
  var vh = window.innerHeight;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(function (el) {
    // Anything already on screen at load stays visible, so nothing flashes
    if (el.getBoundingClientRect().top < vh) return;
    el.classList.add("reveal");
    io.observe(el);
  });
  document.documentElement.classList.add("js-reveal");
})();

// Email links: a small popup to copy the address or open the mail app
(function () {
  var links = document.querySelectorAll('a[href^="mailto:"]');
  if (!links.length) return;
  var pop = null, anchor = null;

  function build() {
    pop = document.createElement("div");
    pop.className = "mail-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Email options");
    pop.innerHTML =
      '<p class="mail-pop-addr"></p>' +
      '<div class="mail-pop-actions">' +
        '<button type="button" class="mail-pop-btn" data-act="copy">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>' +
          '<span>Copy email</span></button>' +
        '<a class="mail-pop-btn primary" data-act="open">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>' +
          '<span>Open mail app</span></a>' +
      '</div>' +
      '<div class="mail-pop-more">' +
        '<p class="mail-pop-or">Or reach me on</p>' +
        '<div class="mail-pop-actions">' +
          '<a class="mail-pop-btn" target="_blank" rel="noopener" href="https://wa.me/919830830071?text=Hi%20Ashwani%2C%20I%20came%20across%20your%20portfolio%20and%20would%20like%20to%20connect.">' +
            '<span class="fl-mask" style="--icon:url(../assets/icons/whatsapp.svg)" aria-hidden="true"></span><span>WhatsApp</span></a>' +
          '<a class="mail-pop-btn" target="_blank" rel="noopener" href="https://www.linkedin.com/in/ashwani-gupta-34a938116/">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg><span>LinkedIn</span></a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(pop);
    pop.querySelector('[data-act="copy"]').addEventListener("click", copy);
    pop.querySelectorAll('a.mail-pop-btn').forEach(function (l) { l.addEventListener("click", function () { setTimeout(close, 0); }); });
  }

  function addr() { return anchor.getAttribute("href").replace(/^mailto:/, "").split("?")[0]; }

  function copy() {
    var text = addr(), btn = pop.querySelector('[data-act="copy"]');
    function done() {
      btn.classList.add("ok");
      btn.querySelector("span").textContent = "Copied";
      setTimeout(function () { if (pop) { btn.classList.remove("ok"); btn.querySelector("span").textContent = "Copy email"; } }, 1600);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var t = document.createElement("textarea");
      t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      t.remove();
    }
  }

  function place() {
    var r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 10;
    var left = r.left + r.width / 2 - pw / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - pw - 12));
    var below = r.bottom + gap + ph < window.innerHeight;
    var top = below ? r.bottom + gap : r.top - gap - ph;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    pop.classList.toggle("up", !below);
    pop.style.setProperty("--arrow-x", (r.left + r.width / 2 - left) + "px");
  }

  function open(a) {
    if (!pop) build();
    if (anchor) anchor.classList.remove("mail-anchor");
    anchor = a;
    a.classList.add("mail-anchor");
    a.setAttribute("aria-expanded", "true");
    pop.querySelector(".mail-pop-addr").textContent = addr();
    pop.querySelector('[data-act="open"]').setAttribute("href", a.getAttribute("href"));
    // "Say hello" also offers WhatsApp and LinkedIn
    pop.classList.toggle("has-more", a.matches(".footer-cta, .hero-cta"));
    pop.classList.add("show");
    place();
    pop.querySelector('[data-act="copy"]').focus({ preventScroll: true });
  }

  function close(returnFocus) {
    if (!pop || !anchor) return;
    pop.classList.remove("show");
    anchor.classList.remove("mail-anchor");
    anchor.setAttribute("aria-expanded", "false");
    if (returnFocus === true) anchor.focus({ preventScroll: true });
    anchor = null;
  }

  links.forEach(function (a) {
    a.setAttribute("aria-haspopup", "dialog");
    a.setAttribute("aria-expanded", "false");
    a.addEventListener("click", function (e) {
      e.preventDefault();
      if (anchor === a) close(); else open(a);
    });
  });
  document.addEventListener("click", function (e) {
    if (anchor && !pop.contains(e.target) && !anchor.contains(e.target)) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && anchor) close(true); });
  window.addEventListener("scroll", function () { if (anchor) place(); }, { passive: true });
  window.addEventListener("resize", function () { if (anchor) place(); });
})();

/* Gentle 3D tilt: follows phone motion (gyroscope) or the mouse on desktop */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var root = document.documentElement;
  var tx = 0, ty = 0, cx = 0, cy = 0, running = false, base = null;
  function clamp(v) { return Math.max(-1, Math.min(1, v)); }
  function tick() {
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    var m = Math.min(1, Math.sqrt(cx * cx + cy * cy));
    root.style.setProperty("--gx", cx.toFixed(3));
    root.style.setProperty("--gy", cy.toFixed(3));
    root.style.setProperty("--gax", (-cy + 0.0001).toFixed(4));
    root.style.setProperty("--gay", (cx + 0.0001).toFixed(4));
    root.style.setProperty("--gm", m.toFixed(3));
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(tick);
    else running = false;
  }
  function set(x, y) { tx = clamp(x); ty = clamp(y); if (!running) { running = true; requestAnimationFrame(tick); } }

  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    if (base === null) base = e.beta;
    base += (e.beta - base) * 0.01;            // slowly re-centre to how the phone is held
    set(e.gamma / 25, (e.beta - base) / 25);
  }
  var DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === "function") {
    // iPhone: motion access must be asked for after a tap
    var ask = function () {
      document.removeEventListener("click", ask);
      DOE.requestPermission().then(function (r) { if (r === "granted") window.addEventListener("deviceorientation", onOrient); }).catch(function () {});
    };
    document.addEventListener("click", ask);
  } else if (DOE) {
    window.addEventListener("deviceorientation", onOrient);
  }

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      set((e.clientX / window.innerWidth - 0.5) * 1.2, (e.clientY / window.innerHeight - 0.5) * 1.2);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { set(0, 0); });
  }
})();

// Fixed background: the photo stays put and dims as the content scrolls over it, so text stays readable
(function () {
  var backdrop = document.querySelector(".backdrop");
  if (!backdrop) return;
  var queued = false;
  function update() {
    queued = false;
    // Phones: the text passes straight over the face, so dim sooner
    var span = window.innerHeight * (window.innerWidth <= 760 ? 0.2 : 0.6);
    var p = Math.max(0, Math.min(1, window.scrollY / span));
    backdrop.style.setProperty("--read", p.toFixed(3));
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();

// Intro background: subtle 3D network. Wide screens with WebGL only; the page is complete without it
(function () {
  var hero = document.querySelector(".backdrop") || document.querySelector(".hero");
  if (!hero || location.protocol === "file:" || !window.matchMedia("(min-width: 761px)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  import("./scene3d.js?v=2").then(function (m) { m.start(hero, still); }).catch(function () {});
})();
