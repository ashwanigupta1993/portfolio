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

var yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
