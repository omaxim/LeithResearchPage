// Chart colours are their own set, separate from the wine brand colour, starting from dark blue.
const BLUE = '#2f5d7c', GREY = '#8a929c', INK = '#3a3f46', LINE = '#e2e4e8',
  SERIES = ['#2f5d7c', '#c0823a', '#5f8f6a', '#8e5f8c', '#5aa0bf', '#b0564c', '#7d7a3a', '#2f7f74', '#a07c5a', '#5b6fb0', '#9aa3ad', '#cfa63e', '#6d4c41'],
  FUELS = ['#8e5f8c', '#5aa0bf', '#5f8f6a', '#2f5d7c', '#c0823a', '#c9ced4'];

// Chart.js and the chart data load on first use (or when a chart is hovered), not with the page.
// While they load, the dialog shows the logo's i with its dot bouncing.
const load = src => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
let ready;
const ensure = () => ready || (ready = Promise.all([load('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'), load('data.js?v=4')]).then(() => {
  Chart.defaults.font.family = '"IBM Plex Sans", system-ui, sans-serif';
  Chart.defaults.color = INK;
  Chart.defaults.borderColor = LINE;
}).catch(e => { ready = null; throw e; }));
const ldr = document.getElementById('chart-ldr');
const loading = on => { ldr.hidden = !on; };

const CHARTS = {
  green: {
    title: 'Czech green export opportunities, 2024',
    note: 'One bubble per green product. Further right: closer to what the Czech Republic already exports well. Higher up: more complex, harder-to-copy product. Bubble size: 2024 export value. Hover for details; click a legend entry to show one group on its own.',
    config: d => { const vals = Object.values(d.groups).flatMap(g => g.data.map(p => p.v)); const lo = Math.sqrt(Math.min(...vals) + 1), hi = Math.sqrt(Math.max(...vals) + 1);
      const r = v => 3 + 22 * (Math.sqrt(v + 1) - lo) / (hi - lo);
      const sets = Object.entries(d.groups).map(([label, g], gi) => ({ label, base: SERIES[gi % SERIES.length], data: g.data.map(p => ({ ...p, r: r(p.v) })), backgroundColor: SERIES[gi % SERIES.length] + 'B3', borderColor: SERIES[gi % SERIES.length], borderWidth: 1, hoverBorderWidth: 2 }));
      return { type: 'bubble', data: { datasets: sets },
        options: { animation: { duration: 400 },
          scales: { x: { min: 0, max: 100, title: { display: true, text: 'Relatedness to current Czech exports (percentile)' } }, y: { min: 0, max: 100, title: { display: true, text: 'Product complexity (percentile)' } } },
          onHover: (e, els, ch) => { const on = els.length ? els[0].datasetIndex : -1; ch.data.datasets.forEach((ds, i) => { const a = on < 0 ? 'B3' : i === on ? 'FF' : '14'; ds.backgroundColor = ds.base + a; ds.borderColor = ds.base + (on < 0 || i === on ? 'FF' : '14'); }); ch.update('none'); },
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } },
              onClick: (e, item, lg) => { const ch = lg.chart, i = item.datasetIndex; const solo = ch._solo === i; ch.data.datasets.forEach((ds, j) => ch.setDatasetVisibility(j, solo || j === i)); ch._solo = solo ? null : i; ch.update(); } },
            tooltip: { displayColors: false, callbacks: { title: c => c[0].raw.n, label: c => [` HS ${c.raw.hs}, ${c.dataset.label}`, ` Exports 2024: $${c.raw.v.toLocaleString()} M`, ` Relatedness ${c.raw.x}th pct, complexity ${c.raw.y}th pct`] } } } } } }
  },
  levy: {
    title: 'How homes are heated, by house type',
    note: 'Share of dwellings by main heating fuel. Average across the 331 local authorities of England and Wales, so a typical council rather than a national total.',
    config: d => { const types = Object.keys(d), fuels = Object.keys(d[types[0]]);
      return { type: 'bar',
        data: { labels: types, datasets: fuels.map((f, i) => ({ label: f, data: types.map(t => d[t][f]), backgroundColor: FUELS[i % FUELS.length] })) },
        options: { indexAxis: 'y', scales: { x: { stacked: true, max: 100, title: { display: true, text: '% of dwellings' } }, y: { stacked: true, grid: { display: false } } },
          plugins: { tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${c.parsed.x}%` } } } } } }
  },
  mcpr: {
    title: 'What each technology earns relative to the average electricity price',
    note: 'Below 1 means a technology mostly sells when prices are low, so it earns less than the average price. Median across 156 electricity market zones; bars show the middle half of zones. The ratio is the average price a technology receives per unit generated, divided by the time-averaged market price.',
    config: d => { const techs = Object.keys(d).sort((a, b) => d[a][1] - d[b][1]);
      return { type: 'bar',
        data: { labels: techs, datasets: [
          { type: 'bar', label: 'Interquartile range', data: techs.map(t => [d[t][0], d[t][2]]), backgroundColor: techs.map(t => d[t][1] < 1 ? BLUE + '55' : GREY + '44'), borderColor: techs.map(t => d[t][1] < 1 ? BLUE : GREY), borderWidth: 1, borderSkipped: false, barPercentage: .5 },
          { type: 'scatter', label: 'Median', data: techs.map(t => ({ x: t, y: d[t][1] })), backgroundColor: INK, pointRadius: 5 } ] },
        options: { scales: { y: { title: { display: true, text: 'capture price ÷ average price' }, min: .5, max: 1.5 }, x: { grid: { display: false } } },
          plugins: { tooltip: { callbacks: { label: c => c.dataset.type === 'scatter' ? ` median ${c.parsed.y}` : ` IQR ${c.raw[0]} – ${c.raw[1]}` } } } } } }
  }
};

let chart;
const dlg = document.getElementById('chart-dialog');
const IMAGES = {
  'img/work/epc-map.jpg': { title: 'Estimated energy use of the Czech building stock, by municipality', note: 'Average estimated energy use per square metre across all 3.9 million buildings, shown for 6,258 municipalities. Screenshot of the interactive map built for the Czech Ministry of Finance; the underlying data is theirs to publish.' }
};
function openImage(src) {
  const c = IMAGES[src]; if (!c) return;
  want = null;
  document.getElementById('chart-title').textContent = c.title;
  document.getElementById('chart-note').textContent = c.note;
  if (chart) { chart.destroy(); chart = null; }
  document.getElementById('chart').hidden = true;
  const im = document.getElementById('chart-img');
  im.hidden = true; loading(true);
  im.onload = im.onerror = () => { loading(false); im.hidden = false; };
  im.alt = c.title; im.src = src;
  if (im.complete && im.naturalWidth) im.onload();
  dlg.showModal();
}
let want;
async function openChart(key) {
  const c = CHARTS[key]; if (!c) return;
  want = key;
  const cv = document.getElementById('chart');
  document.getElementById('chart-img').hidden = true;
  document.getElementById('chart-title').textContent = c.title;
  document.getElementById('chart-note').textContent = c.note;
  if (chart) { chart.destroy(); chart = null; }
  if (!dlg.open) dlg.showModal();
  cv.hidden = true; loading(true);
  try { await ensure(); } catch (e) { loading(false); document.getElementById('chart-note').textContent = c.note + ' (The chart could not be loaded. Please try again.)'; return; }
  if (want !== key || !dlg.open) return;
  loading(false); cv.hidden = false;
  const cfg = c.config(DATA[key]);
  cfg.options.maintainAspectRatio = false;
  // on a phone a long legend would squeeze the plot to nothing; hover and tap still show each group
  if (innerWidth < 600 && cfg.data.datasets.length > 8) cfg.options.plugins.legend.display = false;
  chart = new Chart(cv, cfg);
}
document.querySelectorAll('[data-chart], [data-img]').forEach(el => {
  const open = () => el.dataset.img ? openImage(el.dataset.img) : openChart(el.dataset.chart);
  el.addEventListener('click', open);
  if (el.dataset.chart) ['pointerenter', 'focus'].forEach(ev => el.addEventListener(ev, () => ensure().catch(() => {}), { once: true }));
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
