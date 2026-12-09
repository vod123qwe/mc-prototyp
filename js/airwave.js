// The AirDrop wave, after the lab's AI Wave (playground/lab-board/pieces/ai-wave) and its Comarch port (versions/1.0/ai.js).
// A real lens again (Jarek, 09.12: "it used to bend things, now it moves them"): just behind the front the picture is
// pushed out, just ahead pulled in (the derivative of a gaussian along the radius); red, green and blue are bent by
// slightly different amounts, so the edge splits into a rainbow. Comarch bent the page with an SVG *backdrop* filter,
// which Safari on iPhone does not do; here the same SVG filter is put on the onboarding itself (a plain `filter`), only
// while a wave runs. A bright rim and a little light behind the front are drawn on a canvas. The front starts fast,
// eases out and fades by the far corner. Where SVG filters on HTML are missing, the things themselves move (old way).

const WAVE = { width: 46, amp: 15, dur: 1.9, glow: 0.85, scale: 64 };   // amp in px like the lab; scale = the map's range in px
const MAPK = 4;                                                          // the displacement map at a quarter of the resolution
let uid = 0;

export function createAirWave(root) {
  const cv = document.createElement('canvas'); cv.className = 'airwave'; cv.setAttribute('aria-hidden', 'true');
  root.appendChild(cv);
  const ctx = cv.getContext('2d');
  // the lens: one SVG filter, three displacements (R, G, B) screened back together
  const id = `mcw-lens-${++uid}`, NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute'; defs.style.pointerEvents = 'none';
  defs.innerHTML = `<filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" color-interpolation-filters="sRGB">
    <feImage x="0" y="0" width="100" height="100" preserveAspectRatio="none" result="map"/>
    ${[[1.15, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'], [1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'], [0.85, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']]
      .map(([k, m], i) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(WAVE.scale * k).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${i}"/><feColorMatrix in="d${i}" type="matrix" values="${m}" result="c${i}"/>`).join('')}
    <feBlend in="c0" in2="c1" mode="screen" result="c01"/><feBlend in="c01" in2="c2" mode="screen"/></filter>`;
  document.body.appendChild(defs);
  const filt = defs.querySelector('filter'), feImg = defs.querySelector('feImage'), map = document.createElement('canvas'), mctx = map.getContext('2d');
  let waves = [], raf = 0, targets = [], box = null, tone = 'dark';
  // a lens needs SVG filters on HTML; everything current has them, but keep the old way as a fallback
  const lensOk = !!(window.CSS && CSS.supports && CSS.supports('filter', `url(#${id})`));

  function measure(list) {
    box = root.getBoundingClientRect();
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(box.width * d); cv.height = Math.round(box.height * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    map.width = Math.ceil(box.width / MAPK); map.height = Math.ceil(box.height / MAPK);
    [filt, feImg].forEach((n) => { n.setAttribute('width', box.width); n.setAttribute('height', box.height); });
    targets = lensOk ? [] : list.map((el) => { el.style.translate = ''; const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; });
  }
  const at = (w, now) => {
    const age = (now - w.t0) / 1000, t = Math.min(1, age / WAVE.dur);
    // the further it runs the more it fades: by time and by distance from where it started
    const rad = w.far * 1.12 * (1 - Math.pow(1 - t, 2.4));
    return { rad, s: w.k * Math.min(1, age / 0.12) * Math.pow(1 - t, 1.6) * (1 - 0.6 * Math.min(1, rad / w.far)), done: t >= 1 };
  };
  // the displacement map: 128 = no shift; the filter samples P + shift, the lens wants P - shift, hence the minus
  function paintMap(live) {
    const W = map.width, H = map.height, img = mctx.createImageData(W, H), D = img.data, S = WAVE.scale;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const X = px * MAPK + MAPK / 2, Y = py * MAPK + MAPK / 2; let dx = 0, dy = 0;
      for (const w of live) {
        const ex = X - w.x, ey = Y - w.y, L = Math.hypot(ex, ey) || 1, x = (L - w.rad) / WAVE.width;
        if (x < -3 || x > 3) continue;
        const m = -2 * x * Math.exp(-x * x) * WAVE.amp * w.s; dx += (ex / L) * m; dy += (ey / L) * m;
      }
      const o = (py * W + px) * 4;
      D[o] = Math.max(0, Math.min(255, 128 - (dx / S) * 255)); D[o + 1] = Math.max(0, Math.min(255, 128 - (dy / S) * 255)); D[o + 2] = 128; D[o + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);
    const url = map.toDataURL(); feImg.setAttribute('href', url); feImg.setAttributeNS('http://www.w3.org/1999/xlink', 'href', url);
  }

  function frame(now) {
    ctx.clearRect(0, 0, box.width, box.height);
    const live = [];
    for (let i = waves.length - 1; i >= 0; i--) { if (now < waves[i].t0) continue; const st = at(waves[i], now); if (st.done) { waves.splice(i, 1); continue; } live.push({ ...waves[i], ...st }); }
    if (lensOk) { if (live.length) { paintMap(live); root.style.filter = `url(#${id})`; } else root.style.filter = ''; }
    else for (const t of targets) {   // fallback: the things move instead of the picture bending
      let dx = 0, dy = 0;
      for (const w of live) { const ex = t.x - w.x, ey = t.y - w.y, L = Math.hypot(ex, ey) || 1, x = (L - w.rad) / WAVE.width; if (x < -3 || x > 3) continue;
        const m = -2 * x * Math.exp(-x * x) * 8 * w.s; dx += (ex / L) * m; dy += (ey / L) * m; }
      t.el.style.translate = dx || dy ? `${dx.toFixed(2)}px ${dy.toFixed(2)}px` : '';
    }
    // the rim and the light behind it (as in Comarch), warm white on the dark ground
    for (const w of live) {
      if (w.s <= 0 || w.rad <= 0) continue;
      const wd = WAVE.width;
      const g = ctx.createRadialGradient(w.x, w.y, Math.max(0, w.rad - wd * 12), w.x, w.y, Math.max(1, w.rad + wd * 0.6));
      const L = tone === 'light';   // on cream a white rim would vanish: there it is a soft warm orange
      const wash = L ? '255,150,80' : '255,240,225';
      g.addColorStop(0, `rgba(${wash},0)`); g.addColorStop(0.62, `rgba(${wash},${(0.022 * w.s * WAVE.glow).toFixed(3)})`); g.addColorStop(1, `rgba(${wash},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w.x, w.y, w.rad + wd * 0.6, 0, 6.2832); ctx.fill();
      const r0 = Math.max(0, w.rad - wd * 1.2), r1 = w.rad + wd * 1.2, rim = ctx.createRadialGradient(w.x, w.y, r0, w.x, w.y, r1), a = (L ? 0.2 : 0.14) * w.s * WAVE.glow;
      const [c0, c1, c2] = L ? ['255,120,40', '255,95,0', '247,158,27'] : ['255,214,186', '255,246,238', '255,232,200'];
      rim.addColorStop(0, `rgba(${c0},0)`); rim.addColorStop(0.42, `rgba(${c0},${(a * 0.35).toFixed(3)})`); rim.addColorStop(0.5, `rgba(${c1},${a.toFixed(3)})`); rim.addColorStop(0.58, `rgba(${c2},${(a * 0.3).toFixed(3)})`); rim.addColorStop(1, `rgba(${c0},0)`);
      ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(w.x, w.y, r1, 0, 6.2832); ctx.arc(w.x, w.y, r0, 0, 6.2832, true); ctx.fill('evenodd');
    }
    if (waves.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, box.width, box.height); root.style.filter = ''; targets.forEach((t) => { t.el.style.translate = ''; }); }
  }

  return {
    // send one from a point on the screen (client coordinates); the list is only used by the fallback
    // a few waves one after another, each one fainter (like the rings it replaces)
    send(cx, cy, list, { count = 3, gap = 260, falloff = 0.62 } = {}) {
      measure(list);
      const x = cx - box.left, y = cy - box.top;
      const far = Math.max(Math.hypot(x, y), Math.hypot(box.width - x, y), Math.hypot(x, box.height - y), Math.hypot(box.width - x, box.height - y));
      const now = performance.now();
      waves = waves.slice(-2);
      for (let i = 0; i < count; i++) waves.push({ x, y, far, t0: now + i * gap, k: Math.pow(falloff, i) });
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() { waves = []; root.style.filter = ''; },
    setTone(t) { tone = t; },
    // for checks: freeze a frame t seconds after a wave from (cx, cy)
    _freeze(cx, cy, t) { measure([]); const x = cx - box.left, y = cy - box.top, far = Math.max(Math.hypot(x, y), Math.hypot(box.width - x, box.height - y));
      waves = [{ x, y, far, t0: performance.now() - t * 1000, k: 1 }]; cancelAnimationFrame(raf); raf = 0; frame(performance.now()); cancelAnimationFrame(raf); raf = 0; },
  };
}
