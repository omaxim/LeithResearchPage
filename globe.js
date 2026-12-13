// Globe of asset locations for the Theia Finance Labs card: power plants, oil and gas fields and
// car factories from the asset-level data. Locations only: each site's coordinates are rounded to
// a 0.25 degree grid and deduplicated per type before they leave the data (data/globe.json), so a
// cell holds at most one dot per type; a 2-bit count bucket sizes the dot slightly. Land dots:
// Natural Earth 1:50m countries (public domain) on a 1.5 degree grid.
//
// Orthographic globe, turning slowly; drag to turn it (touch: horizontal drags only, so the page
// still scrolls). The pills pick a type: the chosen type in wine, the others fade to faint ink.
// WebGL: one static buffer of points, one draw call per frame. Canvas 2D fallback. Static under
// prefers-reduced-motion, paused when offscreen or in a hidden tab. The data loads near the card.
(function () {
const canvas = document.getElementById("globe");
if (!canvas) return;
const pills = document.querySelector(".globe-filter");
const TYPES = ["power", "oil", "gas", "auto"];          // kind 1..4; 0 land, 5 rim

function rgb(v) {
  const p = document.createElement("span");
  p.style.color = "var(" + v + ")"; p.style.display = "none"; canvas.parentNode.append(p);
  const m = getComputedStyle(p).color.match(/[\d.]+/g) || ["0", "0", "0"];
  p.remove();
  return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
}

// cell idx = (latq + 90q) * 360q + lonq + 180q with q cells per degree, delta * 4 + bucket, LEB128, base64
function decode(b64, kind, out, q) {
  const W = 360 * q;
  const s = atob(b64);
  let idx = 0, v = 0, sh = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    v += (c & 127) * Math.pow(2, sh); sh += 7;
    if (c & 128) continue;
    idx += Math.floor(v / 4);
    const b = v % 4, lat = (Math.floor(idx / W) - 90 * q) / q * Math.PI / 180, lon = (idx % W - 180 * q) / q * Math.PI / 180;
    out.push(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon), kind, b);
    v = 0; sh = 0;
  }
}

function points(doc) {
  const out = [];
  decode(doc.land, 0, out, doc.q || 4);
  // the rim: a ring of fine dots, kept in screen space by the shader
  for (let i = 0; i < 720; i++) { const a = i / 720 * 2 * Math.PI; out.push(Math.cos(a), Math.sin(a), 0, 5, 0); }
  // big layer first, the small ones on top
  for (const t of ["power", "gas", "oil", "auto"]) if (doc.types[t]) decode(doc.types[t], 1 + TYPES.indexOf(t), out, doc.q || 4);
  return new Float32Array(out);
}

// view state shared by both renderers
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const s = { yaw: 0.35, pitch: 0.42, vy: 0, w: 0, h: 0, dpr: 1, sel: [1, 0, 0, 0], selT: [1, 0, 0, 0], all: 0, allT: 0, // opens on power: cleaner than all at once
  drag: null, lastDrag: -1e9, last: 0 };
const SPIN = -0.07;  // rad/s: eastward, like the Earth
function step(now) {
  const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0); s.last = now;
  if (!s.drag) {
    if (Math.abs(s.vy) > 1e-4) { s.yaw += s.vy * dt; s.vy *= Math.pow(0.005, dt); }   // inertia
    else s.vy = 0;
    if (!calm.matches && now - s.lastDrag > 1500) s.yaw += SPIN * dt * Math.min(1, (now - s.lastDrag - 1500) / 1500);
  }
  let moving = false;
  for (let i = 0; i < 4; i++) { const d = s.selT[i] - s.sel[i]; s.sel[i] += d * Math.min(1, dt * 8); if (Math.abs(d) > 0.004) moving = true; else s.sel[i] = s.selT[i]; }
  { const d = s.allT - s.all; s.all += d * Math.min(1, dt * 8); if (Math.abs(d) > 0.004) moving = true; else s.all = s.allT; }
  return !!s.drag || s.vy !== 0 || moving || !calm.matches;
}
function layout() {
  s.w = canvas.clientWidth; s.h = canvas.clientHeight;
  s.R = Math.min(s.w, s.h) * 0.46; s.cx = s.w / 2; s.cy = s.h / 2;
}

const VS = `
precision highp float;
attribute vec3 aP;
attribute vec2 aK;          // kind, count bucket
uniform vec4 uCam;          // cos yaw, sin yaw, cos pitch, sin pitch
uniform vec4 uSel;          // weight of each asset type (power, oil, gas, auto)
uniform vec2 uRes, uC;
uniform float uR, uDpr, uAll;   // uAll: every type shown, so each is drawn lighter
varying float vA, vAcc, vS;
void main() {
  float k = aK.x;
  vec3 p;
  if (k > 4.5) p = vec3(aP.x, aP.y, 0.0);
  else {
    float x1 = aP.x * uCam.x - aP.z * uCam.y, z1 = aP.x * uCam.y + aP.z * uCam.x;
    p = vec3(x1, aP.y * uCam.z - z1 * uCam.w, aP.y * uCam.w + z1 * uCam.z);
  }
  vec2 q = uC + vec2(p.x, -p.y) * uR;
  gl_Position = vec4(q.x / uRes.x * 2.0 - 1.0, 1.0 - q.y / uRes.y * 2.0, 0.0, 1.0);
  float front = smoothstep(-0.02, 0.18, p.z);
  float size;
  if (k < 0.5) { size = 1.5; vA = 0.2 * front; vAcc = 0.0; }
  else if (k > 4.5) { size = 1.2; vA = 0.32; vAcc = 0.0; }
  else {
    vec4 w = vec4(1.0) - abs(sign(vec4(k) - vec4(1.0, 2.0, 3.0, 4.0)));
    float sel = dot(w, uSel);
    size = (1.3 + aK.y * 0.7) * (0.8 + 0.2 * sel) * (1.0 - 0.15 * uAll);
    vA = mix(0.025, mix(0.9, 0.5, uAll), sel) * mix(0.02, 1.0, front);
    vAcc = sel;
  }
  vS = size * uDpr;
  gl_PointSize = vS + 1.0;
}`;
const FS = `
precision mediump float;
uniform vec3 uInk, uAcc;
varying float vA, vAcc, vS;
void main() {
  float d = length(gl_PointCoord - 0.5) * (vS + 1.0);
  float cov = clamp(vS * 0.5 - d + 0.5, 0.0, 1.0) * vA;
  if (cov <= 0.003) discard;
  gl_FragColor = vec4(mix(uInk, uAcc, vAcc) * cov, cov);
}`;

function loop(draw) {
  let raf = 0, visible = false;
  const tick = now => {
    const more = step(now); draw();
    raf = more && visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    if (!raf) s.last = 0;
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
  new ResizeObserver(() => { layout(); s.size(); kick(); if (!raf) draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(canvas);
  calm.addEventListener("change", kick);
  document.addEventListener("visibilitychange", kick);
  layout(); s.size();
  return kick;
}

function webgl(data) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (type, src) => {
    const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || "shader");
    return x;
  };
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { return null; }
  gl.useProgram(prog);
  const U = {};
  for (const n of ["uCam", "uSel", "uRes", "uC", "uR", "uDpr", "uAll", "uInk", "uAcc"]) U[n] = gl.getUniformLocation(prog, n);
  const buf = gl.createBuffer(), n = data.length / 5;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(prog, "aP"), aK = gl.getAttribLocation(prog, "aK");
  gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(aK); gl.vertexAttribPointer(aK, 2, gl.FLOAT, false, 20, 12);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let ink, acc;
  s.size = () => {
    s.dpr = Math.min(3, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(s.w * s.dpr)); canvas.height = Math.max(1, Math.round(s.h * s.dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    ink = rgb("--ink"); acc = rgb("--wine");
  };
  const draw = () => {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(U.uCam, Math.cos(s.yaw), Math.sin(s.yaw), Math.cos(s.pitch), Math.sin(s.pitch));
    gl.uniform4fv(U.uSel, s.sel);
    gl.uniform2f(U.uRes, s.w, s.h); gl.uniform2f(U.uC, s.cx, s.cy);
    gl.uniform1f(U.uR, s.R); gl.uniform1f(U.uDpr, s.dpr); gl.uniform1f(U.uAll, s.all);
    gl.uniform3fv(U.uInk, ink); gl.uniform3fv(U.uAcc, acc);
    gl.drawArrays(gl.POINTS, 0, n);
  };
  canvas.addEventListener("webglcontextlost", e => e.preventDefault());
  return loop(draw);
}

// Canvas 2D fallback: the same points as small squares, batched by colour and alpha.
function canvas2d(data) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let ink, acc;
  s.size = () => {
    s.dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(s.w * s.dpr)); canvas.height = Math.max(1, Math.round(s.h * s.dpr));
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ink = rgb("--ink").map(v => Math.round(v * 255)); acc = rgb("--wine").map(v => Math.round(v * 255));
  };
  const L = 8, buckets = Array.from({ length: L * 2 }, () => []);
  const draw = () => {
    ctx.clearRect(0, 0, s.w, s.h);
    for (const b of buckets) b.length = 0;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
    for (let i = 0; i < data.length; i += 5) {
      const k = data[i + 3];
      let x, y, z;
      if (k === 5) { x = data[i]; y = data[i + 1]; z = 1; }
      else {
        const x1 = data[i] * cy - data[i + 2] * sy, z1 = data[i] * sy + data[i + 2] * cy;
        x = x1; y = data[i + 1] * cp - z1 * sp; z = data[i + 1] * sp + z1 * cp;
      }
      if (z < 0 && k !== 5) continue;   // back hemisphere hidden here
      let a, r, sel = 0;
      if (k === 0) { a = 0.2; r = 1.5; }
      else if (k === 5) { a = 0.32; r = 1.2; }
      else { sel = s.sel[k - 1]; a = 0.025 + (0.875 - 0.4 * s.all) * sel; r = (1.3 + data[i + 4] * 0.7) * (0.8 + 0.2 * sel) * (1 - 0.15 * s.all); }
      a *= Math.min(1, z / 0.18 + 0.1);
      const q = Math.max(0, Math.min(L - 1, Math.round(a * (L - 1))));
      if (q === 0) continue;
      buckets[(sel > 0.5 ? L : 0) + q].push(s.cx + x * s.R - r / 2, s.cy - y * s.R - r / 2, r);
    }
    for (let b = 0; b < buckets.length; b++) {
      const bk = buckets[b];
      if (!bk.length) continue;
      const c = b >= L ? acc : ink;
      ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + ((b % L) / (L - 1)).toFixed(3) + ")";
      ctx.beginPath();
      for (let i = 0; i < bk.length; i += 3) ctx.rect(bk[i], bk[i + 1], bk[i + 2], bk[i + 2]);
      ctx.fill();
    }
  };
  return loop(draw);
}

// drag: mouse turns and tilts; touch turns only, and only once a drag is clearly horizontal
function controls(kick) {
  let p = null;
  canvas.addEventListener("pointerdown", e => {
    if (e.button > 0) return;
    p = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), touch: e.pointerType !== "mouse", on: e.pointerType === "mouse" };
    if (p.on) { s.drag = p; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} canvas.classList.add("drag"); s.vy = 0; kick(); }
  });
  canvas.addEventListener("pointermove", e => {
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.on) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { p = null; return; }    // vertical: leave it to the page
      p.on = true; s.drag = p; s.vy = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} kick();
    }
    const now = performance.now(), dt = Math.max(1, now - p.t) / 1000, a = -dx / s.R;
    s.yaw += a; s.vy = Math.max(-3, Math.min(3, s.vy * 0.5 + (a / dt) * 0.5));
    if (!p.touch) s.pitch = Math.max(-1.2, Math.min(1.2, s.pitch + dy / s.R));
    p.x = e.clientX; p.y = e.clientY; p.t = now;
    kick();
  });
  const end = e => {
    if (!p || e.pointerId !== p.id) return;
    if (performance.now() - p.t > 80) s.vy = 0;
    if (calm.matches) s.vy = 0;
    p = null; s.drag = null; s.lastDrag = performance.now(); canvas.classList.remove("drag"); kick();
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

function filters(doc, kick) {
  if (!pills) return;
  for (const b of pills.querySelectorAll("button[data-type]")) {
    const t = b.dataset.type;
    if (t !== "all" && !doc.types[t]) { b.remove(); continue; }
    b.addEventListener("click", () => {
      for (const o of pills.querySelectorAll("button")) o.setAttribute("aria-pressed", String(o === b));
      TYPES.forEach((x, i) => { s.selT[i] = t === "all" || t === x ? 1 : 0; });
      s.allT = t === "all" ? 1 : 0;
      kick();
    });
  }
  pills.hidden = false;
}

let started = false;
const start = () => {
  if (started) return; started = true;
  fetch("data/globe.json?v=1").then(r => { if (!r.ok) throw new Error("globe.json: HTTP " + r.status); return r.json(); }).then(doc => {
    const data = points(doc);
    const kick = (!new URLSearchParams(location.search).has("globe2d") && webgl(data)) || canvas2d(data);
    if (!kick) return;
    controls(kick); filters(doc, kick); kick();
  }).catch(() => { started = false; });
};
const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "600px 0px" });
io.observe(canvas);
})();
