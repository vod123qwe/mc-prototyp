import { MAP, HINTS, STATES, screenName, flowItems, KINDS, VARIANTS, variantById, variantValue, variantTitle, variantsAt, applyVariant, chooserHTML } from './paneldata.js';
// The desktop view: the app in a phone on a light stage, a panel on the right with two pillars:
// "Mapa" first (every screen, one click away; the design system below), then "Ekran" (the variants and states of that screen).
// The app runs in the iframe and exposes window.__bc (sections, where, go); both are on the same origin.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const frame = $('#app'), phone = $('#phone'), paneScreen = $('#pane-screen'), paneMap = $('#pane-map'), paneCmp = $('#pane-cmp');
// the second phone, for comparing two variants of a path
const phoneB = phone.cloneNode(true); phoneB.id = 'phoneB'; const frameB = $('iframe', phoneB); frameB.id = 'appB'; frameB.src = 'about:blank'; frameB.title = 'Prototyp, wariant B'; phone.after(phoneB);

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5v9l7-4.5z"/></svg>';

let cmp = null;   // { id, layout: 'side' | 'ab', show: 'A' | 'B' } while comparing
const primary = () => (cmp && cmp.layout === 'ab' && cmp.show === 'B' ? frameB : frame);
const bcOf = (f) => { try { return (f.contentWindow && f.contentWindow.__bc) || null; } catch (e) { return null; } };
const bc = () => bcOf(primary());
/* one empty state for the whole panel (Jarek, 09.12): a quiet grey box with an icon, a short title and a line, so "nothing here" reads the same everywhere */
const EIC = { sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  split: '<rect x="3.5" y="4.5" width="7" height="15" rx="2"/><rect x="13.5" y="4.5" width="7" height="15" rx="2"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>' };
const empty = (icon, title, text = '') => `<div class="side-empty"><span class="side-empty__ic"><svg viewBox="0 0 24 24" aria-hidden="true">${EIC[icon]}</svg></span><b>${title}</b>${text ? `<span>${text}</span>` : ''}</div>`;
const areaOf = (id) => (id || '').split('-')[0];
let where = '', lastSections = '';

/* ---------- the phone fits the window ---------- */
function fit() { const two = cmp && cmp.layout === 'side', top = cmp ? 104 : 56, panel = document.body.classList.contains('side-off') ? 40 : 400;
  const s = Math.min(1, (innerHeight - top) / 876, (innerWidth - panel) / (two ? 2 * 418 + 96 : 440)); [phone, phoneB].forEach((p) => p && p.style.setProperty('--s', s.toFixed(3))); }
addEventListener('resize', fit); fit();

/* ---------- status bar and home bar follow the screen (dark or light) ---------- */
function syncTone() { [[frame, phone], [frameB, phoneB]].forEach(([f, p]) => { try { p.classList.toggle('is-light', f.contentDocument.documentElement.classList.contains('is-light')); } catch (e) { /* not ready */ } }); }

/* ---------- tabs ---------- */
function setTab(t) { $$('.side__tabs [data-tab]').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); });
  $$('.side__pane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === t)); $('.side__tabs').dataset.on = t; sessionStorage.setItem('bc-shell-tab2', t); }
$$('.side__tabs [data-tab]').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
setTab(sessionStorage.getItem('bc-shell-tab2') || 'map');

/* ---------- "Ekran": the variants (by kind) and the states of the screen on the phone ---------- */
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const envOf = (f) => { try { return { api: bcOf(f), store: f.contentWindow.localStorage, win: f.contentWindow }; } catch (e) { return { api: null, store: null, win: null }; } };
// in the Ekran tab a variant is a plain radio list under its name (Jarek, 10.12); a hover that rests shows the preview
const vradios = (v, env) => { const cur = variantValue(v, env); return `<div class="vgrp"><b class="vgrp__t">${v.title}</b><div class="vgrp__o" role="radiogroup">${v.opts.map(([val, t]) => `<button type="button" role="radio" aria-checked="${val === cur}" class="vr${val === cur ? ' is-on' : ''}" data-var-o="${v.id}" data-val="${val}"><i></i>${t}</button>`).join('')}</div></div>`; };
const vrow = (v, env) => `<button type="button" class="vrow" data-var="${v.id}"><span><b>${v.title}</b><small>${variantTitle(v, variantValue(v, env))}</small></span>${CHEV}</button>`;
function renderScreen() {
  const api = bc(); if (!api) { paneScreen.innerHTML = empty('phone', 'Ładuję prototyp…'); return; }
  if (cmp) { if (lastSections !== 'cmp') { lastSections = 'cmp'; paneScreen.innerHTML = empty('split', 'Porównujesz dwa warianty', 'Ustawienia ekranu są stałe dla A i B. Zakończ porównanie, żeby je zmieniać.'); const tn = $('[data-tab="screen"] .tab-n'); if (tn) tn.classList.remove('is-on'); } return; }
  const env = envOf(primary()), vs = variantsAt(where, env).filter((v) => v.kind !== 'path'), sig = JSON.stringify([where, vs.map((v) => variantValue(v, env))]); if (sig === lastSections) return; lastSections = sig;
  const [group, name] = screenName(where), hint = HINTS[where], st = STATES[where] || [];
  const n = vs.length + st.length; const tn = $('[data-tab="screen"] .tab-n'); if (tn) { tn.textContent = n || ''; tn.classList.toggle('is-on', !!n); }
  paneScreen.innerHTML = `<div class="scr"><small>${group}</small><b>${name}</b></div>`
    + KINDS.map(([k, label]) => { const g = vs.filter((v) => v.kind === k); return g.length ? `<div class="grp"><span class="row__label">${label}</span>${g.map((v) => vradios(v, env)).join('')}</div>` : ''; }).join('')
    + (hint && !st.length ? `<p class="grp__hint grp__hint--solo">${hint}</p>` : '')
    + (st.length ? `<div class="grp"><span class="row__label">Stany do przetestowania</span><div class="st-list">${st.map(([k, l]) => `<button type="button" class="st-btn" data-state="${k}"><i>${PLAY}</i>${l}</button>`).join('')}</div>${hint ? `<p class="grp__hint">${hint}</p>` : ''}</div>` : '')
    + (!n && !hint ? empty('sliders', 'Ten ekran nie ma wariantów', 'Wybierz inny ekran na mapie albo zajrzyj do zakładki Porównaj.') : '');
}
paneScreen.addEventListener('click', (e) => { const sb = e.target.closest('[data-state]'); if (sb && bc()) { stOrigin = where; bc().state(where, sb.dataset.state); return; }
  const ro = e.target.closest('[data-var-o]'); if (ro) { const v = variantById(ro.dataset.varO), env = envOf(primary()); if (variantValue(v, env) === ro.dataset.val) return;
    hidePreview(true); applyVariant(v, ro.dataset.val, env, where); lastSections = ''; setTimeout(() => { renderScreen(); renderMap(); }, 120); return; }
  const r = e.target.closest('[data-var]'); if (r) { const v = variantById(r.dataset.var), env = envOf(primary());
    openChooser(v, variantValue(v, env), (val) => { applyVariant(v, val, env, where); lastSections = ''; setTimeout(() => { renderScreen(); renderMap(); }, 120); }); } });

/* ---------- the chooser (Jarek, 10.12): the stage dims and blurs, the variants come up as cards with a sentence each.
   The same chooser picks a variant for the phone and, in the comparison builder, for path A or B ---------- */
const chooser = document.createElement('div'); chooser.className = 'vch'; chooser.hidden = true; $('.stage').appendChild(chooser);
let chooserPick = null;
let chooserBase = null;   // the other variants' values while a card is previewed
function openChooser(v, cur, onPick, note, base) { chooserPick = onPick; chooserBase = { v, base: base || phoneValues() };
  chooser.innerHTML = `<div class="vch__card" role="dialog" aria-modal="true">${note ? `<span class="vch__note">${note}</span>` : ''}${chooserHTML(v, cur, 'vch')}<button type="button" class="vch__x" data-vch-close>Anuluj</button></div>`;
  chooser.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => chooser.classList.add('is-open'))); }
function closeChooser() { chooser.classList.remove('is-open'); setTimeout(() => { chooser.hidden = true; }, 300); }
chooser.addEventListener('click', (e) => { const o = e.target.closest('[data-val]');
  if (o) { chooser.querySelectorAll('[data-val]').forEach((x) => { x.classList.toggle('is-on', x === o); x.setAttribute('aria-checked', String(x === o)); });
    const fn = chooserPick; setTimeout(() => { closeChooser(); if (fn) fn(o.dataset.val); }, 160); return; }
  if (e.target === chooser || e.target.closest('[data-vch-close]')) closeChooser(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chooser.hidden) closeChooser(); });

/* ---------- "Mapa": every screen; a click takes the phone there ---------- */
/* a section can have whole-path variants (Jarek, 10.12): a switch at its head swaps the list of screens below and leads the phone that way */
const flowOf = (g) => { if (!g.flow) return ''; let v = ''; try { v = frame.contentWindow.localStorage.getItem(g.flow.key) || ''; } catch (e) {} return g.flow.opts.some((o) => o[0] === v) ? v : g.flow.def; };
const itemsOf = (g) => flowItems(g, flowOf(g));
function renderMap() {
  paneMap.innerHTML = MAP.map((g, gi) => `<div class="map"><b class="map__head">${g.title}</b>${g.flow ? `<button type="button" class="vrow vrow--map" data-flow-g="${gi}"><span><small>Wariant ścieżki</small><b>${variantTitle(variantById(g.flow.vid), flowOf(g))}</b></span>${CHEV}</button>` : ''}<ol>${itemsOf(g).map(([id, lab]) =>
    `<li><button type="button" class="map__it${id === where ? ' is-on' : ''}" data-go="${id}"><i></i>${lab}</button></li>`).join('')}</ol></div>`).join('');
}
// while comparing, the map takes both phones to the same screen
paneMap.addEventListener('click', (e) => { const fv = e.target.closest('[data-flow-g]'); if (!fv) return; const g = MAP[+fv.dataset.flowG], v = variantById(g.flow.vid);
  openChooser(v, flowOf(g), (val) => { (cmp ? [frame, frameB] : [frame]).forEach((f) => { const env = envOf(f); applyVariant(v, val, env, where); if (!flowItems(g, val).some((x) => x[0] === where) && env.api) env.api.go(v.shot(val)); }); lastSections = ''; setTimeout(renderMap, 150); }); });
paneMap.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; (cmp ? [frame, frameB] : [frame]).forEach((f) => { const a = bcOf(f); if (a) a.go(b.dataset.go); }); });

/* ---------- follow the app ---------- */
function tick() { const api = bc(); if (!api) return; let w = ''; try { w = api.where(); } catch (e) { return; }
  syncTone();
  if (w !== where) { where = w; renderMap(); lastSections = ''; }
  renderScreen(); }
frame.addEventListener('load', () => { where = ''; lastSections = ''; renderMap(); tick(); });
setInterval(tick, 400); renderMap(); renderScreen();

// refresh: reload the phone(s) and stay on the same screen (app.js restores it after a reload)
$('#restart').addEventListener('click', () => { [frame, frameB].forEach((f) => { try { if (f.src !== 'about:blank' && f.contentWindow) f.contentWindow.location.reload(); } catch (e) { /* not loaded */ } }); });

/* ---------- one hover background that glides between the items (Jarek, 09.12) ---------- */
const sideBody = $('.side__body'), hl = document.createElement('i');
hl.className = 'hover-hl'; hl.setAttribute('aria-hidden', 'true'); sideBody.prepend(hl);
sideBody.addEventListener('pointerover', (e) => {
  const t = e.target.closest('.map__it, .list .opt, .st-btn, .vr'); if (!t || t.closest('.dd__menu')) return;
  const br = sideBody.getBoundingClientRect(), r = t.getBoundingClientRect();
  const first = !hl.classList.contains('is-on');
  if (first) hl.classList.add('no-anim');   // the first time it appears in place, then it glides
  hl.style.transform = `translate(${r.left - br.left}px, ${r.top - br.top + sideBody.scrollTop}px)`;
  hl.style.width = r.width + 'px'; hl.style.height = r.height + 'px'; hl.style.borderRadius = getComputedStyle(t).borderRadius;
  if (first) { void hl.offsetWidth; hl.classList.remove('no-anim'); }
  hl.classList.add('is-on');
});
sideBody.addEventListener('pointerleave', () => hl.classList.remove('is-on'));
$$('.side__tabs [data-tab]').forEach((b) => b.addEventListener('click', () => hl.classList.remove('is-on')));

/* ---------- a quiet light / dark switch for the stage, top left (Jarek, 09.12) ---------- */
function setStage(m) { document.body.classList.toggle('stage-dark', m === 'dark'); localStorage.setItem('bc-stage', m);
  $$('.stage-mode [data-mode]').forEach((b) => { b.classList.toggle('is-on', b.dataset.mode === m); b.setAttribute('aria-pressed', String(b.dataset.mode === m)); }); }
$$('.stage-mode [data-mode]').forEach((b) => b.addEventListener('click', () => setStage(b.dataset.mode)));
setStage(localStorage.getItem('bc-stage') || 'light');

/* ---------- "Porównaj": two variants of one path, side by side or one phone with an A/B switch (Jarek, 09.12) ----------
   Each phone gets its own settings through ?ov= (index.html keeps those keys in memory), so the variants never mix. */
const CMP_BASE = [
  { id: 'join-flow', title: 'Rejestracja: obecna czy nasza', start: 'join-2', A: ['B · Obecna: powitanie', { 'bc-join-flow': 'theirs' }], B: ['A · Od razu cele', { 'bc-join-flow': 'ours' }],   // today's app on the left, our answer on the right (Jarek, 10.12)
    bet: 'Jeśli zaraz po aktywacji pokażemy cele z filtrami, więcej osób wybierze cel i zrobi to szybciej niż po powitaniu i wyborze pasji.',
    goals: [['80%', 'nowych osób kończy rejestrację z wybranym celem'], ['< 1 min', 'od aktywacji do wybranego celu (mediana)'], ['bez wzrostu', 'zmian celu w pierwszym tygodniu', 'guard']],
    how: 'Test A/B na nowych kontach, ruch po równo. Liczymy zdarzenia: aktywacja, ekran celów, cel wybrany.',
    run: ['od aktywacji do wybranego celu', 'leave', (w) => w === 'home'] },
  { id: 'login-flow', title: 'Logowanie: zakładki czy wybór', start: 'login-main', startB: 'login-pick', A: ['A · Zakładki', { 'bc-login-flow': 'tabs' }], B: ['B · Wybór na start', { 'bc-login-flow': 'pick' }],
    bet: 'Jeśli najpierw zapytamy, czym ktoś się loguje, mniej osób wpisze kartę tam, gdzie trzeba e-mail, i rzadziej zobaczy błąd przy pierwszej próbie.',
    goals: [['−30%', 'błędów przy pierwszej próbie logowania'], ['80%', 'loguje się za pierwszym razem'], ['bez wzrostu', 'czasu do zalogowania', 'guard']],
    how: 'Test A/B na powracających użytkownikach, ruch po równo. Liczymy zdarzenia: wejście do logowania, błąd, zalogowanie.',
    run: ['od dotknięcia do wysłania danych', 'tap', (w) => !/^login-(pick|main|mail)$/.test(w)] },
  { id: 'onb-look', title: 'Onboarding: ciemny czy jasny', start: 'onb-0', A: ['A · Ciemny ze zdjęciem', { 'bc-preset-v2': 'zdjecie' }], B: ['D · Jasny z wideo', { 'bc-preset-v2': 'marka-wideo' }],
    bet: 'Jeśli zamiast ciemnego ekranu ze zdjęciem pokażemy jasny ekran marki z nagrodami w ruchu, więcej osób zacznie rejestrację, bo od razu widzą, na co zbierają.',
    goals: [['+10%', 'osób, które z onboardingu wybierają „Dołącz do programu”'], ['70%', 'ogląda wszystkie trzy slajdy'], ['bez spadku', 'ukończonych rejestracji', 'guard']],
    how: 'Test A/B na nowych instalacjach, ruch po równo. Liczymy zdarzenia: slajd 1, 2 i 3, wybór „Dołącz” albo „Zaloguj się”.',
    run: ['od dotknięcia do „Dołącz” lub „Zaloguj się”', 'tap', (w) => /^(join|login)/.test(w)] },
];
// your own comparisons (Jarek, 10.12), built in the panel and kept in this browser
function loadCustom() { try { return JSON.parse(localStorage.getItem('bc-cmp-custom') || '[]'); } catch (e) { return []; } }
const saveCustom = (list) => localStorage.setItem('bc-cmp-custom', JSON.stringify(list));
const CMP = [...CMP_BASE, ...loadCustom()];
const DEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var builder = null;   // the comparison being built (var: the list renders before the builder code below runs)
const bare = (t) => String(t).replace(/^[A-Z] · /, '').replace(/ \/ [A-Z] · /g, ' / ');
// a comparison always shows our defaults around the one thing it compares, whatever was clicked in the panel before (Jarek, 11.12)
const pinDefaults = (ov) => Object.assign(Object.fromEntries(VARIANTS.filter((v) => v.key && v.def != null).map((v) => [v.key, String(v.def)])), ov);
const srcOf = (ov) => `index.html?app=1&ov=${encodeURIComponent(JSON.stringify(ov))}&r=${Date.now()}`;
function whenReady(f, fn, tries = 80) { const a = bcOf(f); if (a) return setTimeout(() => fn(a), 500); if (tries) setTimeout(() => whenReady(f, fn, tries - 1), 150); }
function applyCmpLayout() {
  document.body.classList.toggle('is-cmp', !!cmp);
  document.body.classList.toggle('cmp-side', !!cmp && cmp.layout === 'side');
  document.body.classList.toggle('cmp-ab', !!cmp && cmp.layout === 'ab');
  document.body.classList.toggle('show-B', !!cmp && cmp.layout === 'ab' && cmp.show === 'B');
  const c = cmp && CMP.find((x) => x.id === cmp.id);
  // the sides are A and B already: the variant's own letter goes, or it reads "A · A · ..." (Jarek, 10.12)
  $('.phone__tag', phone).textContent = c ? `A · ${bare(c.A[0])}` : ''; $('.phone__tag', phoneB).textContent = c ? `B · ${bare(c.B[0])}` : '';
  const sw = $$('.ab-switch [data-show]'); if (c) { sw[0].textContent = `A · ${bare(c.A[0])}`; sw[1].textContent = `B · ${bare(c.B[0])}`; }
  sw.forEach((b) => b.classList.toggle('is-on', !!cmp && b.dataset.show === cmp.show)); $('.ab-switch').dataset.on = cmp ? cmp.show : 'A';
  sessionStorage.setItem('bc-shell-cmp', cmp ? JSON.stringify(cmp) : ''); fit(); where = ''; lastSections = ''; renderCmp();
}
function startCmp(id, layout) {
  const c = CMP.find((x) => x.id === id); if (!c) return;
  cmp = { id, layout: 'side', show: 'A' };   // always two phones side by side (Jarek, 10.12: the layout switch is gone); layout kept for old saved state
  void layout;
  frame.src = srcOf(pinDefaults(c.A[1])); frameB.src = srcOf(pinDefaults(c.B[1])); runs = { A: newRun(), B: newRun() };
  [frame, frameB].forEach((f) => f.addEventListener('load', () => whenReady(f, (a) => a.go(f === frameB && c.startB ? c.startB : c.start)), { once: true }));
  applyCmpLayout();
}
function stopCmp() { cmp = null; frameB.src = 'about:blank'; frame.src = 'index.html?app=1&r=' + Date.now(); applyCmpLayout(); }
function renderCmp() {
  if (builder) { paneCmp.innerHTML = builderHTML(); return; }
  paneCmp.innerHTML = `<button type="button" class="cmp__new" data-cmp-new><span>+</span>Nowe porównanie</button>
    <div class="cmp"><b class="map__head">Ścieżki do porównania</b>${CMP.map((c) => `<div class="cmp__wrap"><button type="button" class="cmp__card${cmp && cmp.id === c.id ? ' is-on' : ''}" data-cmp="${c.id}">
      <b>${c.title}${c.custom ? '<em>Twoje</em>' : ''}</b><span class="cmp__ab"><span><i>A</i>${bare(c.A[0])}</span><span><i>B</i>${bare(c.B[0])}</span></span></button>${c.custom ? `<button type="button" class="cmp__del" data-cmp-del="${c.id}" aria-label="Usuń porównanie">${DEL}</button>` : ''}</div>`).join('')}</div>
    ${testCard()}
    `;
}
paneCmp.addEventListener('click', (e) => {
  if (builderClick(e)) return;
  const ms = e.target.closest('[data-measure]'); if (ms) return toggleMeasure(ms);
  const it = e.target.closest('[data-cmp]'); if (it) return startCmp(it.dataset.cmp);
  const ly = e.target.closest('[data-layout]'); if (ly) { sessionStorage.setItem('bc-shell-layout', ly.dataset.layout); if (cmp) { cmp.layout = ly.dataset.layout; cmp.show = 'A'; applyCmpLayout(); } else renderCmp(); return; }
  if (e.target.closest('[data-cmp-stop]')) stopCmp();
});
$$('.ab-switch [data-show]').forEach((b) => b.addEventListener('click', () => { if (!cmp) return; cmp.show = b.dataset.show; applyCmpLayout(); }));
// a comparison survives a reload of the view
try { const saved = JSON.parse(sessionStorage.getItem('bc-shell-cmp') || 'null'); if (saved && CMP.some((c) => c.id === saved.id)) startCmp(saved.id, saved.layout); else renderCmp(); } catch (e) { renderCmp(); }

/* ---------- coming back after a state (Jarek, 09.12): a state may move the phone on (a PIN set opens the dashboard);
   a bar at the top of the panel takes you back to the screen you tested ---------- */
let stOrigin = '';
const ret = document.createElement('button'); ret.type = 'button'; ret.className = 'st-return'; ret.hidden = true;
$('.side__body').before(ret);
ret.addEventListener('click', () => { const o = stOrigin; stOrigin = ''; ret.hidden = true; const a = bc(); if (a && o) a.go(o); });
setInterval(() => { if (!stOrigin) { ret.hidden = true; return; }
  if (where && where !== stOrigin) { ret.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14l-4-4 4-4"/><path d="M5 10h9a5 5 0 0 1 0 10h-2"/></svg><span>Wróć do: <b>${screenName(stOrigin)[1]}</b></span>`; ret.hidden = false; }
  else ret.hidden = true; }, 400);
// choosing a screen on the map is a new starting point
paneMap.addEventListener('click', (e) => { if (e.target.closest('[data-go]')) { stOrigin = ''; ret.hidden = true; } });

/* ---------- the test card (Kasper and Jarek, 09.12): every comparison is a bet with a definition of success.
   The bet and the targets are the plan for the real A/B test; "Ten przebieg" measures what you click here, live,
   from activation to a chosen goal, so the two paths can be set side by side on the spot ---------- */
var runs = { A: null, B: null };   // var: a saved comparison starts before this line runs
function newRun() { return { t0: 0, t1: 0, taps: 0, screens: new Set(), last: '' }; }
const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function testCard() {
  const c = cmp && CMP.find((x) => x.id === cmp.id); if (!c || !c.bet) return '';
  const col = (k) => `<div class="tc-run" data-run="${k}"><span class="tc-run__k"><i>${k}</i><em data-r="st">Czeka</em></span>
      <span class="tc-num"><b data-r="t">0:00</b><small>czas</small></span><span class="tc-num"><b data-r="n">0</b><small>dotknięcia</small></span><span class="tc-num"><b data-r="s">0</b><small>ekrany</small></span></div>`;
  const open = sessionStorage.getItem('bc-shell-measure') === '1';
  return `<div class="tc${open ? ' is-open' : ''}"><button type="button" class="tc-head" data-measure aria-expanded="${open}"><span><b>Mierz ten test</b><small>Przebieg na żywo, zakład i miara sukcesu</small></span><span class="tc-sw" aria-hidden="true"></span></button>
    <div class="tc-body"><div class="tc-body__in"><div class="tc-sec tc-sec--run"><span class="tc-lbl">Ten przebieg <small>${c.run[0]}</small></span>${col('A')}${col('B')}</div>
    <div class="tc-sec"><span class="tc-lbl">Zakład</span><p class="tc-bet">${c.bet}</p></div>
    <div class="tc-sec"><span class="tc-lbl">Miara sukcesu <small>przykładowe progi, ustalamy je na danych</small></span><div class="tc-goals">${c.goals.map((g) => `<div class="tc-goal${g[2] ? ' is-guard' : ''}"><b>${g[0]}</b><span>${g[2] ? '<em>Bezpiecznik</em> ' : ''}${g[1]}</span></div>`).join('')}</div></div>
    <div class="tc-sec"><span class="tc-lbl">Jak mierzymy</span><p class="tc-how">${c.how}</p></div></div></div></div>`;
}
// counting taps inside each phone; the run starts once the card is activated (the phone leaves the start screen)
function hookTaps(f, k) { f.addEventListener('load', () => { try { f.contentDocument.addEventListener('pointerdown', () => { const r = runs[k]; if (!r) return; const c = cmp && CMP.find((x) => x.id === cmp.id);
      if (!r.t0 && r.atStart && c && c.run && c.run[1] === 'tap') r.t0 = Date.now();   // a run that starts with the first touch
      if (r.t0 && !r.t1) r.taps++; }, true); } catch (e) {} }); }
hookTaps(frame, 'A'); hookTaps(frameB, 'B');
setInterval(() => { if (!cmp) return; const c = CMP.find((x) => x.id === cmp.id); if (!c || !c.bet) return;
  [['A', frame], ['B', frameB]].forEach(([k, f]) => { const r = runs[k]; if (!r) return; const a = bcOf(f); let w = ''; try { w = a ? a.where() : ''; } catch (e) {}
    if (w === c.start || w === c.startB) r.atStart = true;   // the phone first settles on the start screen, so screens passed while it loads never count
    if (r.atStart && w && w !== c.start && !r.t0 && c.run && c.run[1] === 'leave') r.t0 = Date.now();
    if (r.t0 && !r.t1 && w && w !== r.last) { r.screens.add(w); r.last = w; }
    if (r.t0 && !r.t1 && c.run[2](w)) { r.t1 = Date.now(); r.screens.delete(w); }
    const el = paneCmp.querySelector(`[data-run="${k}"]`); if (!el) return;
    el.querySelector('[data-r="t"]').textContent = r.t0 ? fmt((r.t1 || Date.now()) - r.t0) : '0:00';
    el.querySelector('[data-r="n"]').textContent = r.taps; el.querySelector('[data-r="s"]').textContent = r.screens.size;
    el.querySelector('[data-r="st"]').textContent = r.t1 ? 'Gotowe' : r.t0 ? 'W trakcie' : 'Czeka';
    el.classList.toggle('is-done', !!r.t1); el.classList.toggle('is-live', !!r.t0 && !r.t1); });
}, 250);

/* measuring is opt-in (Jarek, 09.12): switched on, both phones start the path again and the section opens; off, it folds away */
function toggleMeasure(btn) {
  const on = sessionStorage.getItem('bc-shell-measure') !== '1'; sessionStorage.setItem('bc-shell-measure', on ? '1' : '');
  const box = btn.closest('.tc'); box.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', on);
  if (!on || !cmp) return;
  const c = CMP.find((x) => x.id === cmp.id); runs = { A: newRun(), B: newRun() };
  frame.src = srcOf(pinDefaults(c.A[1])); frameB.src = srcOf(pinDefaults(c.B[1]));
  [frame, frameB].forEach((f) => f.addEventListener('load', () => whenReady(f, (a) => a.go(f === frameB && c.startB ? c.startB : c.start)), { once: true }));
}

/* ---------- the comparison builder (Jarek, 10.12): pick what the test covers and where it starts, set path A and path B
   variant by variant with the same chooser as the Ekran tab, save, and it runs. A path is just a set of chosen variants ---------- */
const AREAS = [['onb', 'Onboarding'], ['login', 'Logowanie'], ['join', 'Rejestracja']];
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const bval = (side, v) => (builder[side][v.id] !== undefined ? builder[side][v.id] : v.def);
const scope = () => VARIANTS.filter((v) => builder.areas.includes(v.area));
const startsIn = () => MAP.filter((g) => builder.areas.includes(g.area)).flatMap((g) => g.items.filter((x) => x[0] !== 'onb-intro'));
function startFor(side) { let st = builder.start; const lf = builder[side]['login-flow'], jf = builder[side]['join-flow'];
  if (/^login-(main|mail)$/.test(st) && lf === 'pick') st = 'login-pick'; if (st === 'login-pick' && lf !== 'pick') st = 'login-main';
  if (st === 'join-3' && jf === 'theirs') st = 'join-5'; if (/^join-[567]$/.test(st) && jf !== 'theirs') st = 'join-3'; return st; }
function newBuilder() { const env = envOf(frame), cur = {}; VARIANTS.forEach((v) => { cur[v.id] = variantValue(v, env); });
  builder = { name: `Moje porównanie ${loadCustom().length + 1}`, areas: ['login'], start: 'login-main', side: 'A', A: { ...cur }, B: { ...cur } }; renderCmp(); }
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function startGroups() { const out = []; MAP.filter((g) => builder.areas.includes(g.area)).forEach((g) => out.push([g.title, g.items.filter((x) => x[0] !== 'onb-intro')])); return out; }
const pillsHTML = () => (builder.areas.length ? builder.areas.map((a) => `<span class="dd__pill">${AREAS.find((x) => x[0] === a)[1]}<i role="button" aria-label="Usuń" data-cb-unarea="${a}">${DEL}</i></span>`).join('') : '<span class="dd__ph">Wybierz obszary</span>');
function builderHTML() {
  const vs = scope(), starts = startsIn(); if (!starts.some((x) => x[0] === builder.start)) builder.start = starts.length ? starts[0][0] : '';
  const diff = vs.filter((v) => bval('A', v) !== bval('B', v)), side = builder.side, ok = diff.length && builder.areas.length, dd = builder.dd;
  const startName = (starts.find((x) => x[0] === builder.start) || ['', ''])[1], startGroup = (startGroups().find(([, it]) => it.some((x) => x[0] === builder.start)) || [''])[0];
  const pills = pillsHTML();
  return `<div class="cb"><div class="cb__head"><b>Nowe porównanie</b><button type="button" class="cb__cancel" data-cb-cancel>Anuluj</button></div>
    <section class="cb__sec"><span class="cb__k">Nazwa</span><input class="cb__in" data-cb-name value="${esc(builder.name)}" maxlength="48"></section>
    <section class="cb__sec"><span class="cb__k">Zakres testu</span>
      <div class="dd${dd === 'areas' ? ' is-open' : ''}${builder.keepOpen && dd === 'areas' ? ' no-anim' : ''}"><button type="button" class="dd__f" data-dd-open="areas"><span class="dd__pills">${pills}</span>${DOWN}</button>
        <div class="dd__menu" role="listbox" aria-multiselectable="true">${AREAS.map(([a, t]) => `<button type="button" class="dd__o${builder.areas.includes(a) ? ' is-on' : ''}" data-cb-area="${a}"><i class="dd__box">${TICK}</i>${t}</button>`).join('')}</div></div>
      ${starts.length ? `<span class="cb__k cb__k--sub">Start od ekranu</span>
      <div class="dd${dd === 'start' ? ' is-open' : ''}"><button type="button" class="dd__f" data-dd-open="start"><span class="dd__v"><small>${startGroup}</small><b>${startName}</b></span>${DOWN}</button>
        <div class="dd__menu" role="listbox">${startGroups().map(([gt, items]) => `<span class="dd__g">${gt}</span>${items.map(([id, l]) => `<button type="button" class="dd__o dd__o--one${id === builder.start ? ' is-on' : ''}" data-cb-start="${id}">${l}<i class="dd__tick">${TICK}</i></button>`).join('')}`).join('')}</div></div>` : ''}
    </section>
    <section class="cb__sec"><span class="cb__k">Warianty</span><div class="seg cb__ab">${['A', 'B'].map((x) => `<button type="button" class="opt${side === x ? ' is-on' : ''}" data-cb-side="${x}">Ścieżka ${x}</button>`).join('')}</div>
      ${vs.length ? `<div class="cb__vars">${vs.map((v) => `<button type="button" class="dd__f cb__var${bval('A', v) !== bval('B', v) ? ' is-diff' : ''}" data-cb-var="${v.id}"><span class="dd__v"><small>${v.title}</small><b>${variantTitle(v, bval(side, v))}</b></span>${DOWN}</button>`).join('')}</div>` : '<p class="grp__hint">Wybierz obszary w zakresie testu.</p>'}
      <p class="cb__sum${ok ? '' : ' is-warn'}">${ok ? `<i class="cb__dot"></i>różni się w ścieżkach A i B` : 'Ścieżki A i B są na razie takie same. Zmień przynajmniej jeden wariant.'}</p></section>
    <button type="button" class="cb__go" data-cb-save${ok ? '' : ' disabled'}>Zapisz i porównaj</button></div>`;
}
function builderClick(e) {
  if (e.target.closest('[data-cmp-new]')) { newBuilder(); return true; }
  const del = e.target.closest('[data-cmp-del]'); if (del) { const id = del.dataset.cmpDel; saveCustom(loadCustom().filter((c) => c.id !== id));
    const k = CMP.findIndex((c) => c.id === id); if (k >= 0) CMP.splice(k, 1); if (cmp && cmp.id === id) stopCmp(); else renderCmp(); return true; }
  if (!builder) return false;
  if (e.target.closest('[data-cb-cancel]')) { builder = null; hidePreview(true); renderCmp(); return true; }
  const un = e.target.closest('[data-cb-unarea]'); if (un) { builder.areas = builder.areas.filter((x) => x !== un.dataset.cbUnarea); builder.dd = null; renderCmp(); return true; }
  const ddo = e.target.closest('[data-dd-open]'); if (ddo) { const name = ddo.dataset.ddOpen, open = builder.dd !== name; ddSet(open ? name : null); return true; }
  const ar = e.target.closest('[data-cb-area]'); if (ar) { const set = new Set(builder.areas); if (set.has(ar.dataset.cbArea)) set.delete(ar.dataset.cbArea); else set.add(ar.dataset.cbArea); builder.areas = AREAS.map((x) => x[0]).filter((x) => set.has(x));
    builder.keepOpen = true; renderCmp(); builder.keepOpen = false; return true; }
  const so = e.target.closest('[data-cb-start]'); if (so) { builder.start = so.dataset.cbStart; $$('[data-cb-start]', paneCmp).forEach((x) => x.classList.toggle('is-on', x === so));
    const f = $('[data-dd-open="start"] .dd__v', paneCmp); if (f) { f.querySelector('b').textContent = so.textContent; const g = so.closest('.dd__menu').querySelectorAll('.dd__g'); let gt = ''; g.forEach((h) => { if (h.compareDocumentPosition(so) & Node.DOCUMENT_POSITION_FOLLOWING) gt = h.textContent; }); f.querySelector('small').textContent = gt; }
    ddSet(null); return true; }
  const sd = e.target.closest('[data-cb-side]'); if (sd) { builder.side = sd.dataset.cbSide; renderCmp(); return true; }
  const vr = e.target.closest('[data-cb-var]'); if (vr) { const v = variantById(vr.dataset.cbVar), side = builder.side;
    hidePreview(true); openChooser(v, bval(side, v), (val) => { if (!builder) return; builder[side][v.id] = val; renderCmp(); }, `Ścieżka ${side}`, sideValues(side)); return true; }
  if (e.target.closest('[data-cb-save]')) { const vs = scope(), diff = vs.filter((v) => bval('A', v) !== bval('B', v)); if (!diff.length) return true;
    const ov = (x) => Object.fromEntries(vs.map((v) => [v.key, bval(x, v)])), lab = (x) => diff.map((v) => variantTitle(v, bval(x, v))).join(' · ');
    const c = { id: 'c' + Date.now(), custom: true, title: builder.name.trim() || 'Moje porównanie', start: startFor('A'), startB: startFor('B'), A: [lab('A'), ov('A')], B: [lab('B'), ov('B')] };
    saveCustom([...loadCustom(), c]); CMP.push(c); builder = null; hidePreview(true); startCmp(c.id); return true; }
  return !!e.target.closest('.cb');
}
paneCmp.addEventListener('input', (e) => { if (builder && e.target.matches('[data-cb-name]')) builder.name = e.target.value; });

// a click outside a dropdown closes it
document.addEventListener('click', (e) => { if (builder && builder.dd && !e.target.closest('.dd')) ddSet(null); });
// open one dropdown (or none) by class, so the list slides out and back in
function ddSet(name) { builder.dd = name; $$('.dd', paneCmp).forEach((d) => { const f = d.querySelector('[data-dd-open]'); d.classList.toggle('is-open', !!f && f.dataset.ddOpen === name); }); }
// inside a list, the hover glides from option to option like on the map
paneCmp.addEventListener('pointerover', (e) => { const o = e.target.closest('.dd__o'); if (!o) return; const m = o.closest('.dd__menu'); let h = m.querySelector('.dd__hl');
  if (!h) { h = document.createElement('i'); h.className = 'dd__hl'; m.prepend(h); }
  const first = !h.classList.contains('is-on'); if (first) h.classList.add('no-anim');
  h.style.transform = `translateY(${o.offsetTop}px)`; h.style.height = o.offsetHeight + 'px'; if (first) { void h.offsetWidth; h.classList.remove('no-anim'); } h.classList.add('is-on'); });
paneCmp.addEventListener('pointerout', (e) => { const m = e.target.closest('.dd__menu'); if (m && !(e.relatedTarget && m.contains(e.relatedTarget))) { const h = m.querySelector('.dd__hl'); if (h) h.classList.remove('is-on'); } });

/* ---------- the preview (Jarek, 10.12, like the tab thumbnails in the Comarch prototype): hover a variant in the builder, or a card
   in the chooser, and a small live phone shows that screen in that variant, beside what you point at ---------- */
const pv = document.createElement('div'); pv.className = 'pv'; pv.innerHTML = '<span class="pv__label"></span><div class="pv__screen"><span class="pv__sk"><i></i><i></i><i></i></span></div>'; document.body.appendChild(pv);
const pvScreen = pv.querySelector('.pv__screen'), pvLabel = pv.querySelector('.pv__label'), pvCache = new Map();
let pvKey = '', pvT = 0, pvHideT = 0;
function phoneValues() { const env = envOf(frame), o = {}; VARIANTS.forEach((v) => { o[v.id] = variantValue(v, env); }); return o; }
function sideValues(side) { const o = {}; VARIANTS.forEach((v) => { o[v.id] = bval(side, v); }); return o; }
function pvFrame(vals, screen) { const ov = {}; VARIANTS.forEach((v) => { ov[v.key] = vals[v.id]; }); const key = JSON.stringify([ov, screen]);
  let e = pvCache.get(key); if (!e) { const f = document.createElement('iframe'); f.className = 'pv__frame'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); e = { f, ready: false };
    f.addEventListener('load', () => whenReady(f, (a) => { a.go(screen); setTimeout(() => { e.ready = true; if (pvKey === key) pv.classList.add('is-ready'); }, 600); }), { once: true });
    f.src = srcOf(ov); pvScreen.appendChild(f); pvCache.set(key, e);
    if (pvCache.size > 6) { const [k0, e0] = pvCache.entries().next().value; if (k0 !== key) { e0.f.remove(); pvCache.delete(k0); } } }
  return [key, e]; }
function showPreview(anchor, vals, screen, label) { clearTimeout(pvHideT); clearTimeout(pvT); const visible = pv.classList.contains('is-on');
  pvT = setTimeout(() => { const [key, e] = pvFrame(vals, screen); pvKey = key;
    pvCache.forEach((x, k) => x.f.classList.toggle('is-on', k === key)); pv.classList.toggle('is-ready', e.ready); pvLabel.textContent = label;
    const r = anchor.getBoundingClientRect(), card = anchor.closest('.vch__card'), side = $('.side'), W = 172, H = 372;
    let x = card ? card.getBoundingClientRect().right + 18 : side.getBoundingClientRect().left - W - 20, y = r.top + r.height / 2 - H / 2;
    y = Math.max(16, Math.min(innerHeight - H - 16, y));
    if (!pv.classList.contains('is-on')) { pv.classList.add('is-still'); void pv.offsetWidth; }   // appearing: no glide from the last place
    pv.style.left = `${Math.round(x)}px`; pv.style.top = `${Math.round(y)}px`; void pv.offsetWidth; pv.classList.remove('is-still'); pv.classList.add('is-on'); }, visible ? 60 : 320); }
function hidePreview(now) { clearTimeout(pvT); clearTimeout(pvHideT); pvHideT = setTimeout(() => pv.classList.remove('is-on'), now ? 0 : 140); }
paneCmp.addEventListener('mouseover', (e) => { const r = e.target.closest('[data-cb-var]'); if (!r || !builder) return; const v = variantById(r.dataset.cbVar), side = builder.side;
  showPreview(r, sideValues(side), v.shot(bval(side, v)), `Ścieżka ${side} · ${variantTitle(v, bval(side, v))}`); });
paneCmp.addEventListener('mouseout', (e) => { if (e.target.closest('[data-cb-var]') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-cb-var]') === e.target.closest('[data-cb-var]'))) hidePreview(); });
// hover previews live only in Porównaj now (Jarek, 10.12): the chooser previews when the builder opened it, the Map and the Screen tab do not
chooser.addEventListener('mouseover', (e) => { const o = e.target.closest('[data-val]'); if (!o || !chooserBase || !builder) return; const { v, base } = chooserBase;
  showPreview(o, { ...base, [v.id]: o.dataset.val }, v.shot(o.dataset.val), variantTitle(v, o.dataset.val)); });
chooser.addEventListener('mouseout', (e) => { const o = e.target.closest('[data-val]'); if (o && !(e.relatedTarget && o.contains(e.relatedTarget))) hidePreview(); });
chooser.addEventListener('click', () => hidePreview(true), true);

paneScreen.addEventListener('mouseover', (e) => { const o = e.target.closest('[data-var-o]'); if (!o || !builder) return; const v = variantById(o.dataset.varO);
  showPreview(o, { ...phoneValues(), [v.id]: o.dataset.val }, v.shot(o.dataset.val), variantTitle(v, o.dataset.val)); });
paneScreen.addEventListener('mouseout', (e) => { const o = e.target.closest('[data-var-o]'); if (o && !(e.relatedTarget && o.contains(e.relatedTarget))) hidePreview(); });

/* while comparing (Jarek, 10.12): a bar on top of every tab says so, with a clear way out; the map moves both phones until then */
const cbar = document.createElement('div'); cbar.className = 'cmp-bar'; cbar.hidden = true; $('.side__body').before(cbar);
function syncCmpBar() { const c = cmp && CMP.find((x) => x.id === cmp.id); cbar.hidden = !c;
  if (c) cbar.innerHTML = `<span class="cmp-bar__t"><small>Porównujesz</small><b>${c.title}</b></span><button type="button" class="cmp-bar__x" data-cmp-stop>Zakończ porównanie</button>`; }
cbar.addEventListener('click', (e) => { if (e.target.closest('[data-cmp-stop]')) stopCmp(); });
setInterval(syncCmpBar, 400); syncCmpBar();

/* the panel folds away to test the screen alone, and comes back (Jarek, 10.12) */
function setSide(off) { document.body.classList.toggle('side-off', off); localStorage.setItem('bc-side-off', off ? '1' : ''); hidePreview(true);
  const t0 = performance.now(); (function f(now) { fit(); if (now - t0 < 520) requestAnimationFrame(f); })(t0); }
$('#side-hide').addEventListener('click', () => setSide(true));
$('#side-show').addEventListener('click', () => setSide(false));
if (localStorage.getItem('bc-side-off') === '1') setSide(true);

/* previews load ahead (Jarek, 10.12: faster on hover): when a screen's variants or the builder show, their previews are built in the
   background one after another, so a resting hover usually finds them ready */
let warmQ = [], warmT = 0;
function prewarm(list) { warmQ = list.slice(0, 4);   // a few at most: each preview is a whole running app
  clearTimeout(warmT); (function next() { const it = warmQ.shift(); if (!it) return; pvFrame(it[0], it[1]); warmT = setTimeout(next, 350); })(); }
function warmScreen() { if (cmp || builder) return; const env = envOf(primary()), base = phoneValues();
  prewarm(variantsAt(where, env).filter((v) => v.kind !== 'path').flatMap((v) => v.opts.map(([val]) => [{ ...base, [v.id]: val }, v.shot(val)]))); }
function warmBuilder() { if (!builder) return; const side = builder.side, vals = sideValues(side); prewarm(scope().map((v) => [vals, v.shot(bval(side, v))])); }
// warm up only when the pointer comes to the variants, once per screen (or builder side), so the stage is not slowed for nothing
let lastWarm = '';
const warmNow = () => { const k = builder ? 'b' + builder.side + builder.areas.join() : 's' + where; if (k === lastWarm) return; lastWarm = k; if (builder) warmBuilder(); };   // no warming for the Screen tab: it has no previews any more
paneCmp.addEventListener('pointerenter', warmNow); paneCmp.addEventListener('pointerover', (e) => { if (e.target.closest('[data-cb-side]')) setTimeout(warmNow, 50); });

// the QR card in the bottom-left corner: opens above its button, closes on a second click, Escape or a click elsewhere
{ const btn = $('#qr-btn'), pop = $('#qr-pop'); let t = 0;
  const set = (on) => { clearTimeout(t); btn.setAttribute('aria-expanded', String(on)); if (on) { pop.hidden = false; requestAnimationFrame(() => pop.classList.add('is-on')); } else { pop.classList.remove('is-on'); t = setTimeout(() => { pop.hidden = true; }, 260); } };
  btn.addEventListener('click', (e) => { e.stopPropagation(); set(pop.hidden || !pop.classList.contains('is-on')); });
  addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target)) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) set(false); });
  /* a click into a phone (an iframe) takes the focus away */ addEventListener('blur', () => { if (!pop.hidden) set(false); }); }

// the tutorial video (Jarek, 11.12): shows once, the first time the panel opens (right after the password); the "Film" button brings it back
{ const box = $('#tut'), vid = $('#tut-video'), btn = $('#tut-btn');
  const open = () => { box.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-on'))); setTimeout(() => { const g = box.querySelector('.tut__go'); if (g) g.focus(); }, 60); };
  const close = () => { box.classList.remove('is-on'); try { vid.pause(); } catch (e) {} setTimeout(() => { box.hidden = true; }, 380); };
  btn.addEventListener('click', open);
  box.addEventListener('click', (e) => { if (e.target.closest('[data-tut-close]')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
  let seen = true; try { seen = localStorage.getItem('bc-tut') === 'seen'; localStorage.setItem('bc-tut', 'seen'); } catch (e) {}
  if (!seen) setTimeout(open, 700); }
