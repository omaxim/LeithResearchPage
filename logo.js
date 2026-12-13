// The logo's dot: a ping on load, a jump on hover/focus/tap, a split into the hero field's dashes
// when the reader comes back to the top, one pulse after arriving at a section from the nav, and
// every 7-11 s the next of pulse, jump, split, ping so the dot keeps changing what it does.
// All motion is CSS; this only adds and removes classes. Nothing runs under prefers-reduced-motion.
(() => {
  const logo = document.querySelector('.logo'), dot = logo && logo.querySelector('.dot');
  if (!dot) return;
  for (let k = 0; k < 7; k++) { const d = document.createElement('i'); d.style.setProperty('--a', (k * 51.4 + 10).toFixed(1) + 'deg'); dot.appendChild(d); }
  // the dot's height comes from the real glyph of the font in use (Plex, or a fallback while it loads)
  const cv = document.createElement('canvas').getContext('2d');
  const fit = () => {
    const i = logo.querySelector('.i'); if (!i || !cv) return;
    const cs = getComputedStyle(i), px = parseFloat(cs.fontSize) || 16;
    cv.font = `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`;
    const m = cv.measureText('ı'); if (!m.actualBoundingBoxAscent) return;
    logo.style.setProperty('--lr-xh', (m.actualBoundingBoxAscent / px).toFixed(4) + 'em');
    logo.style.setProperty('--lr-iw', (m.width / px).toFixed(4) + 'em');
  };
  fit();
  document.fonts && document.fonts.ready.then(fit);
  document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', fit);
  addEventListener('resize', fit);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const timers = {};
  const play = (c, ms) => {
    if (still.matches) return;
    logo.classList.remove(c); void logo.offsetWidth; logo.classList.add(c);
    clearTimeout(timers[c]); timers[c] = setTimeout(() => logo.classList.remove(c), ms);
  };

  // page load: map ping; then, while the page is open, the dot plays its animations in turn
  play('ping', 1400);
  const ORDER = [['pulse', 800], ['jump', 600], ['split', 1500], ['ping', 1400]];
  let next = 0;
  const cycle = () => {
    if (!document.hidden) { const [c, ms] = ORDER[next++ % ORDER.length]; play(c, ms); }
    setTimeout(cycle, 7000 + Math.random() * 4000);
  };
  setTimeout(cycle, 6000);

  // touch: a tap plays the jump first, then goes to the top
  let touch = false;
  logo.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
  logo.addEventListener('click', e => {
    if (!touch || still.matches) return;
    e.preventDefault();
    play('jump', 600);
    setTimeout(() => { history.pushState(null, '', '#top'); scrollTo({ top: 0 }); }, 420);
  });

  // back at the top after reading further down (by scrolling or via the logo): split into dashes
  let away = false, pending = false, idle;
  const hero = document.querySelector('.top');
  const onScroll = () => {
    const y = scrollY, far = (hero ? hero.offsetHeight : 400) * 0.6;
    if (y > far) away = true;
    else if (away && y < 8) { away = false; play('split', 1500); }
    clearTimeout(idle);
    if (pending) idle = setTimeout(() => { pending = false; play('pulse', 800); }, 140);
  };
  addEventListener('scroll', onScroll, { passive: true });

  // arriving at a section from a nav link: one pulse once scrolling settles
  document.querySelectorAll('.nav ul a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    pending = true; clearTimeout(idle);
    idle = setTimeout(() => { if (pending) { pending = false; play('pulse', 800); } }, 900);
  }));
})();
