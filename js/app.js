const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const darkSubs = new URLSearchParams(location.search).get('sub') === 'dark';

const app = $('#app');
const intro = $('#intro');
const logo = $('#intro-logo');
const onb = $('#onb');
const canvas = $('#gl');
const area = $('#slides');
const slides = $$('.slide', onb);
const bars = $$('.stories__bar', onb);
const PRESET = ['s0', 's1', 's2'];

/* ---------------- 3D hero (falls back to nothing if WebGL fails) ---------------- */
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
window.addEventListener('resize', () => { if (app.classList.contains('has-sheet')) return; anchorHero(); hero && hero.go(PRESET[idx]); });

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

/* Swipe like a real app: text follows the finger, release snaps to a slide.
   Only horizontal; nothing else on the screen moves. */
let drag = null;
function setDrag(dx) {
  area.style.setProperty('--drag', `${dx}px`);
  area.style.setProperty('--dragA', Math.min(Math.abs(dx) / 260, 0.85));
  hero && hero.setDrag(dx / area.clientWidth);
}
area.addEventListener('pointerdown', (e) => {
  if (onb.classList.contains('is-pre')) return;
  drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, horiz: null };
  paused = true; area.classList.remove('is-settling');
  area.setPointerCapture(e.pointerId);
});
area.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (drag.horiz === null && Math.hypot(dx, dy) > 6) drag.horiz = Math.abs(dx) > Math.abs(dy);
  if (!drag.horiz) return;
  drag.dx = dx;
  setDrag(dx * 0.55);
});
function endDrag(e) {
  if (!drag) return;
  const { dx, t } = drag, dt = performance.now() - t; drag = null; paused = false;
  area.classList.add('is-settling');
  const velocity = Math.abs(dx) / Math.max(dt, 1);
  if (Math.abs(dx) > 60 || (Math.abs(dx) > 20 && velocity > 0.5)) {
    setDrag(0); goTo(idx + (dx < 0 ? 1 : -1));
  } else if (Math.abs(dx) < 6 && dt < 280 && e.type === 'pointerup') {
    setDrag(0);
    const r = area.getBoundingClientRect();
    goTo(idx + (e.clientX - r.left > r.width * 0.35 ? 1 : -1));
  } else {
    setDrag(0);
  }
}
area.addEventListener('pointerup', endDrag);
area.addEventListener('pointercancel', endDrag);
bars.forEach((b, n) => b.addEventListener('click', () => goTo(n)));

/* ---------------- Intro: red draws, yellow draws, colour fills, then hand over to 3D ---------------- */
let playing = false;
async function playIntro() {
  if (playing) return; playing = true;
  stopSlider(); await closeSheets();
  onb.classList.add('is-pre'); onb.classList.remove('gl-on');
  goTo(0);
  intro.hidden = false; intro.className = 'intro';

  if (reduce) {
    intro.hidden = true;
    if (hero) { anchorHero(); hero.go('s0', { snap: true }); hero.start(); onb.classList.add('gl-on'); }
    await frame(); onb.classList.remove('is-pre'); startSlider(); playing = false; return;
  }

  await frame();
  intro.classList.add('is-draw-a');        // first circle
  await wait(520);
  intro.classList.add('is-draw-b');        // second circle
  await wait(800);
  intro.classList.add('is-fill');          // colours fill one by one, lens last
  await wait(1150);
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
  if (hero) hero.go('s0', { k: 22 });
  await wait(360);
  onb.classList.remove('is-pre');
  await wait(700);
  intro.hidden = true;
  startSlider();
  playing = false;
}
$('#replay').addEventListener('click', playIntro);

/* ---------------- Light sheets: the tapped button grows into the sheet ---------------- */
let openSheet = null, openFrom = null;
const radiusOf = (el) => Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 28, el.getBoundingClientRect().height / 2);

async function morph(fromRect, toRect, r0, r1, dur) {
  const a = app.getBoundingClientRect();
  const m = document.createElement('div'); m.className = 'morph'; app.appendChild(m);
  const box = (r, rad) => ({ left: `${r.left - a.left}px`, top: `${r.top - a.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rad });
  const frames = [box(fromRect, r0), box(toRect, r1)];
  const anim = m.animate(frames, { duration: dur, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
  await anim.finished.catch(() => {});
  return m;
}

async function openSheetFrom(id, btn) {
  if (darkSubs) return openDark(id + '-dark');
  const sheet = document.getElementById(id); if (!sheet || openSheet) return;
  stopSlider();
  openSheet = sheet; openFrom = btn;
  sheet.hidden = false; sheet.classList.remove('is-open', 'is-closing');
  const target = sheet.getBoundingClientRect();
  sheet.style.visibility = 'hidden';
  app.classList.add('has-sheet');
  const from = btn.getBoundingClientRect();
  if (reduce) { sheet.style.visibility = ''; sheet.classList.add('is-open'); onSheetOpen(sheet); return; }
  const m = await morph(from, target, `${radiusOf(btn)}px`, '26px 26px 0 0', 560);
  sheet.style.visibility = '';
  await frame(); m.remove();
  sheet.classList.add('is-open');
  onSheetOpen(sheet);
}

// Instant close (used when the intro replays)
async function closeSheets() {
  const sheet = openSheet; if (!sheet) return;
  openSheet = null; openFrom = null; resetCardCheck();
  sheet.hidden = true; sheet.classList.remove('is-open', 'is-closing'); app.classList.remove('has-sheet');
}

// Sheet shrinks back into the button it came from
async function closeToButton() {
  const sheet = openSheet; if (!sheet) return;
  const btn = openFrom; openSheet = null; openFrom = null;
  resetCardCheck();
  if (reduce || !btn) { sheet.hidden = true; app.classList.remove('has-sheet'); startSlider(); return; }
  sheet.classList.add('is-closing');
  await wait(170);
  const a = app.getBoundingClientRect();
  const s = sheet.getBoundingClientRect();
  const m = document.createElement('div'); m.className = 'morph'; app.appendChild(m);
  sheet.hidden = true; sheet.classList.remove('is-open', 'is-closing');
  app.classList.remove('has-sheet');
  await frame();
  const b = btn.getBoundingClientRect();
  const box = (r, rad) => ({ left: `${r.left - a.left}px`, top: `${r.top - a.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rad });
  const isWhite = btn.classList.contains('btn--primary');
  const anim = m.animate([
    { ...box(s, '26px 26px 0 0'), opacity: 1 },
    { ...box(b, `${radiusOf(btn)}px`), opacity: isWhite ? 1 : 0 },
  ], { duration: 460, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
  await anim.finished.catch(() => {});
  m.animate([{ opacity: isWhite ? 1 : 0 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).finished.then(() => m.remove());
  startSlider();
}

$$('[data-go]').forEach((b) => b.addEventListener('click', () => openSheetFrom(b.dataset.go, b)));
$$('.sheet [data-back]').forEach((b) => b.addEventListener('click', closeToButton));
$$('[data-switch]').forEach((b) => b.addEventListener('click', async () => {
  const to = b.dataset.switch;
  const btn = $(`[data-go="${to}"]`);
  const cur = openSheet; cur.classList.add('is-closing'); await wait(170);
  cur.hidden = true; cur.classList.remove('is-open', 'is-closing');
  const next = document.getElementById(to); next.hidden = false; openSheet = next; openFrom = btn;
  await frame(); next.classList.add('is-open'); onSheetOpen(next);
}));

/* Card check demo: digits type themselves, bank result appears */
let ccTimer = 0;
function resetCardCheck() {
  clearTimeout(ccTimer);
  $('#cc-typed').textContent = ''; $('#cc-rest').textContent = '•••• ••••  •••• ••••';
  $('#cardcheck').classList.remove('is-focus'); $('#cc-result').classList.remove('is-on'); $('#cc-next').disabled = true;
}
function onSheetOpen(sheet) {
  if (sheet.id !== 'join') return;
  resetCardCheck();
  const digits = '5100 0012';
  const rest = '  •••• ••••';
  const cc = $('#cardcheck'); let n = 0;
  ccTimer = setTimeout(function type() {
    cc.classList.add('is-focus');
    n++;
    $('#cc-typed').textContent = digits.slice(0, n);
    $('#cc-rest').textContent = n >= digits.length ? rest : '•••• ••••  •••• ••••'.slice(n);
    if (n < digits.length) ccTimer = setTimeout(type, digits[n] === ' ' ? 40 : 95 + Math.random() * 60);
    else ccTimer = setTimeout(() => { cc.classList.remove('is-focus'); $('#cc-result').classList.add('is-on'); $('#cc-next').disabled = false; }, 450);
  }, 700);
}
$('#cardcheck').addEventListener('click', () => onSheetOpen($('#join')));

/* Backup: dark sub screens (?sub=dark) slide in from the right */
function openDark(id) {
  const el = document.getElementById(id); if (!el) return;
  stopSlider(); el.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
}
$$('.sub [data-back]').forEach((b) => b.addEventListener('click', () => {
  const el = b.closest('.sub'); el.classList.remove('is-open');
  el.addEventListener('transitionend', () => (el.hidden = true), { once: true });
  startSlider();
}));

/* ---------------- Start ---------------- */
await document.fonts.ready.catch(() => {});
playIntro();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
