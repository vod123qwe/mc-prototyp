// The AirDrop wave, after the lab's AI Wave (playground/lab-board/pieces/ai-wave) and its Comarch port (versions/1.0/ai.js).
// Same lens and timing: just behind the front things are pushed out, just ahead pulled in (the derivative of a gaussian along
// the radius), a bright rim on the front, a little light left behind it; the front starts fast, eases out, fades by the far corner.
// The lab bends a drawn surface and Comarch bends the page with an SVG backdrop filter, which Safari on iPhone does not do.
// So here the lens moves the real things on the screen: every word of the text, the pills, the terminal, the buttons.
// Each one is shifted (CSS `translate`, so it adds to whatever transform it already has) by the lens at its own centre.

const WAVE = { width: 46, amp: 8, dur: 1.9, glow: 0.85 };   // amp lower than the lab's 15: whole words move, not pixels, so they must not touch

export function createAirWave(root) {
  const cv = document.createElement('canvas'); cv.className = 'airwave'; cv.setAttribute('aria-hidden', 'true');
  root.appendChild(cv);
  const ctx = cv.getContext('2d');
  let waves = [], raf = 0, targets = [], box = null, tone = 'dark';

  function measure(list) {
    box = root.getBoundingClientRect();
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(box.width * d); cv.height = Math.round(box.height * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    targets = list.map((el) => { el.style.translate = ''; const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; });
  }
  const at = (w, now) => {
    const age = (now - w.t0) / 1000, t = Math.min(1, age / WAVE.dur);
    // the further it runs the more it fades: by time and by distance from where it started
    const rad = w.far * 1.12 * (1 - Math.pow(1 - t, 2.4));
    return { rad, s: w.k * Math.min(1, age / 0.12) * Math.pow(1 - t, 1.6) * (1 - 0.6 * Math.min(1, rad / w.far)), done: t >= 1 };
  };

  function frame(now) {
    ctx.clearRect(0, 0, box.width, box.height);
    const live = [];
    for (let i = waves.length - 1; i >= 0; i--) { if (now < waves[i].t0) continue; const st = at(waves[i], now); if (st.done) { waves.splice(i, 1); continue; } live.push({ ...waves[i], ...st }); }
    // the lens on each thing
    for (const t of targets) {
      let dx = 0, dy = 0, lift = 0;
      for (const w of live) {
        const ex = t.x - w.x, ey = t.y - w.y, L = Math.hypot(ex, ey) || 1, x = (L - w.rad) / WAVE.width;
        if (x < -3 || x > 3) continue;
        const g = Math.exp(-x * x), m = -2 * x * g * WAVE.amp * w.s;
        dx += (ex / L) * m; dy += (ey / L) * m; lift += g * w.s;
      }
      t.el.style.translate = dx || dy ? `${dx.toFixed(2)}px ${dy.toFixed(2)}px` : '';
      t.el.style.scale = lift > 0.01 ? (1 + lift * 0.035).toFixed(4) : '';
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
      // a soft warm white, with only a breath of colour at its edges
      const [c0, c1, c2] = L ? ['255,120,40', '255,95,0', '247,158,27'] : ['255,214,186', '255,246,238', '255,232,200'];
      rim.addColorStop(0, `rgba(${c0},0)`); rim.addColorStop(0.42, `rgba(${c0},${(a * 0.35).toFixed(3)})`); rim.addColorStop(0.5, `rgba(${c1},${a.toFixed(3)})`); rim.addColorStop(0.58, `rgba(${c2},${(a * 0.3).toFixed(3)})`); rim.addColorStop(1, `rgba(${c0},0)`);
      ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(w.x, w.y, r1, 0, 6.2832); ctx.arc(w.x, w.y, r0, 0, 6.2832, true); ctx.fill('evenodd');
    }
    if (waves.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, box.width, box.height); targets.forEach((t) => { t.el.style.translate = ''; t.el.style.scale = ''; }); }
  }

  return {
    // send one from a point on the screen (client coordinates), bending the given elements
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
    stop() { waves = []; },
    setTone(t) { tone = t; },
  };
}
