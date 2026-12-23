var root = document.documentElement;

// Theme toggle: dark by default, remembers the visitor's choice
var themeBtn = document.querySelector(".theme-toggle");
if (themeBtn) themeBtn.addEventListener("click", function () {
  var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// Sidebar collapse (desktop): icons only when collapsed, remembered
(function () {
  var btn = document.querySelector(".collapse-toggle");
  if (!btn) return;
  function sync() {
    var collapsed = root.classList.contains("side-collapsed");
    btn.setAttribute("aria-expanded", String(!collapsed));
    btn.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    btn.title = btn.getAttribute("aria-label");
  }
  btn.addEventListener("click", function () {
    var collapsed = root.classList.toggle("side-collapsed");
    localStorage.setItem("sidebar", collapsed ? "collapsed" : "expanded");
    sync();
  });
  sync();
})();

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

// Highlight the nav link for the section in view
(function () {
  var navLinks = document.querySelectorAll(".nav-links a");
  var byId = {};
  navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (a) { a.classList.remove("active"); });
      var link = byId[entry.target.id];
      if (link) link.classList.add("active");
    });
  }, { rootMargin: "-40% 0px -55% 0px" });

  Object.keys(byId).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) observer.observe(el);
  });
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

// Skills: tabs with one detail panel. Always rotates every 5s; picking a tab restarts the 5s.
(function () {
  var list = document.querySelector(".sk-tabs");
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll(".sk-tab"));
  var ind = list.querySelector(".sk-ind");
  var section = document.getElementById("skills");
  var current = 0, timer = null, inView = false;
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
    if (reduce || !inView || document.hidden) return;
    timer = setInterval(function () { select((current + 1) % tabs.length); }, 5000);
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
  window.addEventListener("resize", moveIndicator);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; run(); }, { threshold: 0.4 }).observe(section);
  }
  select(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
})();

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

// Keep the floating WhatsApp button above the footer
(function () {
  var fab = document.querySelector(".wa-fab");
  var foot = document.querySelector("footer");
  if (!fab || !foot) return;
  var base = 0, ticking = false;
  function measure() { fab.style.bottom = ""; base = parseFloat(getComputedStyle(fab).bottom) || 0; }
  function update() {
    ticking = false;
    var overlap = window.innerHeight - foot.getBoundingClientRect().top;
    fab.style.bottom = overlap > 0 ? (base + overlap) + "px" : "";
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); update(); });
  measure(); update();
})();
