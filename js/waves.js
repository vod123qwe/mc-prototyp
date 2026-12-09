// Dotted waves in the top corners of the onboarding, after the dark banners on Mastercard's pages.
// Each wave is a line of small dots (a dashed stroke with round caps), bent by a slow wave field.
// A vignette keeps them to the top-left and top-right corners; the field drifts very slowly.
// Cheap on a phone: ~150 strokes a frame at 30 fps, paused when the onboarding is covered or hidden.
export function initWaves({ onb, app }) {
  const host = onb; // not .onb__bg: that layer is switched off in some presets
  const cv = document.createElement('canvas'); cv.className = 'waves'; cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);
  const ctx = cv.getContext('2d'), mask = document.createElement('canvas'), mx = mask.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0;
  const A = -0.5; // the waves' direction, about -28 degrees
  const ux = Math.cos(A), uy = Math.sin(A), px = -uy, py = ux;

  function size() { const r = onb.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = mask.width = Math.round(W * dpr); cv.height = mask.height = Math.round(H * dpr);
    // vignette: two soft pools in the top corners, nothing below the middle
    mx.setTransform(dpr, 0, 0, dpr, 0, 0); mx.clearRect(0, 0, W, H); mx.globalCompositeOperation = 'lighter';
    for (const cx of [-0.08 * W, 1.08 * W]) { const g = mx.createRadialGradient(cx, -0.06 * H, 0, cx, -0.06 * H, W * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); mx.fillStyle = g; mx.fillRect(0, 0, W, H); }
    mx.globalCompositeOperation = 'source-over'; draw(); }

  function draw() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    const light = onb.classList.contains('v-light');
    ctx.strokeStyle = light ? 'rgba(20,20,19,0.42)' : 'rgba(246,242,236,0.34)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.setLineDash([0.01, 3.4]);
    // lines over the whole screen, centred on it in the rotated frame; the mask decides where they show
    const R = Math.hypot(W, H) / 2 + 40, gap = 6, step = 14, ox = W / 2, oy = H / 2;
    for (let v = -R; v <= R; v += gap) {
      ctx.beginPath();
      for (let u = -R; u <= R; u += step) {
        const bend = 22 * Math.sin(u * 0.009 + v * 0.012 + t) * (0.55 + 0.45 * Math.sin(v * 0.006 + 0.8)) + 12 * Math.sin(u * 0.0035 - v * 0.004 - t * 0.6);
        const x = ox + u * ux + (v + bend) * px, y = oy + u * uy + (v + bend) * py;
        if (u === -R) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0); ctx.globalCompositeOperation = 'source-over'; }

  const on = () => localStorage.getItem('bc-waves') !== 'off';
  const visible = () => on() && !document.hidden && !app.classList.contains('has-sheet');
  function loop(now) { raf = requestAnimationFrame(loop); if (!visible()) return; if (now - last < 33) return; t += Math.min(0.1, (now - last) / 1000) * 0.18; last = now; draw(); }
  function apply() { cv.hidden = !on(); if (on()) { size(); if (!reduce && !raf) raf = requestAnimationFrame(loop); } }
  addEventListener('resize', () => { if (on()) size(); });
  addEventListener('bc-waves', apply);
  new MutationObserver(() => { if (on()) draw(); }).observe(onb, { attributes: true, attributeFilter: ['class'] });
  apply();
}
