var root = document.documentElement;

// Theme toggle: light by default, remembers the visitor's choice
document.querySelector(".theme-toggle").addEventListener("click", function () {
  var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// Sidebar collapse (desktop): icons only when collapsed, remembered
(function () {
  var btn = document.querySelector(".collapse-toggle");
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

document.getElementById("year").textContent = new Date().getFullYear();
