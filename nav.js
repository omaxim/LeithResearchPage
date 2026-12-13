// Top bar: hairline and tighter padding once the page moves, a wine reading-progress line, and
// the logo's dot gliding under the link of the section being read.
(function () {
  const nav = document.querySelector(".nav"), ul = nav && nav.querySelector("ul");
  if (!ul) return;
  const bar = document.createElement("span"); bar.className = "progress"; bar.setAttribute("aria-hidden", "true"); nav.append(bar);
  const dot = document.createElement("span"); dot.className = "here"; dot.setAttribute("aria-hidden", "true"); ul.append(dot);
  const links = [...ul.querySelectorAll('a[href^="#"]')];
  const secs = links.map(a => document.querySelector(a.getAttribute("href")));
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle("scrolled", y > 4);
    nav.style.setProperty("--p", max > 0 ? Math.min(1, y / max).toFixed(4) : "0");
    // current section: the last one whose top has passed a third of the screen
    let k = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.35) k = i; });
    if (y >= max - 2) k = secs.length - 1;
    links.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (k >= 0) {
      const a = links[k], r = a.getBoundingClientRect(), u = ul.getBoundingClientRect();
      glide(r.left - u.left + r.width / 2);
    }
    dot.classList.toggle("on", k >= 0);
  };
  // the dot moves on a spring: it pulls away, overshoots a little and settles, stretching
  // along its path with speed and squashing as it lands
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let x = null, v = 0, target = 0, spring = 0, last = 0;
  const K = 170, C = 17;   // stiffness, damping (slightly under critical: one soft overshoot)
  const step = now => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    const a = K * (target - x) - C * v;
    v += a * dt; x += v * dt;
    const sp = Math.min(1, Math.abs(v) / 900);
    const sx = 1 + sp * 0.9, sy = 1 - sp * 0.25;
    dot.style.transform = `translateX(${x.toFixed(2)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    if (Math.abs(target - x) < 0.05 && Math.abs(v) < 2) { x = target; v = 0; dot.style.transform = `translateX(${x}px)`; spring = 0; return; }
    spring = requestAnimationFrame(step);
  };
  const glide = to => {
    target = to;
    if (x === null || still.matches) { x = to; v = 0; dot.style.transform = `translateX(${x}px)`; return; }
    if (!spring) { last = performance.now(); spring = requestAnimationFrame(step); }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  document.fonts && document.fonts.ready.then(ask);
  update();
})();
