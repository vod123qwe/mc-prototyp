(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const app = $('#app');
  const intro = $('#intro');
  const logo = $('#intro-logo');
  const onb = $('#onb');
  const slides = $$('.slide', onb);
  const bars = $$('.stories__bar', onb);

  /* ---------------- Slider (stories) ---------------- */
  const SLIDE_MS = 5000;
  let idx = 0, elapsed = 0, running = false, paused = false, last = 0, raf = 0;

  function goTo(i) {
    idx = (i + slides.length) % slides.length;
    elapsed = 0;
    slides.forEach((s, n) => {
      s.classList.toggle('is-active', n === idx);
      s.classList.toggle('is-left', n < idx);
    });
    bars.forEach((b, n) => b.style.setProperty('--p', n < idx ? 1 : 0));
  }
  function tick(t) {
    const dt = last ? t - last : 0; last = t;
    if (!paused) elapsed += dt;
    bars[idx].style.setProperty('--p', Math.min(elapsed / SLIDE_MS, 1));
    if (elapsed >= SLIDE_MS) goTo(idx + 1);
    raf = requestAnimationFrame(tick);
  }
  function startSlider() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(tick); }
  function stopSlider() { running = false; cancelAnimationFrame(raf); }

  // tap left/right, swipe, hold to pause
  let downX = 0, downT = 0;
  const area = $('#slides');
  area.addEventListener('pointerdown', (e) => { downX = e.clientX; downT = performance.now(); paused = true; });
  area.addEventListener('pointercancel', () => { paused = false; });
  area.addEventListener('pointerup', (e) => {
    paused = false;
    const dx = e.clientX - downX, dt = performance.now() - downT;
    if (Math.abs(dx) > 40) return goTo(idx + (dx < 0 ? 1 : -1));
    if (dt < 280) {
      const r = area.getBoundingClientRect();
      goTo(idx + (e.clientX - r.left > r.width * 0.35 ? 1 : -1));
    }
  });
  bars.forEach((b, n) => b.addEventListener('click', () => goTo(n)));

  /* ---------------- Intro: signet -> lens mask ---------------- */
  function lensBox() {
    const r = logo.getBoundingClientRect(), a = app.getBoundingClientRect();
    return {
      cx: r.left - a.left + r.width / 2,
      cy: r.top - a.top + r.height / 2,
      w: (r.width * 40) / 160,
      h: (r.height * 80) / 100,
    };
  }
  function setMask(k, b) {
    const w = b.w * k, h = b.h * k;
    const size = `${w}px ${h}px`, pos = `${b.cx - w / 2}px ${b.cy - h / 2}px`;
    onb.style.webkitMaskSize = size; onb.style.maskSize = size;
    onb.style.webkitMaskPosition = pos; onb.style.maskPosition = pos;
  }
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function openLens(b, dur) {
    return new Promise((res) => {
      const a = app.getBoundingClientRect();
      const K = (Math.max(a.width, a.height) * 3.2) / b.w;
      const tint = document.createElement('div');
      tint.className = 'onb__tint'; onb.appendChild(tint);
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        setMask(1 + (K - 1) * easeInOut(p), b);
        tint.style.opacity = String(Math.max(0, 1 - p / 0.55));
        if (p < 1) requestAnimationFrame(step); else { tint.remove(); res(); }
      };
      requestAnimationFrame(step);
    });
  }

  let playing = false;
  async function playIntro() {
    if (playing) return; playing = true;
    stopSlider(); closeSubs(true); goTo(0);
    onb.classList.add('is-pre');
    onb.classList.remove('is-masked');
    onb.style.visibility = 'hidden';
    intro.hidden = false;
    intro.className = 'intro';

    if (reduce) {
      intro.hidden = true; onb.style.visibility = '';
      await frame(); onb.classList.remove('is-pre'); startSlider(); playing = false; return;
    }

    await frame();
    intro.classList.add('is-in');
    await wait(950);
    intro.classList.add('is-tracing');
    await wait(1250);

    const b = lensBox();
    setMask(1, b);
    onb.classList.add('is-masked');
    onb.style.visibility = '';
    intro.classList.add('is-out');
    await openLens(b, 1050);

    onb.classList.remove('is-masked');
    ['webkitMaskSize', 'maskSize', 'webkitMaskPosition', 'maskPosition'].forEach((p) => (onb.style[p] = ''));
    intro.hidden = true;
    await frame();
    onb.classList.remove('is-pre');
    startSlider();
    playing = false;
  }
  $('#replay').addEventListener('click', playIntro);

  /* ---------------- Sub screens ---------------- */
  function openSub(id) {
    const el = document.getElementById(id); if (!el) return;
    stopSlider(); el.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
  }
  function closeSubs(instant) {
    $$('.sub.is-open').forEach((el) => {
      el.classList.remove('is-open');
      if (instant) el.hidden = true;
      else el.addEventListener('transitionend', () => (el.hidden = true), { once: true });
    });
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => openSub(b.dataset.go)));
  $$('[data-back]').forEach((b) => b.addEventListener('click', () => { closeSubs(); startSlider(); }));

  /* ---------------- Start ---------------- */
  playIntro();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
