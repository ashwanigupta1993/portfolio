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

// Skills: icon tiles open one panel at a time (all closed by default).
// Mouse/trackpad: hovering a tile opens it; the panel stays while the pointer is over the
// tiles or the panel, and closes shortly after it leaves the Skills area.
// Touch screens: tap a tile to open it, tap it again (or another tile) to close/switch.
(function () {
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".skill-tile"));
  if (!tiles.length) return;
  var area = document.getElementById("skills");
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var closeTimer = null;

  var byClick = false;
  function show(tile) {
    tiles.forEach(function (t) {
      var on = t === tile;
      t.setAttribute("aria-expanded", on ? "true" : "false");
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (tile) place(document.getElementById(tile.getAttribute("aria-controls")), byClick);
  }

  // Open the panel above the icons whenever it fits there; otherwise below.
  // If it fits neither way, a click scrolls it into view (hover never scrolls the page).
  function place(panel, byClick) {
    var area = document.querySelector(".hero-skills");
    var row = document.querySelector(".skill-tiles").getBoundingClientRect();
    var bar = window.innerWidth <= 900 ? 64 : 0; // fixed top bar on small screens
    var margin = 12;
    panel.classList.add("up"); area.classList.add("panel-up");
    var h = panel.getBoundingClientRect().height;
    if (h + margin <= row.top - bar) return;
    panel.classList.remove("up"); area.classList.remove("panel-up");
    var r = panel.getBoundingClientRect();
    if (r.bottom > window.innerHeight - margin && byClick) {
      window.scrollBy({ top: r.bottom - window.innerHeight + margin * 2, behavior: "smooth" });
    }
  }


  // Any real mouse opens panels on hover, even on touch-screen laptops
  var lastPointer = canHover ? "mouse" : "touch";
  document.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; }, true);

  tiles.forEach(function (tile) {
    tile.addEventListener("click", function () {
      // With a mouse the tile is already open from hovering, so a click keeps it open
      if (lastPointer === "mouse" && tile.getAttribute("aria-expanded") === "true") return;
      byClick = true;
      show(tile.getAttribute("aria-expanded") === "true" ? null : tile);
      byClick = false;
    });
    tile.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      lastPointer = "mouse";
      clearTimeout(closeTimer);
      if (tile.getAttribute("aria-expanded") !== "true") show(tile);
    });
  });

  if (area) {
    var zone = [document.querySelector(".skill-tiles")].concat(Array.prototype.slice.call(document.querySelectorAll(".skill-panel")));
    zone.forEach(function (el) {
      el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") clearTimeout(closeTimer); });
      el.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") return;
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function () { show(null); }, 350);
      });
    });
  }
  // Escape closes the open panel (keyboard users)
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") show(null); });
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
