// Dotted waves in the top corners of the onboarding, after the dark banners on Mastercard's pages.
// Each wave is a line of small dots (a dashed stroke with round caps), bent by a slow wave field.
// A dark disc in the middle (behind the illustration) puts them out; the field drifts very slowly.
// Cheap on a phone: ~120 strokes a frame at 20 fps, paused when the onboarding is covered or hidden.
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
    // vignette the other way round (Jarek, 09.12): dots all around the edges, a dark disc in the middle behind the illustration puts them out
    mx.setTransform(dpr, 0, 0, dpr, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, W, H); mx.fillStyle = '#000'; mx.fillRect(0, 0, W, H);
    const cy = H * 0.36, g = mx.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.max(W, H) * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.42, 'rgba(0,0,0,0.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mx.globalCompositeOperation = 'destination-out'; mx.fillStyle = g; mx.fillRect(0, 0, W, H);
    // and they belong to the top: full at the top edge, gone by the text (Jarek, 09.12)
    const v = mx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.33, 'rgba(0,0,0,0.85)'); v.addColorStop(0.62, 'rgba(0,0,0,0)');   // lower than at first, but off the illustration (Jarek, 09.12)
    mx.globalCompositeOperation = 'destination-in'; mx.fillStyle = v; mx.fillRect(0, 0, W, H); mx.globalCompositeOperation = 'source-over'; draw(); }

  function draw() { if (!cv.width || !cv.height || !mask.width || !mask.height) return; /* a hidden copy (a preview) has no size: nothing to draw */ ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    const light = onb.classList.contains('v-light');
    // colour: white (default) or the brand's red -> orange -> yellow across the top (Jarek, 09.12)
    let ink = light ? 'rgba(20,20,19,0.46)' : 'rgba(246,242,236,0.38)';
    // a touch stronger on the plain dark onboarding ("Bez zdjęcia", Jarek, 09.12)
    const plain = !light && (localStorage.getItem('bc-preset-v2') || 'zdjecie') === 'poswiata';
    if ((localStorage.getItem('bc-waves-c') || 'brand') === 'brand') { const g = ctx.createLinearGradient(0, 0, W, H * 0.45), a = light ? 0.85 : plain ? 1 : 0.75;
      g.addColorStop(0, `rgba(235,0,27,${a})`); g.addColorStop(0.5, `rgba(255,95,0,${a})`); g.addColorStop(1, `rgba(247,158,27,${a})`); ink = g; }
    ctx.strokeStyle = ink; ctx.lineWidth = plain ? 3.2 : 2.1;   /* plain dark: stronger again (Jarek, 10.12) */ ctx.lineCap = 'round'; ctx.setLineDash([0.01, 5]);
    // lines over the whole screen, centred on it in the rotated frame; the mask decides where they show
    const R = Math.hypot(W, H) / 2 + 40, gap = 8, step = 18, ox = W / 2, oy = H / 2;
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
  function loop(now) { raf = requestAnimationFrame(loop); if (!visible()) return; if (now - last < 50) return; t += Math.min(0.1, (now - last) / 1000) * 0.18; last = now; draw(); }
  function apply() { cv.hidden = !on(); if (on()) { size(); if (!reduce && !raf) raf = requestAnimationFrame(loop); } }
  addEventListener('resize', () => { if (on()) size(); });
  addEventListener('bc-waves', apply); addEventListener('bc-waves-c', () => { if (on()) draw(); });
  new MutationObserver(() => { if (on()) draw(); }).observe(onb, { attributes: true, attributeFilter: ['class'] });
  apply();
}
