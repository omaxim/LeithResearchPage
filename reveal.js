// okra card: the split between the street photo and what the model sees follows the pointer
// (or a finger dragging across it); when left alone it sweeps back and forth on its own.
(function () {
  document.querySelectorAll(".reveal").forEach(el => {
    let idle = 0;
    const at = e => {
      const r = el.getBoundingClientRect();
      el.classList.add("live");
      el.style.setProperty("--rx", Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)).toFixed(1) + "%");
      clearTimeout(idle);
      idle = setTimeout(() => { el.classList.remove("live"); el.style.removeProperty("--rx"); }, 2500);
    };
    el.addEventListener("pointermove", at);
    el.addEventListener("pointerdown", at);
  });
})();
