const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const app = $('#app');
const intro = $('#intro');
const logo = $('#intro-logo');
const onb = $('#onb');
const canvas = $('#gl');
const slides = $$('.slide', onb);
const bars = $$('.stories__bar', onb);
const PRESET = ['s0', 's1', 's2'];

/* ---------------- 3D hero (optional: falls back to flat if WebGL fails) ---------------- */
let hero = null;
try {
  const { createScene } = await import('./scene.js');
  hero = createScene(canvas);
} catch (e) {
  console.warn('3D hero unavailable', e);
}
function anchorHero() {
  if (!hero) return;
  hero.resize();
  const v = slides[0].querySelector('.slide__visual').getBoundingClientRect();
  const c = canvas.getBoundingClientRect();
  hero.setHeroAnchor(v.left - c.left + v.width / 2, v.top - c.top + v.height / 2, v.width, v.height);
}
window.addEventListener('resize', () => { anchorHero(); hero && hero.go(PRESET[idx]); });

/* ---------------- Slider (stories) ---------------- */
const SLIDE_MS = 5200;
let idx = 0, elapsed = 0, running = false, paused = false, last = 0, raf = 0;

function goTo(i) {
  idx = (i + slides.length) % slides.length;
  elapsed = 0;
  slides.forEach((s, n) => s.classList.toggle('is-active', n === idx));
  bars.forEach((b, n) => b.style.setProperty('--p', n < idx ? 1 : 0));
  if (hero && !onb.classList.contains('is-pre')) hero.go(PRESET[idx]);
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

/* ---------------- Intro: draw -> fill -> hollow -> hand over to 3D ---------------- */
let playing = false;
async function playIntro() {
  if (playing) return; playing = true;
  stopSlider(); closeSubs(true);
  onb.classList.add('is-pre'); onb.classList.remove('gl-on');
  goTo(0);
  intro.hidden = false; intro.className = 'intro';

  if (reduce) {
    intro.hidden = true;
    if (hero) { anchorHero(); hero.go('s0', { snap: true }); hero.start(); onb.classList.add('gl-on'); }
    await frame(); onb.classList.remove('is-pre'); startSlider(); playing = false; return;
  }

  await frame();
  intro.classList.add('is-draw');          // outlines draw from the outside in
  await wait(620);
  intro.classList.add('is-fill');          // colour fills, lens appears
  await wait(1000);
  intro.classList.add('is-hollow');        // colour leaves, outlines stay
  await wait(520);

  if (hero) {
    anchorHero();
    hero.introFrom(logo.getBoundingClientRect(), canvas.getBoundingClientRect());
    hero.start(); hero.renderOnce();
    onb.classList.add('gl-on');            // rings take over the exact spot of the outlines
  }
  intro.classList.add('is-out');
  await wait(120);
  if (hero) hero.go('s0', { k: 22 });       // rings rise and turn into 3D, softly
  await wait(360);
  onb.classList.remove('is-pre');          // text and buttons follow the rings
  await wait(700);
  intro.hidden = true;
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
await document.fonts.ready.catch(() => {});
playIntro();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
