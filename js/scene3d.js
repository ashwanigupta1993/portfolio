/* Intro background: a quiet 3D network of connected nodes (Three.js).
   It turns slowly for a few seconds after load, comes to rest, and then only follows the mouse.
   Loaded by js/main.js on wide screens. The page works the same without it. */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Points, LineSegments, BufferGeometry, BufferAttribute, ShaderMaterial, Color } from "./vendor/three.min.js";

const NODES = 90, LINKS_PER_NODE = 3, REACH = 2.6, SETTLE = 9; // SETTLE: seconds until it is at rest

export function start(hero, still) {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  canvas.className = "hero-net";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  hero.insertBefore(canvas, hero.firstChild);

  // Same layout on every visit
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = [];
  while (pts.length < NODES) {
    const p = [(rnd() - 0.5) * 13, (rnd() - 0.5) * 6.5, (rnd() - 0.5) * 7];
    if (pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.8)) pts.push(p);
  }
  const links = new Set();
  pts.forEach((p, i) => {
    pts.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j])
      .filter(([d, j]) => j !== i && d < REACH).sort((a, b) => a[0] - b[0]).slice(0, LINKS_PER_NODE)
      .forEach(([, j]) => links.add(Math.min(i, j) * NODES + Math.max(i, j)));
  });
  const linePts = [...links].flatMap((k) => [...pts[Math.floor(k / NODES)], ...pts[k % NODES]]);

  // Nearer parts are stronger, farther parts fade into the background
  const col = { value: new Color() }, px = { value: 1 };
  const material = (alpha, dot) => new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { col, px, a: { value: alpha } },
    vertexShader: "uniform float px; varying float f; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); f = smoothstep(17., 7., -m.z); gl_PointSize = px / -m.z; gl_Position = projectionMatrix * m; }",
    fragmentShader: "uniform vec3 col; uniform float a; varying float f; void main(){ float k = a * f;" +
      (dot ? " k *= smoothstep(.5, .36, length(gl_PointCoord - .5));" : "") + " gl_FragColor = vec4(col, k); }"
  });
  const geo = (list) => new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(list), 3));
  const net = new Group(), lineMat = material(0.3), dotMat = material(0.75, true);
  net.add(new LineSegments(geo(linePts), lineMat), new Points(geo(pts.flat()), dotMat));
  const scene = new Scene(), camera = new PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.z = 12;
  scene.add(net);

  let raf = 0, last = 0, t = still ? SETTLE : 0, mx = 0, my = 0, x = 0, y = 0, visible = true;
  function draw() {
    const k = 1 - t / SETTLE;
    net.rotation.set(0.12 + y * 0.07, 0.25 - k * k * 0.55 + x * 0.12, 0);
    renderer.render(scene, camera);
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(last ? (now - last) / 1000 : 0.016, 0.1);
    last = now;
    t = Math.min(SETTLE, t + dt);
    x += (mx - x) * Math.min(1, dt * 2.5); y += (my - y) * Math.min(1, dt * 2.5);
    draw();
    if (t < SETTLE || Math.abs(mx - x) + Math.abs(my - y) > 0.002) wake(); else last = 0; // at rest: stop drawing
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function theme() {
    const light = root.getAttribute("data-theme") === "light";
    col.value.set(light ? "#2b3144" : "#c3cad9").convertLinearToSRGB();
    draw();
  }
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    px.value = h * dpr * 0.105;
    draw();
  }
  resize(); theme();
  new ResizeObserver(resize).observe(hero);
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; if (visible && !still) wake(); }).observe(hero);
  if (!still) window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = (e.clientX / window.innerWidth) * 2 - 1; my = (e.clientY / window.innerHeight) * 2 - 1;
    wake();
  }, { passive: true });
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  requestAnimationFrame(() => canvas.classList.add("on"));
}
