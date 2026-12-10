/* The prototype panel on a phone (Jarek, 10.12): the same "Mapa" and "Ekran" as the desktop side panel, in a bottom sheet
   at 95% of the screen. It scrolls; at the bottom, always in reach: the design system and "Zamknij".
   It talks to the app through window.__bc, like the desktop panel does through the frame. */
import { MAP, HINTS, STATES, screenName, flowItems, KINDS, variantById, variantValue, variantTitle, variantsAt, applyVariant, chooserHTML } from './paneldata.js';
import { dragSheet } from './ui.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5v9l7-4.5z"/></svg>';
const bc = () => window.__bc;
const flowOf = (g) => { if (!g.flow) return ''; const v = localStorage.getItem(g.flow.key) || ''; return g.flow.opts.some((o) => o[0] === v) ? v : g.flow.def; };
const itemsOf = (g) => flowItems(g, flowOf(g));
const nameOf = (id) => { const [g, n] = screenName(id); if (n) return [g, n]; for (const gr of MAP) for (const f of itemsOf(gr)) if (f[0] === id) return [gr.title, f[1]]; return ['', '']; };

export function createMobilePanel({ onOpen, onClose } = {}) {
  const root = document.createElement('div'); root.className = 'mp'; root.hidden = true;
  root.innerHTML = `<div class="mp__scrim" data-mp-close></div>
    <section class="mp__card" role="dialog" aria-modal="true" aria-label="Panel prototypu">
      <header class="mp__head"><span class="mp__grab" aria-hidden="true"></span>
        <div class="mp__title"><b>Bezcenne Chwile</b><small>Prototyp aplikacji</small></div><button type="button" class="mp__reload" data-mp-reload aria-label="Odśwież ten ekran"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v3.8h-3.8"/></svg><span>Odśwież</span></button>
        <div class="mp__tabs" role="tablist"><span class="mp__thumb"></span>
          <button type="button" role="tab" data-mp-tab="map">Mapa</button><button type="button" role="tab" data-mp-tab="screen">Ekran<span class="mp__n"></span></button></div></header>
      <div class="mp__body"><div class="mp__pane" data-mp-pane="map"></div><div class="mp__pane" data-mp-pane="screen" hidden></div></div>
      <footer class="mp__foot"><a class="mp__ds" href="ds.html"><span>Design system</span><small>Komponenty, kolory, typografia</small></a>
        <button type="button" class="mp__close" data-mp-close>Zamknij</button></footer>
    </section>`;
  document.body.appendChild(root);
  const card = root.querySelector('.mp__card'), body = root.querySelector('.mp__body'), tabs = root.querySelector('.mp__tabs');
  const paneMap = root.querySelector('[data-mp-pane="map"]'), paneScr = root.querySelector('[data-mp-pane="screen"]');
  let where = '', tab = sessionStorage.getItem('bc-mp-tab') || 'map';

  function setTab(t) { tab = t; sessionStorage.setItem('bc-mp-tab', t); tabs.dataset.on = t;
    tabs.querySelectorAll('[data-mp-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mpTab === t)));
    paneMap.hidden = t !== 'map'; paneScr.hidden = t !== 'screen'; body.scrollTop = 0; }

  const env = () => ({ api: bc(), store: localStorage, win: window });
  const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  function renderMap() {
    paneMap.innerHTML = MAP.map((g, gi) => `<div class="mp-map"><b class="mp-map__head">${g.title}</b>${g.flow ? `<button type="button" class="mp-vrow mp-vrow--map" data-var="${g.flow.vid}"><span><small>Wariant ścieżki</small><b>${variantTitle(variantById(g.flow.vid), flowOf(g))}</b></span>${CHEV}</button>` : ''}
      <ol>${itemsOf(g).map(([id, lab]) => `<li><button type="button" class="mp-it${id === where ? ' is-on' : ''}" data-go="${id}"><i></i>${lab}</button></li>`).join('')}</ol></div>`).join('');
  }
  function renderScreen() {
    const e = env(), vs = variantsAt(where, e).filter((v) => v.kind !== 'path'), st = STATES[where] || [], hint = HINTS[where], [group, name] = nameOf(where), n = vs.length + st.length;
    const badge = root.querySelector('.mp__n'); badge.textContent = n || ''; badge.classList.toggle('is-on', !!n);
    paneScr.innerHTML = `<div class="mp-scr"><small>${group}</small><b>${name || 'Ten ekran'}</b></div>`
      + KINDS.map(([k, label]) => { const g = vs.filter((v) => v.kind === k); return g.length ? `<div class="mp-grp"><span class="mp-row__label">${label}</span><div class="mp-vrows">${g.map((v) => `<button type="button" class="mp-vrow" data-var="${v.id}"><span><b>${v.title}</b><small>${variantTitle(v, variantValue(v, e))}</small></span>${CHEV}</button>`).join('')}</div></div>` : ''; }).join('')
      + (st.length ? `<div class="mp-grp"><span class="mp-row__label">Stany do przetestowania</span><div class="mp-st">${st.map(([k, l]) => `<button type="button" class="mp-st__b" data-state="${k}"><i>${PLAY}</i>${l}</button>`).join('')}</div>${hint ? `<p class="mp-hint">${hint}</p>` : ''}</div>` : (hint ? `<p class="mp-hint">${hint}</p>` : ''))
      + (!n && !hint ? `<div class="mp-empty"><b>Ten ekran nie ma wariantów</b><span>Wybierz inny ekran na mapie.</span></div>` : '');
  }
  // the chooser inside the sheet: it slides over the list; a pick shows the result on the phone
  const vch = document.createElement('div'); vch.className = 'mp-vch'; vch.hidden = true; card.appendChild(vch);
  function openChooser(v) { const cur = variantValue(v, env());
    vch.innerHTML = `<header class="mp-vch__top"><button type="button" class="mp-vch__back" data-vch-back>${CHEV}Wróć</button></header><div class="mp-vch__body">${chooserHTML(v, cur, 'mp-vch')}</div>`;
    vch.dataset.var = v.id; vch.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => vch.classList.add('is-open'))); }
  function closeChooser() { vch.classList.remove('is-open'); setTimeout(() => { vch.hidden = true; }, 320); }
  vch.addEventListener('click', (e) => { if (e.target.closest('[data-vch-back]')) return closeChooser();
    const o = e.target.closest('[data-val]'); if (!o) return; const v = variantById(vch.dataset.var), w = where;
    vch.querySelectorAll('[data-val]').forEach((x) => x.classList.toggle('is-on', x === o));
    setTimeout(() => { closeChooser(); closeThen(() => applyVariant(v, o.dataset.val, env(), w)); }, 180); });
  function open(t) { if (t) tab = t; const api = bc(); if (!api) return; try { where = api.where(); } catch (e) { where = ''; }
    renderMap(); renderScreen(); setTab(tab); root.hidden = false; onOpen && onOpen();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-open')));
    const on = paneMap.querySelector('.mp-it.is-on'); if (on && tab === 'map') setTimeout(() => on.scrollIntoView({ block: 'center' }), 60); }
  function close(then) { root.classList.remove('is-open'); onClose && onClose(); setTimeout(() => { root.hidden = true; card.style.transform = ''; if (then) then(); }, 380); }
  // going somewhere closes the sheet first, so you see the phone move
  const closeThen = (fn) => close(() => setTimeout(fn, 40));

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-mp-reload]')) return location.reload();   // comes back to this screen (app.js keeps it)
    if (e.target.closest('[data-mp-close]')) return close();
    const t = e.target.closest('[data-mp-tab]'); if (t) return setTab(t.dataset.mpTab);
    const go = e.target.closest('[data-go]'); if (go) return closeThen(() => bc().go(go.dataset.go));
    const sb = e.target.closest('[data-state]'); if (sb) { const w = where; return closeThen(() => bc().state(w, sb.dataset.state)); }
    const vr = e.target.closest('[data-var]'); if (vr && !vch.contains(vr)) return openChooser(variantById(vr.dataset.var));
  });
  dragSheet(root, card, () => close(), { handle: '.mp__head' });
  return { open, close, get isOpen() { return !root.hidden; } };
}
