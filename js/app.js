const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const PRESETS = { zdjecie: ['kontekst', 'photo'], poswiata: ['kontekst', 'glow'], tlo: ['kontekst', 'discs'], jasny: ['jasny', 'glow'] };
let preset = PRESETS[localStorage.getItem('bc-preset-v2')] ? localStorage.getItem('bc-preset-v2') : 'poswiata';   // default: no photo, the light glow
if (!VARIANTS.includes(qv)) variant = PRESETS[preset][0];
const ph = $('#ph'), phImgs = $$('.ph__img'), phChips = $$('.ph__chip');
const rvid = $('#rvid');
/* Light chrome (status bar, page and home-indicator area) when the visible screen is light */
const themeMeta = document.querySelector('meta[name="theme-color"]');
function setThemeColor(c) { if (themeMeta) themeMeta.setAttribute('content', c); }
function syncChrome(sheetOpen) {
  const open = sheetOpen === undefined ? app.classList.contains('has-sheet') : sheetOpen;
  const light = open || variant === 'jasny';
  document.documentElement.classList.toggle('is-light', light);
  setThemeColor(open ? '#FFFFFF' : light ? '#FBF9F6' : '#0E0D0C');
}
function applyVariant() {
  onb.classList.toggle('v-foto', variant === 'foto');
  onb.classList.toggle('v-render', variant === 'render');
  onb.classList.toggle('v-ctx', variant === 'kontekst' || variant === 'jasny');
  onb.classList.toggle('v-light', variant === 'jasny');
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
let airwave = null, waveMode = 'airdrop', tapT = 0;
import('./airwave.js').then(({ createAirWave }) => { airwave = createAirWave(onb); airwave.setTone(variant === 'jasny' ? 'light' : 'dark'); }).catch((e) => console.warn('wave unavailable', e));
function applyWave() { onb.classList.toggle('wave-air', waveMode === 'airdrop'); }
applyWave();
function kickTap() {
  clearTimeout(tapT);
  if (!(idx === 0 && s1 === 'tap' && (variant === 'kontekst' || variant === 'jasny') && !onb.classList.contains('is-pre'))) return;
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
    // the symbol keeps its colour and glides into the header; the name follows
    const brandSig = $('.brand__signet'), brandTxt = $('#replay span'), word = $('.intro__word', intro);
    // header still sits 12 px low while hidden (.reveal); aim for where it will settle
    const fly = (from, to) => { const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); return `translate(${b.left - a.left}px, ${b.top - 12 - a.top}px) scale(${b.height / a.height})`; };
    const tLogo = fly(logo, brandSig);
    intro.classList.add('is-dock');
    await frame(); await frame();
    logo.style.transform = tLogo;
    await wait(640);
    onb.classList.remove('is-pre');      // header, text and the card arrive under the docked symbol
    syncCard();
    await wait(420);
    intro.classList.add('is-out');
    await wait(400);
    logo.style.transform = '';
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
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 1600); }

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
let loginV = localStorage.getItem('bc-login-v2') || 'segment';   // the Karta / E-mail switch is the baseline (Jarek 09.12)
let cardV = localStorage.getItem('bc-card') || 'pole';
function applyScreens() {
  $('#login').classList.toggle('login--lista', loginV === 'lista');
  $('#login').dataset.lv = loginV;
  $('#join').classList.toggle('card--podglad', cardV === 'podglad');
}
applyScreens();
const PAGES = {
  onboarding: { title: 'Onboarding', get: () => preset, set: (v) => setPreset(v), opts: [
    ['poswiata', 'Bez zdjęcia', 'Ciepła poświata za grafiką'],
    ['zdjecie', 'Ze zdjęciem', 'Zdjęcie u góry, zanika ku środkowi'],
    ['tlo', 'Lekkie tło', 'Dwa rozmyte koła pod slajdami'],
    ['jasny', 'Jasny', 'Kremowy, terminal i pigułki w jasnej wersji'] ],
    extras: [{ title: 'Tło: fale z kropek (jak na stronach Mastercard)', get: () => localStorage.getItem('bc-waves') || 'on', set: (v) => { localStorage.setItem('bc-waves', v); window.dispatchEvent(new Event('bc-waves')); }, opts: [
      ['on', 'Włączone', 'W górnych rogach, płyną bardzo powoli'], ['off', 'Wyłączone', 'Samo tło, jak dotąd'] ] }] },
  login: { title: 'Logowanie: wybór sposobu', get: () => loginV, set: (v) => { loginV = v; localStorage.setItem('bc-login-v2', v); applyScreens(); }, opts: [
    ['kafle', 'Duże kafle z ikonami', 'Wcześniejsza wersja'],
    ['lista', 'Lista z obrysem', 'Zwarta, pierwsza wersja'],
    ['pigulki', 'Duże pigułki', 'Jak przyciski Mastercard'],
    ['glowny', 'Jeden główny sposób', 'Karta jako przycisk, e-mail jako link'],
    ['segment', 'Przełącznik i pola', 'Wyjściowy: karta lub e-mail, od razu formularz'] ],
    extras: [{ title: 'Pola: etykieta', get: () => localStorage.getItem('bc-login-fl') || 'above', set: (v) => { localStorage.setItem('bc-login-fl', v); window.dispatchEvent(new Event('bc-login-fl')); }, opts: [
      ['above', 'Nad polem', 'Etykieta stoi nad polem'], ['inside', 'W polu, przeskakuje w górę', 'Jak w ALAB: po dotknięciu etykieta idzie na górę pola'] ] },
      { title: 'Karta czy e-mail: kontrolka', get: () => localStorage.getItem('bc-login-sw') || 'segment', set: (v) => { localStorage.setItem('bc-login-sw', v); window.dispatchEvent(new Event('bc-login-sw')); }, opts: [
      ['segment', 'Przełącznik', 'Dwie połówki w pigułce'], ['tabs', 'Zakładki', 'Podkreślenie, jak na stronach Mastercard'], ['link', 'Link pod przyciskiem', 'Karta na start, e-mail jako druga droga'], ['tiles', 'Kafelki', 'Dwie opcje z ikoną'] ] },
      { title: 'Scenariusz testowy (przełącznik i pola)', get: () => localStorage.getItem('bc-login-sc') || 'ok', set: (v) => { localStorage.setItem('bc-login-sc', v); }, opts: [
      ['ok', 'Poprawne dane', 'Dowolne 16 cyfr, potem kod z powiadomienia'], ['badnum', 'Zły numer karty', 'Błąd w polu po 16 cyfrach'], ['notin', 'Karta spoza programu', 'Baner nad polami'],
      ['mismatch', 'Dane się nie zgadzają', 'Komunikat bez wskazania pola'], ['locked', 'Za dużo prób', 'Blokada po drugiej próbie'] ] }] },
  card: { title: 'Rejestracja: pole karty', get: () => cardV, set: (v) => { cardV = v; localStorage.setItem('bc-card', v); applyScreens(); }, opts: [
    ['pole', 'Minimalne pole', 'Obecne, sygnet pojawia się w polu'],
    ['podglad', 'Pole z podglądem karty', 'Szkic karty wypełnia się cyframi'] ] },
};
function currentPage() {
  if (!openSheet) return 'onboarding';
  if (openSheet.id === 'login') return 'login';
  if (openSheet.id === 'join' && step === 1) return 'card';
  return null;
}
function renderPanel(tab) {
  const conf = PAGES[currentPage()];
  tab = tab || (conf ? 'page' : 'global');
  $$('.panel__tab', panel).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $$('.panel__pane', panel).forEach((p) => (p.hidden = p.dataset.pane !== tab));
  const box = $('#panel-page');
  if (conf) {
    box.innerHTML = `<p class="panel__group">${conf.title}</p><div class="panel__opts">${conf.opts.map(([v, t, d]) => `<button type="button" data-val="${v}" aria-pressed="${conf.get() === v}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`;
    (conf.extras || []).forEach((ex, n) => box.insertAdjacentHTML('beforeend', `<p class="panel__group">${ex.title}</p><div class="panel__opts" data-extra="${n}">${ex.opts.map(([v, t, d]) => `<button type="button" data-val="${v}" aria-pressed="${ex.get() === v}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`));
    $$('.panel__opts:not([data-extra]) button', box).forEach((b) => b.addEventListener('click', () => { conf.set(b.dataset.val); renderPanel('page'); }));
    $$('[data-extra] button', box).forEach((b) => b.addEventListener('click', () => { conf.extras[+b.parentElement.dataset.extra].set(b.dataset.val); renderPanel('page'); }));
  } else box.innerHTML = '<p class="panel__empty">Ten ekran nie ma jeszcze wariantów. Ustawienia globalne są w drugiej zakładce.</p>';
  $$('[data-group="subs"] button', panel).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.val === 'dark') === darkSubs)));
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
function setSubs(v) { darkSubs = v === 'dark'; localStorage.setItem('bc-subs', v); renderPanel('global'); }
function openPanel() {
  if (navigator.vibrate) navigator.vibrate(10);
  renderPanel(); panel.hidden = false; paused = true;
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
}
function closePanel() { panel.classList.remove('is-open'); paused = false; setTimeout(() => (panel.hidden = true), 420); }
$$('.panel__tab', panel).forEach((b) => b.addEventListener('click', () => renderPanel(b.dataset.tab)));
$$('[data-group="subs"] button', panel).forEach((b) => b.addEventListener('click', () => setSubs(b.dataset.val)));
$$('[data-panel-close]', panel).forEach((b) => b.addEventListener('click', closePanel));
panel.querySelector('[data-replay]').addEventListener('click', () => { closePanel(); setTimeout(playIntro, 320); });
panel.querySelector('[data-reset]').addEventListener('click', () => { ['bc-preset', 'bc-preset-v2', 'bc-variant-v3', 'bc-variant-v2', 'bc-variant', 'bc-login', 'bc-login-v2', 'bc-card', 'bc-subs', 'bc-bg', 'bc-s1', 'bc-txt', 'bc-wave', 'bc-dust'].forEach((k) => localStorage.removeItem(k)); location.reload(); });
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

/* Navigation as on iOS: login and join are full-screen covers (X closes the whole cover, the first step
   has no back); inner steps are pushed, so the chevron and a swipe from the left edge go back ONE step
   and the pane follows the finger. Each cover tells us its stack through sheet._nav. */
function navBack() {
  const sh = openSheet; if (!sh) return;
  if (sh._nav && sh._nav.depth() > 0) sh._nav.back();
}
$$('.sheet [data-step-back]').forEach((b) => b.addEventListener('click', navBack));
$$('.sheet').forEach((sheet) => {
  let d = null;
  sheet.addEventListener('pointerdown', (e) => {
    const nav = sheet._nav; if (!nav || !nav.depth() || e.clientX - sheet.getBoundingClientRect().left > 26) return;
    d = { x: e.clientX, y: e.clientY, t: 0, dx: 0, on: false, id: e.pointerId };
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { // a tap on the back chevron stays a tap; only a sideways move becomes the swipe
      if (dx > 8 && dx > Math.abs(dy)) { d.on = true; d.t = performance.now(); d.cur = sheet._nav.cur(); d.prev = sheet._nav.prev(); sheet.classList.add('is-panedrag'); sheet.setPointerCapture(d.id); }
      else if (Math.abs(dy) > 10 || dx < -10) d = null;
      return;
    }
    const w = sheet.clientWidth, x = Math.max(0, dx), p = Math.min(1, x / w); d.dx = x;
    d.cur.style.transform = `translateX(${x}px)`;
    if (d.prev) { d.prev.style.transform = `translateX(${-28 * (1 - p)}%)`; d.prev.style.opacity = String(p); }
  });
  const end = () => {
    if (!d) return; const g = d; d = null; if (!g.on) return;
    const v = g.dx / Math.max(performance.now() - g.t, 1), pop = g.dx > sheet.clientWidth * 0.35 || (g.dx > 30 && v > 0.5);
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
  stepBars.forEach((b, i) => b.classList.toggle('is-on', i < Math.min(n, 3)));
  backBtn.hidden = n === 1 || n === 4;
  $('#stepper').style.visibility = n === 4 ? 'hidden' : '';
}

join._nav = { depth: () => (step > 1 && step < 4 ? 1 : 0), cur: () => panes.find((p) => +p.dataset.step === step), prev: () => panes.find((p) => +p.dataset.step === step - 1), back: () => showStep(step - 1) };

// Step 1: first 8 digits, formatted "1234 5678", checked locally
const bin = $('#bin'), res = $('#bin-result'), next1 = $('#bin-next');
let checkTimer = 0;
function setResult(kind, title, sub) {
  res.className = 'result is-on result--' + kind;
  res.querySelector('.result__icon').innerHTML = kind === 'ok' ? ICONS.check : kind === 'warn' ? ICONS.alert : '';
  res.querySelector('b').textContent = title; res.querySelector('small').textContent = sub;
}
const binfield = $('#binfield');
const holdStill = () => { if (window.scrollY || document.scrollingElement.scrollTop) window.scrollTo(0, 0); };
bin.addEventListener('focus', () => { holdStill(); setTimeout(holdStill, 60); setTimeout(holdStill, 320); });
window.addEventListener('scroll', holdStill, { passive: true });
const paycardEl = $('#paycard'), pcSlots = $$('#pc-num i');
function fieldState(k) {
  [binfield, paycardEl].forEach((el) => { el.classList.remove('is-mc', 'is-visa', 'is-unknown', 'is-checking'); if (k) { void el.offsetWidth; el.classList.add(k); } });
}
function renderCard(digits) {
  pcSlots.forEach((el, i) => {
    const d = digits[i];
    if (d !== undefined) { if (el.textContent !== d) { el.textContent = d; el.classList.remove('is-set'); void el.offsetWidth; el.classList.add('is-set'); } }
    else { el.textContent = '•'; el.classList.remove('is-set'); }
    el.classList.toggle('is-caret', i === Math.min(digits.length, 7));
  });
}
bin.addEventListener('focus', () => paycardEl.classList.add('is-focus'));
bin.addEventListener('blur', () => paycardEl.classList.remove('is-focus'));
const digitsEl = $('#bin-digits');
const PH = '0000 0000';
let shown = '';
function renderDigits(val) {
  const html = [];
  for (let i = 0; i < PH.length; i++) {
    const c = val[i];
    if (c !== undefined) html.push(`<span class="d${c !== shown[i] ? ' is-in' : ''}">${c}</span>`);
    else html.push(`<span class="d-ph">${PH[i]}</span>`);
  }
  digitsEl.innerHTML = html.join('');
  shown = val;
}
renderDigits('');
bin.addEventListener('input', () => {
  const digits = bin.value.replace(/\D/g, '').slice(0, 8);
  bin.value = digits.length > 4 ? digits.slice(0, 4) + ' ' + digits.slice(4) : digits;
  renderDigits(bin.value); renderCard(digits);
  clearTimeout(checkTimer); next1.disabled = true; fieldState('');
  if (digits.length < 8) { res.className = 'result'; return; }
  setResult('loading', 'Sprawdzamy kartę', 'Chwila'); fieldState('is-checking');
  bin.blur();
  checkTimer = setTimeout(() => {
    if (/^[25]/.test(digits)) { fieldState('is-mc'); setResult('ok', 'Twoja karta bierze udział', 'Bank przykładowy • Mastercard Debit'); next1.disabled = false; }
    else if (/^4/.test(digits)) { fieldState('is-visa'); setResult('warn', 'To karta Visa', 'Program działa z kartami Mastercard. Spróbuj innej karty.'); }
    else { fieldState('is-unknown'); setResult('warn', 'Nie rozpoznajemy tej karty', 'Sprawdź numer albo listę banków w programie.'); }
  }, 900);
});
next1.addEventListener('click', () => showStep(2));

// Step 2: hand-off to the bank (simulated return)
const bankGo = $('#bank-go');
bankGo.addEventListener('click', () => {
  bankGo.classList.add('is-busy'); bankGo.querySelector('.btn__label').textContent = 'Czekamy na potwierdzenie w banku';
  setTimeout(() => { bankGo.classList.remove('is-busy'); bankGo.querySelector('.btn__label').textContent = 'Otwórz aplikację banku'; showStep(3); }, 1600);
});

// Step 3: choose a goal
const goalGo = $('#goal-go');
let goal = '';
$$('.goal-tile', join).forEach((t) => t.addEventListener('click', () => {
  $$('.goal-tile', join).forEach((x) => x.classList.toggle('is-selected', x === t));
  goal = t.dataset.goal; goalGo.disabled = false;
}));
goalGo.addEventListener('click', () => {
  $('#done-lead').textContent = `Zbierasz na: ${goal}. Płać kartą u Partnerów, a punkty pojawią się w aplikacji.`;
  showStep(4);
});

function resetJoin() {
  clearTimeout(checkTimer);
  bin.value = ''; res.className = 'result'; next1.disabled = true; fieldState(''); renderDigits(''); renderCard('');
  $$('.goal-tile', join).forEach((x) => x.classList.remove('is-selected')); goalGo.disabled = true; goal = '';
  showStep(1);
}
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

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* Prototype only: block pinch zoom (iOS Safari ignores user-scalable=no) */
['gesturestart', 'gesturechange', 'gestureend'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
// double-tap zoom is already off via touch-action (a touchend hack would swallow fast taps)

/* ---------------- Login with the Karta / E-mail switch (js/login.js): demo keypad, date wheel, scan, code, Face ID or PIN ---------------- */
import('./waves.js').then(({ initWaves }) => initWaves({ onb, app })).catch((e) => console.warn('waves unavailable', e));
import('./login.js').then(({ initLogin }) => initLogin({ sheet: $('#login'), toJoin: () => presentSheet('join'), toast, close: dismissSheet, chrome: (l) => { document.documentElement.classList.toggle('is-light', l); setThemeColor(l ? '#FFFFFF' : '#0E0D0C'); } })).catch((e) => console.warn('login module unavailable', e));
