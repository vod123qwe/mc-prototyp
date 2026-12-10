// The desktop view: the app in a phone on a light stage, a panel on the right with two pillars:
// "Mapa" first (every screen, one click away; the design system below), then "Ekran" (the variants and states of that screen).
// The app runs in the iframe and exposes window.__bc (sections, where, go); both are on the same origin.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const frame = $('#app'), phone = $('#phone'), paneScreen = $('#pane-screen'), paneMap = $('#pane-map'), paneCmp = $('#pane-cmp');
// the second phone, for comparing two variants of a path
const phoneB = phone.cloneNode(true); phoneB.id = 'phoneB'; const frameB = $('iframe', phoneB); frameB.id = 'appB'; frameB.src = 'about:blank'; frameB.title = 'Prototyp, wariant B'; phone.after(phoneB);

const MAP = [
  { area: 'onb', title: 'Onboarding', items: [['onb-0', 'Płać kartą, zbieraj punkty'], ['onb-1', 'Ponad 150 nagród'], ['onb-2', 'Oferty specjalne']] },
  { area: 'login', title: 'Logowanie', flow: { key: 'bc-login-flow', def: 'tabs', opts: [['tabs', 'A · Zakładki'], ['pick', 'B · Wybór na start']], extra: { pick: [['login-pick', 'Wybór: karta albo e-mail']] } }, items: [['login-main', 'Karta i data urodzenia'], ['login-mail', 'E-mail i hasło'], ['login-complete', 'Uzupełnij dane konta'], ['login-code', 'Kod z poczty'], ['login-bio', 'Face ID albo PIN'], ['login-pin', 'Ustaw PIN'], ['login-reset', 'Nie pamiętasz hasła'], ['login-sent', 'Link wysłany'], ['login-locked', 'Konto zablokowane']] },
  { area: 'join', title: 'Rejestracja', items: [['join-1', 'Sprawdź swoją kartę'], ['join-2', 'Potwierdź w aplikacji banku'], ['join-data', 'Uzupełnij dane (karta z banku)'], ['join-3', 'Na co zbierasz?']] },
  { area: 'join', title: 'Rejestracja: obecna aplikacja', items: [['join-5', 'Jak zbierać punkty?'], ['join-6', 'Co Cię interesuje?'], ['join-7', 'Wybierz nagrodę']] },
  { area: 'home', title: 'Po zalogowaniu', items: [['home', 'Pulpit']] },
];
// what can be switched on each screen: [panel section id, item label] (Jarek, 09.12: the "Ekran" tab follows the chosen screen)
const ONB = [['onboarding', 'Wygląd']], ART = [['login', 'Ilustracja na ekranach stanu']];
const PROPS = { 'onb-0': ONB, 'onb-1': ONB, 'onb-2': ONB,  'join-1': [['join', 'Bank karty']], 'join-2': [['join', 'Po aktywacji'], ['join', 'Bank karty']], 'join-3': [['join', 'Po aktywacji', 'flow']], 'join-5': [['join', 'Po aktywacji', 'flow']], 'join-6': [['join', 'Po aktywacji', 'flow']], 'join-7': [['join', 'Po aktywacji', 'flow']], 'join-data': [['join', 'Bank karty']] };
// states that follow from what you type on the screen
const HINTS = { 'join-1': 'Wynik sprawdzenia karty zależy od pierwszej cyfry: 1 nie rozpoznajemy, 2 bank spoza programu, 3 karta Mastercard spoza programu (propozycja zamówienia innej), 4 to nie jest karta Mastercard, 6 karta już w programie z banku (uzupełnij dane), 5 i 7–9 karta bierze udział.',
  'join-data': 'Pojawia się po karcie zaczynającej się od 6: bank dodał ją do programu, brakuje konta w aplikacji.',
  'login-complete': 'Pojawia się po zalogowaniu kartą zaczynającą się od 6 (albo po wyborze „Karta z banku, bez konta”).',
  'join-3': 'Bez wybranego celu przycisk podpowiada, czego brakuje. Wybrane cele trafiają na pulpit.' };
// states to play on a screen (Jarek, 09.12): a click puts sample data in and shows the answer on the phone
const STATES = {
  'login-main': [['card-ok', 'Poprawne dane'], ['card-badnum', 'Zły numer karty'], ['card-mismatch', 'Dane się nie zgadzają'], ['card-notin', 'Karta spoza programu'],
    ['card-factory', 'Karta z banku, bez konta'], ['card-locked', 'Za dużo prób'], ['card-empty', 'Puste pola']],
  'login-mail': [['mail-ok', 'Poprawne dane'], ['mail-bad', 'Zły adres e-mail'], ['mail-empty', 'Puste pola']],
  'login-complete': [['complete-ok', 'Poprawne dane'], ['complete-empty', 'Puste pola']],
  'login-code': [['code-ok', 'Kod z poczty'], ['code-bad', 'Zły kod']],
  'login-pin': [['pin-ok', 'PIN ustawiony'], ['pin-weak', 'Za prosty PIN'], ['pin-mismatch', 'PIN-y się różnią']],
  'login-reset': [['reset-ok', 'Link wysłany'], ['reset-bad', 'Zły adres e-mail']],
  'join-1': [['ok', 'Karta bierze udział'], ['factory', 'Karta już w programie (z banku)'], ['type', 'Karta Mastercard spoza programu'], ['bank', 'Bank nie bierze udziału'],
    ['notmc', 'To nie jest karta Mastercard'], ['unknown', 'Nie rozpoznajemy karty'], ['short', 'Za mało cyfr'], ['empty', 'Puste pole']],
  'join-data': [['bad', 'Zły e-mail i data'], ['empty', 'Puste pola']],
  'join-3': [['some', 'Dwa cele wybrane'], ['none', 'Bez wybranego celu'], ['filter', 'Sortuj i filtruj']],
};
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5v9l7-4.5z"/></svg>';
const screenName = (id) => { for (const g of MAP) { const f = g.items.find(([k]) => k === id); if (f) return [g.title, f[1]]; } return ['', '']; };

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
function fit() { const two = cmp && cmp.layout === 'side', top = cmp ? 104 : 56;
  const s = Math.min(1, (innerHeight - top) / 876, (innerWidth - 400) / (two ? 2 * 418 + 96 : 440)); [phone, phoneB].forEach((p) => p && p.style.setProperty('--s', s.toFixed(3))); }
addEventListener('resize', fit); fit();

/* ---------- status bar and home bar follow the screen (dark or light) ---------- */
function syncTone() { [[frame, phone], [frameB, phoneB]].forEach(([f, p]) => { try { p.classList.toggle('is-light', f.contentDocument.documentElement.classList.contains('is-light')); } catch (e) { /* not ready */ } }); }

/* ---------- tabs ---------- */
function setTab(t) { $$('.side__tabs [data-tab]').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); });
  $$('.side__pane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === t)); $('.side__tabs').dataset.on = t; sessionStorage.setItem('bc-shell-tab2', t); }
$$('.side__tabs [data-tab]').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
setTab(sessionStorage.getItem('bc-shell-tab2') || 'map');

/* ---------- "Ekran": the variants and states of the screen on the phone ---------- */
function screenItems(api) { return (PROPS[where] || []).map(([sid, label, demo]) => { const sec = api.sections().find((x) => x.id === sid); const i = sec ? sec.items.findIndex((x) => x.label === label) : -1; return i < 0 ? null : { sid, i, it: sec.items[i], demo }; }).filter(Boolean); }
function renderScreen() {
  const api = bc(); if (!api) { paneScreen.innerHTML = empty('phone', 'Ładuję prototyp…'); return; }
  if (cmp) { if (lastSections !== 'cmp') { lastSections = 'cmp'; paneScreen.innerHTML = empty('split', 'Porównujesz dwa warianty', 'Ustawienia ekranu są stałe dla A i B. Zakończ porównanie, żeby je zmieniać.'); const tn = $('[data-tab="screen"] .tab-n'); if (tn) tn.classList.remove('is-on'); } return; }
  const items = screenItems(api), sig = JSON.stringify([where, items.map((x) => x.it.get())]); if (sig === lastSections) return; lastSections = sig;
  const [group, name] = screenName(where), hint = HINTS[where], st = STATES[where] || [];
  const n = items.length + st.length; const tn = $('[data-tab="screen"] .tab-n'); if (tn) { tn.textContent = n || ''; tn.classList.toggle('is-on', !!n); }
  paneScreen.innerHTML = `<div class="scr"><small>${group}</small><b>${name}</b></div>`
    + (items.length || (hint && !st.length) ? `<div class="grp">${items.map((x) => item(x.sid, x.i, x.it, x.demo)).join('')}${hint && !st.length ? `<p class="grp__hint">${hint}</p>` : ''}</div>` : '')
    + (st.length ? `<div class="grp"><span class="row__label">Stany do przetestowania</span><div class="st-list">${st.map(([k, l]) => `<button type="button" class="st-btn" data-state="${k}"><i>${PLAY}</i>${l}</button>`).join('')}</div>${hint ? `<p class="grp__hint">${hint}</p>` : ''}</div>` : '')
    + (!n && !hint ? empty('sliders', 'Ten ekran nie ma wariantów', 'Wybierz inny ekran na mapie albo zajrzyj do zakładki Porównaj.') : '');
}
function item(sid, i, it, demo) {
  const v = it.get(), key = `${sid}:${i}`, dm = demo ? ` data-demo="${demo}"` : '';
  if (it.type === 'toggle') return `<label class="row row--toggle"><span>${it.label}</span><input type="checkbox" data-key="${key}" ${v ? 'checked' : ''}><i class="sw"></i></label>`;
  const opts = it.opts.map(([val, lab]) => `<button type="button" class="opt${String(v) === String(val) ? ' is-on' : ''}" data-key="${key}" data-val="${val}"${dm}>${lab}</button>`).join('');
  return `<div class="row"><span class="row__label">${it.label}</span><div class="${it.type === 'seg' && it.opts.length <= 3 ? 'seg' : 'list'}">${opts}</div></div>`;
}
function findItem(key) { const [sid, i] = key.split(':'); const s = bc().sections().find((x) => x.id === sid); return s && s.items[+i]; }
paneScreen.addEventListener('click', (e) => { const sb = e.target.closest('[data-state]'); if (sb && bc()) { stOrigin = where; bc().state(where, sb.dataset.state); return; } });
paneScreen.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b) return; const it = findItem(b.dataset.key); if (!it) return; it.set(b.dataset.val); lastSections = ''; renderScreen(); if (b.dataset.demo === 'demo') bc().demo();
  // ours <-> theirs after activation: the reward choice of one version is the reward choice of the other
  if (b.dataset.demo === 'flow' && /^join-[3567]$/.test(where)) bc().go(b.dataset.val === 'theirs' ? (where === 'join-3' ? 'join-7' : where) : 'join-3'); });
paneScreen.addEventListener('change', (e) => { const c = e.target.closest('input[data-key]'); if (!c) return; const it = findItem(c.dataset.key); if (it) it.set(c.checked); lastSections = ''; renderScreen(); });

/* ---------- "Mapa": every screen; a click takes the phone there ---------- */
/* a section can have whole-path variants (Jarek, 10.12): a switch at its head swaps the list of screens below and leads the phone that way */
const flowOf = (g) => { if (!g.flow) return ''; let v = ''; try { v = frame.contentWindow.localStorage.getItem(g.flow.key) || ''; } catch (e) {} return g.flow.opts.some((o) => o[0] === v) ? v : g.flow.def; };
const itemsOf = (g) => (g.flow ? [...((g.flow.extra || {})[flowOf(g)] || []), ...g.items] : g.items);
function renderMap() {
  paneMap.innerHTML = MAP.map((g, gi) => `<div class="map"><b class="map__head">${g.title}</b>${g.flow ? `<div class="map__flow" role="radiogroup" aria-label="Wariant ścieżki">${g.flow.opts.map(([v, t]) => `<button type="button" class="map__fv${flowOf(g) === v ? ' is-on' : ''}" data-flow-g="${gi}" data-flow-v="${v}">${t}</button>`).join('')}</div>` : ''}<ol>${itemsOf(g).map(([id, lab]) =>
    `<li><button type="button" class="map__it${id === where ? ' is-on' : ''}" data-go="${id}"><i></i>${lab}</button></li>`).join('')}</ol></div>`).join('');
}
// while comparing, the map takes both phones to the same screen
paneMap.addEventListener('click', (e) => { const fv = e.target.closest('[data-flow-v]'); if (fv) { const g = MAP[+fv.dataset.flowG];
    (cmp ? [frame, frameB] : [frame]).forEach((f) => { try { f.contentWindow.localStorage.setItem(g.flow.key, fv.dataset.flowV); } catch (err) {} const a = bcOf(f); if (a) a.go(itemsOf(g)[0][0]); });
    renderMap(); return; } });
paneMap.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b) return; (cmp ? [frame, frameB] : [frame]).forEach((f) => { const a = bcOf(f); if (a) a.go(b.dataset.go); }); });

/* ---------- follow the app ---------- */
function tick() { const api = bc(); if (!api) return; let w = ''; try { w = api.where(); } catch (e) { return; }
  syncTone();
  if (w !== where) { where = w; renderMap(); lastSections = ''; }
  renderScreen(); }
frame.addEventListener('load', () => { where = ''; lastSections = ''; renderMap(); tick(); });
setInterval(tick, 400); renderMap(); renderScreen();

$('#restart').addEventListener('click', () => { if (cmp) return startCmp(cmp.id); frame.src = 'index.html?app=1&r=' + Date.now(); });

/* ---------- one hover background that glides between the items (Jarek, 09.12) ---------- */
const sideBody = $('.side__body'), hl = document.createElement('i');
hl.className = 'hover-hl'; hl.setAttribute('aria-hidden', 'true'); sideBody.prepend(hl);
sideBody.addEventListener('pointerover', (e) => {
  const t = e.target.closest('.map__it, .list .opt, .st-btn'); if (!t) return;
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
const CMP = [
  { id: 'join-flow', title: 'Rejestracja: nasza czy obecna', start: 'join-2', A: ['Nasza: od razu cele', { 'bc-join-flow': 'ours' }], B: ['Obecna: powitanie', { 'bc-join-flow': 'theirs' }],
    bet: 'Jeśli zaraz po aktywacji pokażemy cele z filtrami, więcej osób wybierze cel i zrobi to szybciej niż po powitaniu i wyborze pasji.',
    goals: [['80%', 'nowych osób kończy rejestrację z wybranym celem'], ['< 1 min', 'od aktywacji do wybranego celu (mediana)'], ['bez wzrostu', 'zmian celu w pierwszym tygodniu', 'guard']],
    how: 'Test A/B na nowych kontach, ruch po równo. Liczymy zdarzenia: aktywacja, ekran celów, cel wybrany.',
    run: ['od aktywacji do wybranego celu', 'leave', (w) => w === 'home'] },
  { id: 'login-flow', title: 'Logowanie: zakładki czy wybór', start: 'login-main', startB: 'login-pick', A: ['Zakładki karta i e-mail', { 'bc-login-flow': 'tabs' }], B: ['Najpierw wybór, potem pola', { 'bc-login-flow': 'pick' }],
    bet: 'Jeśli najpierw zapytamy, czym ktoś się loguje, mniej osób wpisze kartę tam, gdzie trzeba e-mail, i rzadziej zobaczy błąd przy pierwszej próbie.',
    goals: [['−30%', 'błędów przy pierwszej próbie logowania'], ['80%', 'loguje się za pierwszym razem'], ['bez wzrostu', 'czasu do zalogowania', 'guard']],
    how: 'Test A/B na powracających użytkownikach, ruch po równo. Liczymy zdarzenia: wejście do logowania, błąd, zalogowanie.',
    run: ['od dotknięcia do wysłania danych', 'tap', (w) => !/^login-(pick|main|mail)$/.test(w)] },
  { id: 'onb-look', title: 'Onboarding: ciemny czy jasny', start: 'onb-0', A: ['Ciemny ze zdjęciem', { 'bc-preset-v2': 'zdjecie' }], B: ['Jasny z wideo', { 'bc-preset-v2': 'marka-wideo' }],
    bet: 'Jeśli zamiast ciemnego ekranu ze zdjęciem pokażemy jasny ekran marki z nagrodami w ruchu, więcej osób zacznie rejestrację, bo od razu widzą, na co zbierają.',
    goals: [['+10%', 'osób, które z onboardingu wybierają „Dołącz do programu”'], ['70%', 'ogląda wszystkie trzy slajdy'], ['bez spadku', 'ukończonych rejestracji', 'guard']],
    how: 'Test A/B na nowych instalacjach, ruch po równo. Liczymy zdarzenia: slajd 1, 2 i 3, wybór „Dołącz” albo „Zaloguj się”.',
    run: ['od dotknięcia do „Dołącz” lub „Zaloguj się”', 'tap', (w) => /^(join|login)/.test(w)] },
];
const srcOf = (ov) => `index.html?app=1&ov=${encodeURIComponent(JSON.stringify(ov))}&r=${Date.now()}`;
function whenReady(f, fn, tries = 80) { const a = bcOf(f); if (a) return setTimeout(() => fn(a), 500); if (tries) setTimeout(() => whenReady(f, fn, tries - 1), 150); }
function applyCmpLayout() {
  document.body.classList.toggle('is-cmp', !!cmp);
  document.body.classList.toggle('cmp-side', !!cmp && cmp.layout === 'side');
  document.body.classList.toggle('cmp-ab', !!cmp && cmp.layout === 'ab');
  document.body.classList.toggle('show-B', !!cmp && cmp.layout === 'ab' && cmp.show === 'B');
  const c = cmp && CMP.find((x) => x.id === cmp.id);
  $('.phone__tag', phone).textContent = c ? `A · ${c.A[0]}` : ''; $('.phone__tag', phoneB).textContent = c ? `B · ${c.B[0]}` : '';
  const sw = $$('.ab-switch [data-show]'); if (c) { sw[0].textContent = `A · ${c.A[0]}`; sw[1].textContent = `B · ${c.B[0]}`; }
  sw.forEach((b) => b.classList.toggle('is-on', !!cmp && b.dataset.show === cmp.show)); $('.ab-switch').dataset.on = cmp ? cmp.show : 'A';
  sessionStorage.setItem('bc-shell-cmp', cmp ? JSON.stringify(cmp) : ''); fit(); where = ''; lastSections = ''; renderCmp();
}
function startCmp(id, layout) {
  const c = CMP.find((x) => x.id === id); if (!c) return;
  cmp = { id, layout: layout || (cmp && cmp.layout) || sessionStorage.getItem('bc-shell-layout') || 'side', show: 'A' };
  frame.src = srcOf(c.A[1]); frameB.src = srcOf(c.B[1]); runs = { A: newRun(), B: newRun() };
  [frame, frameB].forEach((f) => f.addEventListener('load', () => whenReady(f, (a) => a.go(f === frameB && c.startB ? c.startB : c.start)), { once: true }));
  applyCmpLayout();
}
function stopCmp() { cmp = null; frameB.src = 'about:blank'; frame.src = 'index.html?app=1&r=' + Date.now(); applyCmpLayout(); }
function renderCmp() {
  const ly = cmp ? cmp.layout : (sessionStorage.getItem('bc-shell-layout') || 'side');
  paneCmp.innerHTML = `<div class="grp"><div class="row"><span class="row__label">Układ</span><div class="seg">
      <button type="button" class="opt${ly === 'side' ? ' is-on' : ''}" data-layout="side">Obok siebie</button>
      <button type="button" class="opt${ly === 'ab' ? ' is-on' : ''}" data-layout="ab">Jeden telefon A/B</button></div></div></div>
    <div class="cmp"><b class="map__head">Ścieżki do porównania</b>${CMP.map((c) => `<button type="button" class="cmp__card${cmp && cmp.id === c.id ? ' is-on' : ''}" data-cmp="${c.id}">
      <b>${c.title}</b><span class="cmp__ab"><span><i>A</i>${c.A[0]}</span><span><i>B</i>${c.B[0]}</span></span></button>`).join('')}</div>
    ${testCard()}
    ${cmp ? '<button type="button" class="cmp__stop" data-cmp-stop>Zakończ porównanie</button>' : empty('split', 'Wybierz ścieżkę do porównania', 'Obok pojawi się wariant B. Mapa prowadzi oba telefony na ten sam ekran.')}`;
}
paneCmp.addEventListener('click', (e) => {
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
      if (!r.t0 && r.atStart && c && c.run[1] === 'tap') r.t0 = Date.now();   // a run that starts with the first touch
      if (r.t0 && !r.t1) r.taps++; }, true); } catch (e) {} }); }
hookTaps(frame, 'A'); hookTaps(frameB, 'B');
setInterval(() => { if (!cmp) return; const c = CMP.find((x) => x.id === cmp.id); if (!c || !c.bet) return;
  [['A', frame], ['B', frameB]].forEach(([k, f]) => { const r = runs[k]; if (!r) return; const a = bcOf(f); let w = ''; try { w = a ? a.where() : ''; } catch (e) {}
    if (w === c.start || w === c.startB) r.atStart = true;   // the phone first settles on the start screen, so screens passed while it loads never count
    if (r.atStart && w && w !== c.start && !r.t0 && c.run[1] === 'leave') r.t0 = Date.now();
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
  frame.src = srcOf(c.A[1]); frameB.src = srcOf(c.B[1]);
  [frame, frameB].forEach((f) => f.addEventListener('load', () => whenReady(f, (a) => a.go(f === frameB && c.startB ? c.startB : c.start)), { once: true }));
}
