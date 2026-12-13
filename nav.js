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
      dot.style.setProperty("--x", (r.left - u.left + r.width / 2).toFixed(1) + "px");
    }
    dot.classList.toggle("on", k >= 0);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  document.fonts && document.fonts.ready.then(ask);
  update();
})();
