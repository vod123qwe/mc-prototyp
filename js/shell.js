// The desktop view: the app in a phone on a light stage, a panel on the right with two pillars:
// "Ekran" (the variants and states you can switch) and "Mapa" (every screen, one click away; the design system below).
// The app runs in the iframe and exposes window.__bc (sections, where, go); both are on the same origin.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const frame = $('#app'), phone = $('#phone'), paneScreen = $('#pane-screen'), paneMap = $('#pane-map');

const MAP = [
  { area: 'onb', title: 'Onboarding', items: [['onb-0', 'Płać kartą, zbieraj punkty'], ['onb-1', 'Ponad 150 nagród'], ['onb-2', 'Oferty specjalne']] },
  { area: 'login', title: 'Logowanie', items: [['login-main', 'Karta i data urodzenia'], ['login-mail', 'E-mail i hasło'], ['login-code', 'Kod z poczty'], ['login-bio', 'Face ID albo PIN'], ['login-pin', 'Ustaw PIN'], ['login-reset', 'Nie pamiętasz hasła'], ['login-sent', 'Link wysłany'], ['login-locked', 'Konto zablokowane']] },
  { area: 'join', title: 'Rejestracja', items: [['join-1', 'Sprawdź swoją kartę'], ['join-2', 'Potwierdź w aplikacji banku'], ['join-3', 'Na co zbierasz?']] },
  { area: 'home', title: 'Po zalogowaniu', items: [['home', 'Pulpit']] },
];
// which panel section belongs to which part of the app
const AREA_OF = { onboarding: 'onb', login: 'login', join: 'join' };
// how to reach the states that follow from what you type (shown under the section)
const HINTS = { join: 'Wynik sprawdzenia karty zależy od pierwszej cyfry: 1 nie rozpoznajemy, 2 bank spoza programu, 3 rodzaj karty bez punktów, 4 Visa, 5–9 karta bierze udział.' };

const bc = () => (frame.contentWindow && frame.contentWindow.__bc) || null;
const areaOf = (id) => (id || '').split('-')[0];
let where = '', lastSections = '';

/* ---------- the phone fits the window ---------- */
function fit() { const s = Math.min(1, (innerHeight - 56) / 876, (innerWidth - 400) / 440); phone.style.setProperty('--s', s.toFixed(3)); }
addEventListener('resize', fit); fit();

/* ---------- status bar and home bar follow the screen (dark or light) ---------- */
function syncTone() { try { const light = frame.contentDocument.documentElement.classList.contains('is-light'); phone.classList.toggle('is-light', light); } catch (e) { /* not ready */ } }

/* ---------- tabs ---------- */
function setTab(t) { $$('.side__tabs [data-tab]').forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); });
  $$('.side__pane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === t)); $('.side__tabs').dataset.on = t; sessionStorage.setItem('bc-shell-tab', t); }
$$('.side__tabs [data-tab]').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
setTab(sessionStorage.getItem('bc-shell-tab') || 'screen');

/* ---------- "Ekran": the variants and states, the section of the screen you are on first ---------- */
function renderScreen() {
  const api = bc(); if (!api) { paneScreen.innerHTML = '<p class="side__empty">Ładuję prototyp…</p>'; return; }
  const area = areaOf(where), secs = [...api.sections(), ...Object.keys(HINTS).filter((k) => !api.sections().some((s) => s.id === k)).map((k) => ({ id: k, title: 'Rejestracja', items: [] }))];
  const sig = JSON.stringify([area, secs.map((s) => s.items.map((i) => i.get()))]); if (sig === lastSections) return; lastSections = sig;
  const order = [...secs].sort((a, b) => (AREA_OF[b.id] === area) - (AREA_OF[a.id] === area));
  paneScreen.innerHTML = order.map((s) => {
    const here = AREA_OF[s.id] === area;
    return `<div class="grp${here ? ' is-here' : ''}"><div class="grp__head"><b>${s.title}</b>${here ? '<span class="grp__now">Na ekranie</span>' : ''}</div>
      ${s.items.map((it, i) => item(s.id, i, it)).join('')}${HINTS[s.id] ? `<p class="grp__hint">${HINTS[s.id]}</p>` : ''}</div>`;
  }).join('');
}
function item(sid, i, it) {
  const v = it.get(), key = `${sid}:${i}`;
  if (it.type === 'toggle') return `<label class="row row--toggle"><span>${it.label}</span><input type="checkbox" data-key="${key}" ${v ? 'checked' : ''}><i class="sw"></i></label>`;
  const opts = it.opts.map(([val, lab]) => `<button type="button" class="opt${String(v) === String(val) ? ' is-on' : ''}" data-key="${key}" data-val="${val}">${lab}</button>`).join('');
  return `<div class="row"><span class="row__label">${it.label}</span><div class="${it.type === 'seg' && it.opts.length <= 3 ? 'seg' : 'list'}">${opts}</div></div>`;
}
function findItem(key) { const [sid, i] = key.split(':'); const s = bc().sections().find((x) => x.id === sid); return s && s.items[+i]; }
paneScreen.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b) return; const it = findItem(b.dataset.key); if (!it) return; it.set(b.dataset.val); lastSections = ''; renderScreen(); });
paneScreen.addEventListener('change', (e) => { const c = e.target.closest('input[data-key]'); if (!c) return; const it = findItem(c.dataset.key); if (it) it.set(c.checked); lastSections = ''; renderScreen(); });

/* ---------- "Mapa": every screen; a click takes the phone there ---------- */
function renderMap() {
  paneMap.innerHTML = MAP.map((g) => `<div class="map"><b class="map__head">${g.title}</b><ol>${g.items.map(([id, lab]) =>
    `<li><button type="button" class="map__it${id === where ? ' is-on' : ''}" data-go="${id}"><i></i>${lab}</button></li>`).join('')}</ol></div>`).join('');
}
paneMap.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b || !bc()) return; bc().go(b.dataset.go); });

/* ---------- follow the app ---------- */
function tick() { const api = bc(); if (!api) return; let w = ''; try { w = api.where(); } catch (e) { return; }
  syncTone();
  if (w !== where) { where = w; renderMap(); lastSections = ''; }
  renderScreen(); }
frame.addEventListener('load', () => { where = ''; lastSections = ''; renderMap(); tick(); });
setInterval(tick, 400); renderMap(); renderScreen();

$('#restart').addEventListener('click', () => { frame.src = 'index.html?app=1&r=' + Date.now(); });
