const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// decided (Jarek, 09.12), so no longer switchable: tabs for card/e-mail, labels above, outline fields, dots on in brand colours, light sub screens
['bc-login-fl', 'bc-login-fv', 'bc-waves', 'bc-waves-c', 'bc-subs'].forEach((k) => localStorage.removeItem(k));   // bc-login-sw is a variant again (Jarek, 10.12)   // + state art: the pill with dots
let darkSubs = new URLSearchParams(location.search).get('sub') === 'dark' || localStorage.getItem('bc-subs') === 'dark';

const app = $('#app');
const intro = $('#intro');
const logo = $('#intro-logo');
const onb = $('#onb');
const canvas = $('#gl');
const area = $('#slides');
const slides = $$('.slide', onb);
const bars = $$('.stories__bar', onb);
const PRESET = ['s0', 's1', 's2'];
/* Titles: split into words so they can rise one after another */
let wordIdx = 0;
// lead text: one span per word too, so the AirDrop wave can bend it word by word
$$('.slide__lead').forEach((p) => { p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="wv">${w}</span>`).join(' '); });
$$('.slide__title').forEach((t) => { wordIdx = 0; $$('.ln > span', t).forEach((line) => { line.innerHTML = line.textContent.split(' ').map((w) => `<span class="w" style="--wi:${wordIdx++}">${w}</span>`).join(' '); }); });
const qv = new URLSearchParams(location.search).get('v');
const VARIANTS = ['foto', '3d', 'render', 'kontekst', 'jasny'];
const storedV = localStorage.getItem('bc-variant-v3');
let variant = VARIANTS.includes(qv) ? qv : (VARIANTS.includes(storedV) ? storedV : 'kontekst');
// ready presets (the panel offers only these): [look, background]. Slide 1 is always the terminal, text centred, AirDrop wave.
// 'Lekkie tło' dropped (Jarek, 09.12); a stored 'tlo' falls back to the default
const PRESETS = { zdjecie: ['kontekst', 'photo'], poswiata: ['kontekst', 'glow'], jasny: ['jasny', 'glow'], 'marka-wideo': ['jasny', 'glow'] };   // the still photo look dropped (Jarek, 09.12)   // marka: light, photos in circles and pills (Jarek, 09.12)
let preset = PRESETS[localStorage.getItem('bc-preset-v2')] ? localStorage.getItem('bc-preset-v2') : 'zdjecie';   // default: dark with a photo (Jarek, 10.12)
if (!VARIANTS.includes(qv)) variant = PRESETS[preset][0];
const ph = $('#ph'), phImgs = $$('.ph__img'), phChips = $$('.ph__chip');
const rvid = $('#rvid');
/* Light chrome (status bar, page and home-indicator area) when the visible screen is light */
const themeMeta = document.querySelector('meta[name="theme-color"]');
function setThemeColor(c) { if (themeMeta) themeMeta.setAttribute('content', c); }
function syncChrome(sheetOpen) {
  const open = sheetOpen === undefined ? app.classList.contains('has-sheet') : sheetOpen;
  const light = open || variant === 'jasny';
  const brand = !open && variant === 'jasny' && preset === 'marka-wideo';   // the light look with video sits on pure white
  document.documentElement.classList.toggle('is-light', light); document.documentElement.classList.toggle('is-brand', brand);
  setThemeColor(open || brand ? '#FFFFFF' : light ? '#FBF9F6' : '#141413');
}
let bstage = null;   // the morphing stage of the light brand look with video (js/brandstage.js)
function applyVariant() {
  onb.classList.toggle('v-foto', variant === 'foto');
  onb.classList.toggle('v-render', variant === 'render');
  onb.classList.toggle('v-ctx', variant === 'kontekst' || variant === 'jasny');
  onb.classList.toggle('v-light', variant === 'jasny');
  const brand = variant === 'jasny' && /^marka/.test(preset), vids = brand && preset === 'marka-wideo';
  onb.classList.toggle('v-brand', brand); onb.classList.toggle('v-video', vids);
  // the clips load only in the video look; each plays on its loop (4 s there and back, so the loop has no cut)
  if (bstage) bstage.setOn(vids);
  syncChrome();
  if (rvid) { if (variant === 'render') rvid.play().catch(() => {}); else rvid.pause(); }
}
applyVariant();

/* ---------------- 3D hero (falls back to nothing if WebGL fails) ---------------- */
let hero = null;
try {
  const { createScene } = await import('./scene.js');
  hero = createScene(canvas);
} catch (e) {
  console.warn('3D hero unavailable', e);
}
const use3d = () => hero && variant === '3d';
let card3d = null;
const c3dCanvas = $('#c3d');
try {
  const { createCard } = await import('./card3d.js');
  card3d = createCard(c3dCanvas, { texUrl: 'assets/card-metal.jpg' });
} catch (e) { console.warn('3D card unavailable', e); }
let dustOn = localStorage.getItem('bc-dust') !== 'off';
let s1 = 'tap';
let txtAlign = 'center';
let bgMode = PRESETS[preset][1];
function applyOnbOpts() { onb.classList.toggle('s1-tap', s1 === 'tap'); onb.classList.toggle('txt-center', txtAlign === 'center'); onb.classList.toggle('bg-photo', bgMode === 'photo'); onb.classList.toggle('bg-discs', bgMode === 'discs'); }
applyOnbOpts();
const useCard = () => card3d && variant === 'kontekst' && s1 === 'card3d';
// slide 1: the moment the card touches the terminal (CSS: 200 ms + 36 % of 3.4 s), an AirDrop wave runs out over the screen
let airwave = null, waveMode = 'rings', tapT = 0;   // back to the first, quieter rings from the terminal (Jarek, 10.12); 'airdrop' is the lens wave
import('./brandstage.js').then(({ createBrandStage }) => { bstage = createBrandStage(onb); bstage.jump(idx); bstage.setOn(onb.classList.contains('v-video')); }).catch((e) => console.warn('brand stage', e));
import('./airwave.js').then(({ createAirWave }) => { airwave = createAirWave(onb); onb._wave = airwave; airwave.setTone(variant === 'jasny' ? 'light' : 'dark'); }).catch((e) => console.warn('wave unavailable', e));
function applyWave() { onb.classList.toggle('wave-air', waveMode === 'airdrop'); }
applyWave();
function kickTap() {
  clearTimeout(tapT);
  if (!(idx === 0 && s1 === 'tap' && (variant === 'kontekst' || variant === 'jasny') && !/^marka/.test(preset) && !onb.classList.contains('is-pre'))) return;   // no terminal and no wave in 'marka'
  tapT = setTimeout(() => {
    if (!airwave || waveMode !== 'airdrop' || idx !== 0 || app.classList.contains('has-sheet')) return;
    const sc = $('.tap__screen').getBoundingClientRect();
    const list = [...$$('.slide.is-active .slide__title .w'), ...$$('.slide.is-active .slide__lead .wv'), ...$$('.onb__actions .btn'), $('#replay'), ...$$('.stories__bar'), $('.tap__term'), $('.tap__pt')].filter(Boolean);
    airwave.send(sc.left + sc.width / 2, sc.top + sc.height / 2, list);
  }, 200 + 3400 * 0.36);
}
function syncCard() {
  fitTap(); kickTap();
  $('.ctx--pay').classList.toggle('is-gl', !!useCard());
  if (!useCard()) { card3d && card3d.stop(); return; }
  card3d.setDust(dustOn);
  const on = idx === 0 && !onb.classList.contains('is-pre') && !app.classList.contains('has-sheet');
  card3d.show(on);
  if (on || idx !== 0) card3d.start();
  if (!on) card3d.stop();
}
window.addEventListener('resize', () => card3d && card3d.resize());
// slide 1 terminal scene: fit it to the room above the text (330 px tall at full size, a little air kept)
function fitTap() {
  const v = $('.ctx--tap')?.parentElement, txt = v && v.parentElement.querySelector('.slide__text'); if (!v || !txt) return;
  // the room: from under the header to just above the text. The content runs from the risen points (157 px above the
  // scene's centre) to the terminal's foot (142 px below), so it is fitted and centred on that span, not on the box
  const vr = v.getBoundingClientRect(), top = Math.max(vr.top, $('.onb__top').getBoundingClientRect().bottom + 10), bottom = txt.getBoundingClientRect().top - 14;
  const avail = bottom - top; if (avail <= 0) return;
  onb.style.setProperty('--vis-cy', `${((top + bottom) / 2 - onb.getBoundingClientRect().top).toFixed(1)}px`);   // the middle of the illustration's room, for the photo's dark disc
  const k = Math.max(0.4, Math.min(1.1, (avail - 24) / 300, (vr.width + 24) / 330));   // a little bigger where the room allows, so the gap under it closes
  // sit a little high: whatever room is left over goes mostly under the terminal, up to 28 px
  const spare = Math.max(0, avail - 300 * k), centreY = (top + bottom) / 2 + 7.5 * k - Math.min(12, spare / 2);
  onb.style.setProperty('--tap-s', k.toFixed(3));
  onb.style.setProperty('--tap-y', `${(centreY - (vr.top + vr.height / 2)).toFixed(1)}px`);
}
window.addEventListener('resize', fitTap); requestAnimationFrame(fitTap);
function anchorHero() {
  if (!use3d()) return;
  hero.resize();
  const v = slides[0].querySelector('.slide__visual').getBoundingClientRect();
  const c = canvas.getBoundingClientRect();
  hero.setHeroAnchor(v.left - c.left + v.width / 2, v.top - c.top + v.height / 2, v.width, v.height);
}
window.addEventListener('resize', () => { if (app.classList.contains('has-sheet')) return; anchorHero(); use3d() && hero.go(PRESET[idx]); });

/* ---------------- Slider (stories) ---------------- */
const SLIDE_MS = 5200;
let idx = 0, elapsed = 0, running = false, paused = false, last = 0, raf = 0;

function goTo(i) {
  idx = (i + slides.length) % slides.length;
  elapsed = 0;
  slides.forEach((s, n) => s.classList.toggle('is-active', n === idx));
  bars.forEach((b, n) => b.style.setProperty('--p', n < idx ? 1 : 0));
  if (use3d() && !onb.classList.contains('is-pre')) hero.go(PRESET[idx]);
  phImgs.forEach((el, n) => el.classList.toggle('is-active', n === idx));
  document.querySelectorAll('.bgph__img').forEach((el, n) => el.classList.toggle('is-active', n === idx));
  onb.style.setProperty('--amb-x', ['0px', '18px', '-22px'][idx]); onb.style.setProperty('--amb-y', ['0px', '14px', '-6px'][idx]);
  phChips.forEach((el, n) => el.classList.toggle('is-active', n === idx));
  onb.style.setProperty('--lx', ['0px', '46px', '-34px'][idx]);
  countUp();
  if (typeof syncCard === 'function' && card3d) syncCard();
  onb.style.setProperty('--rv-s', ['1', '0.93', '1.05'][idx]);
  if (bstage) bstage.goTo(idx);
}
function countUp() {
  const els = $$('.ctx-count', slides[idx]); if (!els.length || !(variant === 'kontekst' || variant === 'jasny')) return; const el = els[0];
  const to = +el.dataset.to, t0 = performance.now() + 250, dur = 1700;
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  (function f(now) { const p = Math.min(Math.max((now - t0) / dur, 0), 1); const v = Math.round(to * ease(p)).toLocaleString('pl-PL'); els.forEach((e) => (e.textContent = v)); if (p < 1) requestAnimationFrame(f); })(performance.now());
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
  if (use3d()) hero.setDrag(dx / area.clientWidth);
  if (useCard()) card3d.setDrag(dx / area.clientWidth);
  onb.classList.toggle('is-dragging', dx !== 0);
  onb.style.setProperty('--dragx', `${dx}px`);
  if (bstage) bstage.setDrag(dx);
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
  goTo(0); if (card3d) card3d.show(false, { instant: true });
  intro.hidden = false; intro.className = 'intro' + (variant === 'jasny' ? ' intro--light' : '');

  if (reduce) {
    intro.hidden = true;
    if (use3d()) { anchorHero(); hero.go('s0', { snap: true }); hero.start(); onb.classList.add('gl-on'); }
    await frame(); onb.classList.remove('is-pre'); syncCard(); startSlider(); playing = false; return;
  }

  await frame();
  intro.classList.add('is-draw-a');        // first circle
  await wait(520);
  intro.classList.add('is-draw-b');        // second circle
  await wait(800);
  intro.classList.add('is-fill');          // colours fill one by one, lens last
  await wait(1150);

  if (use3d()) {
    anchorHero();
    hero.introFrom(logo.getBoundingClientRect(), canvas.getBoundingClientRect());
    hero.start(); hero.renderOnce();
    onb.classList.add('gl-on');
    intro.classList.add('is-out');
    await wait(120); hero.go('s0', { k: 22 }); await wait(360);
    onb.classList.remove('is-pre');
    await wait(700);
  } else {
    // a light hand-over (Jarek, 09.12): the symbol and the name fade and settle a little, the onboarding comes in under them.
    // No flight of the symbol to the header any more.
    intro.classList.add('is-leave');
    await wait(240);
    onb.classList.remove('is-pre');      // header, text and the card arrive as the splash lets go
    syncCard();
    intro.classList.add('is-out');
    await wait(560);
    intro.classList.remove('is-leave');
  }
  intro.hidden = true;
  startSlider();
  playing = false;
}
let lp = 0, longPressed = false;
const brandBtn = $('#replay');
brandBtn.addEventListener('pointerdown', () => { longPressed = false; lp = setTimeout(() => { longPressed = true; openPanel(); }, 550); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => brandBtn.addEventListener(ev, () => clearTimeout(lp)));
brandBtn.addEventListener('click', () => { if (!longPressed) playIntro(); });
brandBtn.addEventListener('contextmenu', (e) => e.preventDefault());
$('#devzone').addEventListener('click', () => openPanel());
// Phone (Jarek, 10.12): holding a finger in the top-right corner, where a screen's secondary icon sits, opens the panel on "Ekran" (the variants).
// Invisible and non-blocking: quick taps there still reach the bell or whatever sits in the corner; after a hold that button is not pressed.
{ let t = 0, x0 = 0, y0 = 0, fired = false; const app = document.querySelector('.app');
  addEventListener('pointerdown', (e) => { const r = app.getBoundingClientRect(); fired = false;
    if (e.clientX < r.right - 88 || e.clientY > r.top + 132) return; x0 = e.clientX; y0 = e.clientY; clearTimeout(t);
    t = setTimeout(() => { t = 0; fired = true; openPanel('screen'); }, 560); }, true);
  addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { clearTimeout(t); t = 0; } }, true);
  addEventListener('pointerup', () => { clearTimeout(t); t = 0; if (fired) addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); }, true);
  addEventListener('pointercancel', () => { clearTimeout(t); t = 0; }, true);
  addEventListener('contextmenu', (e) => { if (fired || t) e.preventDefault(); }, true); }
// confirmations and small information: the dark toast from js/ui.js (kind 'ok' with a tick, 'info' with an i)
function toast(msg, kind = 'ok', ms, sub) { import('./ui.js').then(({ showToast }) => showToast($('#toast'), msg, kind, ms, sub)); }

/* Segmented control on the login screen */
$$('.seg button').forEach((b) => b.addEventListener('click', () => {
  const seg = b.closest('.seg'), v = b.dataset.seg;
  seg.classList.toggle('is-mail', v === 'mail');
  $$('button', seg).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  $$('.seg-pane').forEach((p) => (p.hidden = p.dataset.segPane !== v));
}));
/* Two-finger tap anywhere opens the panel (iOS does not always pass status-bar taps to web apps) */
let twoT = 0;
document.addEventListener('touchstart', (e) => { if (e.touches.length === 2) twoT = performance.now(); }, { passive: true });
document.addEventListener('touchend', (e) => { if (twoT && e.touches.length === 0 && performance.now() - twoT < 400) { twoT = 0; openPanel(); } }, { passive: true });
/* Prototype panel: this screen first, global settings next to it */
const panel = $('#panel');
let loginV = 'segment';   // the Karta / E-mail switch with fields is the login (Jarek 09.12); the older layouts stay in the code, out of the panel
let cardV = localStorage.getItem('bc-card') || 'pole';
function applyScreens() {
  $('#login').classList.toggle('login--lista', loginV === 'lista');
  $('#login').dataset.lv = loginV;
  $('#join').classList.toggle('card--podglad', cardV === 'podglad');
}
applyScreens();
// The prototype panel: one scrolling list, grouped by screen, the screen you are on first.
// Short choices are segments, longer ones a list with a tick, on/off a switch.
const scn = (k, d) => localStorage.getItem(k) || d;
const fire = (k, v, ev) => { localStorage.setItem(k, v); window.dispatchEvent(new Event(ev)); };
const SECTIONS = () => [
  { id: 'onboarding', title: 'Onboarding', items: [
    { type: 'list', label: 'Wygląd', get: () => preset, set: setPreset, opts: [['zdjecie', 'A · Ze zdjęciem'], ['poswiata', 'B · Bez zdjęcia'], ['jasny', 'C · Jasny'], ['marka-wideo', 'D · Jasny z wideo']] }] },
  { id: 'join', title: 'Rejestracja', items: [
    { type: 'seg', label: 'Po aktywacji', get: () => scn('bc-join-flow', 'ours'), set: (v) => fire('bc-join-flow', v, 'bc-join-flow'), opts: [['ours', 'A · Od razu cele'], ['theirs', 'B · Obecna: powitanie']] },
    { type: 'seg', label: 'Bank karty', get: () => scn('bc-join-bank', 'velo'), set: (v) => fire('bc-join-bank', v, 'bc-join-bank'), opts: [['velo', 'VeloBank'], ['generic', 'Inny bank']] }] },
  { id: 'login', title: 'Logowanie', items: [
    { type: 'list', label: 'Odpowiedź po „Zaloguj się”', get: () => scn('bc-login-sc', 'auto'), set: (v) => localStorage.setItem('bc-login-sc', v), opts: [['auto', 'Według pierwszej cyfry (1 spoza, 2 zgodność, 3 próby, 6 karta z banku, reszta ok)'], ['ok', 'Zawsze poprawne'], ['badnum', 'Zły numer karty'], ['notin', 'Karta spoza programu'], ['mismatch', 'Dane się nie zgadzają'], ['locked', 'Za dużo prób'], ['factory', 'Karta z banku, bez konta']] }] },
];
function currentPage() {
  if (!openSheet) return 'onboarding';
  if (openSheet.id === 'login') return 'login';
  if (openSheet.id === 'join') return 'card';
  return null;
}
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function renderPanel() {
  const here = currentPage(), list = SECTIONS(), items = [];
  list.sort((a, b) => (b.id === here) - (a.id === here));
  $('#panel-sections').innerHTML = list.map((sec) => `<div class="pg"><p class="pg__title">${sec.title}${sec.id === here ? '<span class="pg__here">Ten ekran</span>' : ''}</p><div class="pg__box">${sec.items.map((it) => {
    const i = items.push(it) - 1, cur = it.get();
    if (it.type === 'toggle') return `<button class="pg__row pg__toggle" type="button" role="switch" aria-checked="${cur}" data-i="${i}">${it.label}<span class="pg__sw"></span></button>`;
    if (it.type === 'seg') return `<div class="pg__item"><p class="pg__label">${it.label}</p><div class="pg__seg">${it.opts.map(([v, t]) => `<button type="button" data-i="${i}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div></div>`;
    return `<div class="pg__item"><p class="pg__label">${it.label}</p><div class="pg__list">${it.opts.map(([v, t]) => `<button class="pg__row" type="button" data-i="${i}" data-v="${v}" aria-pressed="${cur === v}">${t}${TICK}</button>`).join('')}</div></div>`;
  }).join('')}</div></div>`).join('');
  $$('#panel-sections [data-i]').forEach((el) => el.addEventListener('click', () => { const it = items[+el.dataset.i];
    if (it.type === 'toggle') it.set(!it.get()); else it.set(el.dataset.v); renderPanel(); }));
}
function setPreset(v) {
  preset = v; localStorage.setItem('bc-preset-v2', v); bgMode = PRESETS[v][1];
  setVariant(PRESETS[v][0]); applyOnbOpts(); if (airwave) airwave.setTone(variant === 'jasny' ? 'light' : 'dark'); goTo(0);
}
function setVariant(v) {
  variant = v; localStorage.setItem('bc-variant-v3', v); applyVariant();
  if (v === '3d' && hero) { anchorHero(); hero.go(PRESET[idx], { snap: true }); hero.start(); onb.classList.add('gl-on'); }
  else if (hero) hero.stop();
  if (card3d) syncCard();
}
function setSubs(v) { darkSubs = v === 'dark'; localStorage.setItem('bc-subs', v); }
/* on a phone the panel is the big bottom sheet with "Mapa" and "Ekran" (js/mpanel.js, Jarek 10.12) */
let mpanel = null;
const mpanelP = document.documentElement.classList.contains('in-frame') ? null
  : import('./mpanel.js').then(({ createMobilePanel }) => (mpanel = createMobilePanel({ onOpen: () => { paused = true; }, onClose: () => { paused = false; } }))).catch((e) => console.warn('mobile panel', e));
function openPanel(tab) {
  if (navigator.vibrate) navigator.vibrate(10);
  if (mpanelP) { mpanelP.then((m) => m && !m.isOpen && m.open(tab)); return; }
  renderPanel(); panel.hidden = false; paused = true;
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
}
function closePanel() { panel.classList.remove('is-open'); paused = false; setTimeout(() => (panel.hidden = true), 420); }
// pull the header down to close, like any iOS sheet
import('./ui.js').then(({ dragSheet }) => dragSheet(panel, $('.panel__card', panel), closePanel, { handle: '.panel__head' }));
$$('[data-panel-close]', panel).forEach((b) => b.addEventListener('click', closePanel));
panel.querySelector('[data-replay]').addEventListener('click', () => { closePanel(); setTimeout(playIntro, 320); });
panel.querySelector('[data-reset]').addEventListener('click', () => { ['bc-preset', 'bc-preset-v2', 'bc-variant-v3', 'bc-variant-v2', 'bc-variant', 'bc-login', 'bc-login-v2', 'bc-card', 'bc-subs', 'bc-bg', 'bc-s1', 'bc-txt', 'bc-wave', 'bc-dust', 'bc-waves', 'bc-login-sw', 'bc-login-fl', 'bc-login-sc', 'bc-login-fv', 'bc-art'].forEach((k) => localStorage.removeItem(k)); location.reload(); });
// Fallback for the status-bar tap: long press on the header of the light screens
$$('.sheet__top').forEach((h) => {
  let t = 0;
  h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; t = setTimeout(openPanel, 550); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => h.addEventListener(ev, () => clearTimeout(t)));
});
window.addEventListener('pointermove', (e) => {
  if (variant === '3d') return;
  onb.style.setProperty('--px', ((e.clientX / innerWidth) - 0.5).toFixed(3));
  onb.style.setProperty('--py', ((e.clientY / innerHeight) - 0.5).toFixed(3));
  if (useCard()) card3d.tilt((e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2);
}, { passive: true });

/* ---------------- Light sheets: native iOS page sheet + push between steps ---------------- */
let openSheet = null;
let onbHideT = 0;
const ICONS = {
  check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  alert: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6.5M12 17v.3"/></svg>',
};

function presentSheet(id) {
  if (darkSubs) return openDark(id + '-dark');
  const sheet = document.getElementById(id); if (!sheet) return;
  stopSlider();
  if (openSheet && openSheet !== sheet) { openSheet.classList.remove('is-open'); openSheet.hidden = true; }
  openSheet = sheet;
  sheet.hidden = false;
  app.style.setProperty('--sheet-p', 1);
  requestAnimationFrame(() => requestAnimationFrame(() => { sheet.classList.add('is-open'); app.classList.add('has-sheet'); }));
  // once the screen covers everything, take the dark onboarding out (nothing can show through the keyboard)
  clearTimeout(onbHideT); onbHideT = setTimeout(() => { if (openSheet) onb.style.visibility = 'hidden'; }, 520);
  if (card3d) card3d.stop();
  syncChrome(true);
}

function dismissSheet() {
  const sheet = openSheet; if (!sheet) return;
  openSheet = null;
  document.activeElement && document.activeElement.blur();
  sheet.style.removeProperty('--sheet-dx'); app.style.setProperty('--sheet-p', 1);
  clearTimeout(onbHideT); onb.style.visibility = '';
  if (useCard() && idx === 0) card3d.start();
  sheet.classList.remove('is-open');
  app.classList.remove('has-sheet');
  syncChrome(false);
  const done = () => { sheet.hidden = true; resetJoin(); };
  if (reduce) done(); else sheet.addEventListener('transitionend', function te(e) { if (e.target !== sheet) return; sheet.removeEventListener('transitionend', te); done(); });
  startSlider();
}
async function closeSheets() { // instant, used when the intro replays
  if (!openSheet) return;
  openSheet.classList.remove('is-open'); openSheet.hidden = true; openSheet = null;
  app.classList.remove('has-sheet'); syncChrome(false); clearTimeout(onbHideT); onb.style.visibility = ''; resetJoin();
}

$$('[data-go]').forEach((b) => b.addEventListener('click', () => presentSheet(b.dataset.go)));
$$('.sheet [data-close]').forEach((b) => b.addEventListener('click', dismissSheet));
$$('[data-switch]').forEach((b) => b.addEventListener('click', () => presentSheet(b.dataset.switch)));

/* Navigation as on iOS, kept simple (Jarek, 09.12): login and join are pushed screens. The back chevron and a
   swipe from the left edge go back ONE step; on the first step they go back to the onboarding. The screen or
   the pane follows the finger. Each screen tells us its inner steps through sheet._nav. */
function navBack() {
  const sh = openSheet; if (!sh) return;
  if (sh._nav && sh._nav.depth() > 0) sh._nav.back(); else dismissSheet();
}
$$('.sheet [data-step-back]').forEach((b) => b.addEventListener('click', navBack));
$$('.sheet').forEach((sheet) => {
  let d = null;
  sheet.addEventListener('pointerdown', (e) => {
    if (e.clientX - sheet.getBoundingClientRect().left > 26) return;
    d = { x: e.clientX, y: e.clientY, t: 0, dx: 0, on: false, id: e.pointerId };
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { // a tap on the back chevron stays a tap; only a sideways move becomes the swipe
      if (dx > 8 && dx > Math.abs(dy)) { d.on = true; d.t = performance.now(); d.root = !sheet._nav || !sheet._nav.depth(); sheet.setPointerCapture(d.id);
        if (d.root) { app.classList.add('is-dragging'); onb.style.visibility = ''; } else { d.cur = sheet._nav.cur(); d.prev = sheet._nav.prev(); if (!d.cur) { d = null; return; } sheet.classList.add('is-panedrag'); } }
      else if (Math.abs(dy) > 10 || dx < -10) d = null;
      return;
    }
    const w = sheet.clientWidth, x = Math.max(0, dx), p = Math.min(1, x / w); d.dx = x;
    if (d.root) { sheet.style.setProperty('--sheet-dx', `${x}px`); app.style.setProperty('--sheet-p', 1 - p); return; }
    d.cur.style.transform = `translateX(${x}px)`;
    if (d.prev) { d.prev.style.transform = `translateX(${-28 * (1 - p)}%)`; d.prev.style.opacity = String(p); }
  });
  const end = () => {
    if (!d) return; const g = d; d = null; if (!g.on) return;
    const v = g.dx / Math.max(performance.now() - g.t, 1), pop = g.dx > sheet.clientWidth * 0.35 || (g.dx > 30 && v > 0.5);
    if (g.root) { app.classList.remove('is-dragging'); if (pop) return dismissSheet();
      sheet.style.removeProperty('--sheet-dx'); app.style.setProperty('--sheet-p', 1); clearTimeout(onbHideT); onbHideT = setTimeout(() => { if (openSheet) onb.style.visibility = 'hidden'; }, 520); return; }
    sheet.classList.remove('is-panedrag'); void sheet.offsetWidth;
    g.cur.style.transform = ''; if (g.prev) { g.prev.style.transform = ''; g.prev.style.opacity = ''; }
    if (pop) sheet._nav.back();
  };
  sheet.addEventListener('pointerup', end); sheet.addEventListener('pointercancel', end);
});

/* Keyboard: keep the footer button above it (iOS overlays the keyboard) */
if (window.visualViewport) {
  const vv = window.visualViewport;
  const onVV = () => {
    const raw = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    const kb = raw > 120 ? raw : 0; // iOS reports small leftovers after the keyboard hides
    app.style.setProperty('--kb', `${kb}px`);
    app.classList.toggle('kb-open', kb > 80);
  };
  vv.addEventListener('resize', onVV); vv.addEventListener('scroll', onVV);
}

/* ---------- Join flow ---------- */
const join = $('#join');
const panes = $$('.pane', join);
const stepBars = $$('#stepper i');
const backBtn = join.querySelector('[data-step-back]');
let step = 1;
function showStep(n) {
  step = n;
  panes.forEach((p) => {
    const s = +p.dataset.step;
    p.classList.toggle('is-current', s === n);
    p.classList.toggle('is-past', s < n);
  });
  // steps 5-7: the current app's welcome (variant "Obecna"), counted again 1 to 3
  const k = n >= 5 ? n - 4 : n;
  stepBars.forEach((b, i) => { b.classList.toggle('is-done', i < k - 1); b.classList.toggle('is-on', i === k - 1); });
  const st = $('#stepper-t'); if (st) st.textContent = `${Math.min(k, 3)} z 3`;
  backBtn.hidden = n === 4 || n === 5;
  // "Na co zbierasz?": sort and filter in the top right instead of the steps (Jarek, 09.12)
  const fb = join.querySelector('.j-filter'); if (fb) fb.hidden = n !== 3;
  $('#stepper').style.visibility = n === 4 || n === 3 ? 'hidden' : '';
}

join._nav = { depth: () => ((step > 1 && step < 4) || step > 5 ? 1 : 0), cur: () => panes.find((p) => +p.dataset.step === step), prev: () => panes.find((p) => +p.dataset.step === step - 1), back: () => showStep(step - 1) };

// Step 1 (the first 8 digits) is built by js/join.js from the shared components

// Steps 2 and 3 (the bank, the goals) live in js/join.js too
function resetJoin() { showStep(1); }
resetJoin();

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

// The iPhone home-screen app (Jarek, 10.12: a white strip under the content): the web view is the whole screen, but its 100% can come out
// shorter by the status bar's height. There, the app takes the screen's height. Elsewhere nothing changes.
if (navigator.standalone) { const fitH = () => { const h = innerWidth < innerHeight ? screen.height : screen.width, d = document.documentElement;
  if (innerHeight < h - 1) d.style.setProperty('--app-h', `${h}px`); else d.style.removeProperty('--app-h'); }; fitH(); addEventListener('resize', fitH); addEventListener('orientationchange', () => setTimeout(fitH, 300)); }
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* Prototype only: block pinch zoom (iOS Safari ignores user-scalable=no) */
['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
// double-tap zoom is already off via touch-action (a touchend hack would swallow fast taps)

/* ---------------- Login with the Karta / E-mail switch (js/login.js): demo keypad, date wheel, scan, code, Face ID or PIN ---------------- */
// on the dashboard the bar takes the band's exact colour: iOS tints the strip under the status bar with it (Jarek, 10.12: a gradient showed there)
const chromeLight = (l) => { const d = document.documentElement, home = d.classList.contains('on-home'), hl = d.classList.contains('on-home-light'); if (home) l = hl;   // the dashboard decides by its top variant
  d.classList.toggle('is-light', l); setThemeColor(home ? (hl ? '#FFFFFF' : '#1A1816') : l ? '#FFFFFF' : '#141413'); };
// on the phone, tapping the dashboard's signet opens the panel on its "Ekran" tab (Jarek, 10.12); the desktop has its own side panel
addEventListener('bc-open-panel', (e) => { if (mpanelP) openPanel(e.detail || 'screen'); });
const homeP = import('./home.js').then(({ initHome }) => initHome({ root: $('#login').parentElement, chrome: chromeLight, toast }));
import('./join.js').then(({ initJoin, initJoinRest, initWelcome }) => { initJoin({ sheet: $('#join'), next: () => showStep(2), toast });
  initWelcome({ sheet: $('#join'), go: showStep, finish: (goals) => homeP.then((h) => { h.show(goals); dismissSheet(); setTimeout(() => { chromeLight(false); toast('Gotowe. Twój cel jest na pulpicie.'); }, 40); }) });
  initJoinRest({ sheet: $('#join'), go: showStep, toast, toLogin: () => { presentSheet('login'); setTimeout(() => { const lg = $('#login'); if (lg._jump) lg._jump('main'); }, 60); }, finish: (goals) => homeP.then((h) => { h.show(goals); dismissSheet(); setTimeout(() => { chromeLight(false); toast(goals.length === 1 ? 'Gotowe. Twój cel jest na pulpicie.' : 'Gotowe. Twoje cele są na pulpicie.'); }, 40); }) }); }).catch((e) => console.warn('join module unavailable', e));
import('./waves.js').then(({ initWaves }) => initWaves({ onb, app })).catch((e) => console.warn('waves unavailable', e));
Promise.all([import('./login.js'), homeP]).then(([{ initLogin }, home]) => initLogin({ home, sheet: $('#login'), toGoals: () => { const theirs = localStorage.getItem('bc-join-flow') === 'theirs'; presentSheet('join'); setTimeout(() => { if (theirs) return showStep(5); showStep(3); const j = $('#join'); if (j._joined) j._joined(); }, 60); }, toJoin: (d8) => { presentSheet('join'); if (d8) setTimeout(() => { const j = $('#join'); if (j._prefill) j._prefill(d8); }, 80); }, toast, close: dismissSheet, chrome: (l) => { document.documentElement.classList.toggle('is-light', l); setThemeColor(l ? '#FFFFFF' : '#141413'); } })).catch((e) => console.warn('login module unavailable', e));

/* ---------- for the desktop view (shell.html): where the app is, and a way to jump to any screen ---------- */
window.__bc = {
  sections: SECTIONS,
  where() {
    const h = document.querySelector('.lg-home'); if (h && !h.hidden && !h.classList.contains('is-out')) return 'home';
    if (openSheet === join) return step === 2 && join.dataset.j2 === 'data' ? 'join-data' : 'join-' + (step >= 5 ? step : Math.min(step, 3));
    const lg = $('#login'); if (openSheet === lg) return 'login-' + (lg._where ? lg._where() : 'main');
    return 'onb-' + idx;
  },
  state(id, key) { const [area, sub] = id.split(/-(.+)/), el = $('#' + (area === 'join' ? 'join' : 'login')); if (area === 'home') { homeP.then((h) => { h.state(key); chromeLight(false); }); return; } if (!el) return;
    if (area !== 'join') return el._state && el._state(key);
    if (sub === '1' && el._state1) el._state1(key); else if (sub === 'data' && el._stateData) el._stateData(key); else if (sub === '3' && el._state3) el._state3(key); },
  demo() { this.go('login-main'); setTimeout(() => { const el = $('#login'); if (el._demo) el._demo(); }, 160); },
  go(id) {
    const [area, sub] = id.split(/-(.+)/);
    homeP.then((h) => { const el = document.querySelector('.lg-home'); if (area !== 'home' && el && !el.hidden) h.hide(); else if (area !== 'home') document.documentElement.classList.remove('on-home', 'on-home-light'); });
    if (area === 'onb') { if (openSheet) dismissSheet(); if (sub === 'intro') { playIntro(); return; } goTo(+sub); return; }
    if (area === 'home') { if (openSheet) dismissSheet(); homeP.then((h) => { h.show(); chromeLight(false); }); return; }   // the dashboard opens on a dark band
    const sheetId = area === 'join' ? 'join' : 'login', el = $('#' + sheetId);
    if (openSheet !== el) presentSheet(sheetId);
    // the screen resets itself when it opens (a MutationObserver), so the jump waits a moment
    if (area === 'join' && /^[3567]$/.test(sub)) fire('bc-join-flow', sub === '3' ? 'ours' : 'theirs', 'bc-join-flow');
    setTimeout(() => { if (area === 'join') { el.dataset.j2 = sub === 'data' ? 'data' : 'bank'; el.dataset.banked = ''; el.dispatchEvent(new Event('bc-banked')); showStep(sub === 'data' ? 2 : +sub); } else if (el._jump) el._jump(sub); }, 60);
  },
};

// A reload - the panel's button, the browser's, pull-to-refresh, the desktop's refresh - comes back to the same screen (Jarek, 10.12).
// Each phone of the desktop comparison keeps its own place (keyed by its frame).
{ const K = 'bc-where:' + ((window.frameElement && window.frameElement.id) || 'top');
  addEventListener('pagehide', () => { try { sessionStorage.setItem(K, window.__bc.where()); } catch (e) { /* private mode */ } });
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], back = sessionStorage.getItem(K);
  if (back && nav && nav.type === 'reload') setTimeout(() => { try { window.__bc.go(back); } catch (e) { /* a screen that no longer exists */ } }, 350); }
