/* The prototype panel on a phone (Jarek, 10.12): the same "Mapa" and "Ekran" as the desktop side panel, in a bottom sheet
   at 95% of the screen. It scrolls; at the bottom, always in reach: the design system and "Zamknij".
   It talks to the app through window.__bc, like the desktop panel does through the frame. */
import { MAP, PROPS, HINTS, STATES, screenName } from './paneldata.js';
import { dragSheet } from './ui.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7.5v9l7-4.5z"/></svg>';
const bc = () => window.__bc;
const flowOf = (g) => { if (!g.flow) return ''; const v = localStorage.getItem(g.flow.key) || ''; return g.flow.opts.some((o) => o[0] === v) ? v : g.flow.def; };
const itemsOf = (g) => (g.flow ? [...((g.flow.extra || {})[flowOf(g)] || []), ...g.items] : g.items);
const nameOf = (id) => { const [g, n] = screenName(id); if (n) return [g, n]; for (const gr of MAP) for (const f of itemsOf(gr)) if (f[0] === id) return [gr.title, f[1]]; return ['', '']; };

export function createMobilePanel({ onOpen, onClose } = {}) {
  const root = document.createElement('div'); root.className = 'mp'; root.hidden = true;
  root.innerHTML = `<div class="mp__scrim" data-mp-close></div>
    <section class="mp__card" role="dialog" aria-modal="true" aria-label="Panel prototypu">
      <header class="mp__head"><span class="mp__grab" aria-hidden="true"></span>
        <div class="mp__title"><b>Bezcenne Chwile</b><small>Prototyp aplikacji</small></div>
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

  function renderMap() {
    paneMap.innerHTML = MAP.map((g, gi) => `<div class="mp-map"><b class="mp-map__head">${g.title}</b>${g.flow ? `<div class="mp-seg" role="radiogroup" aria-label="Wariant ścieżki">${g.flow.opts.map(([v, t]) => `<button type="button" class="mp-seg__o${flowOf(g) === v ? ' is-on' : ''}" data-flow-g="${gi}" data-flow-v="${v}">${t}</button>`).join('')}</div>` : ''}
      <ol>${itemsOf(g).map(([id, lab]) => `<li><button type="button" class="mp-it${id === where ? ' is-on' : ''}" data-go="${id}"><i></i>${lab}</button></li>`).join('')}</ol></div>`).join('');
  }
  function screenItems() { const api = bc(); return (PROPS[where] || []).map(([sid, label, demo]) => { const sec = api.sections().find((x) => x.id === sid); const i = sec ? sec.items.findIndex((x) => x.label === label) : -1; return i < 0 ? null : { sid, i, it: sec.items[i], demo }; }).filter(Boolean); }
  function item({ sid, i, it, demo }) {
    const v = it.get(), key = `${sid}:${i}`, dm = demo ? ` data-demo="${demo}"` : '';
    if (it.type === 'toggle') return `<label class="mp-row mp-row--toggle"><span>${it.label}</span><input type="checkbox" data-key="${key}" ${v ? 'checked' : ''}><i class="mp-sw"></i></label>`;
    const seg = it.type === 'seg' && it.opts.length <= 3;
    return `<div class="mp-row"><span class="mp-row__label">${it.label}</span><div class="${seg ? 'mp-seg' : 'mp-list'}">${it.opts.map(([val, lab]) => `<button type="button" class="${seg ? 'mp-seg__o' : 'mp-opt'}${String(v) === String(val) ? ' is-on' : ''}" data-key="${key}" data-val="${val}"${dm}>${lab}</button>`).join('')}</div></div>`;
  }
  function renderScreen() {
    const items = screenItems(), st = STATES[where] || [], hint = HINTS[where], [group, name] = nameOf(where), n = items.length + st.length;
    const badge = root.querySelector('.mp__n'); badge.textContent = n || ''; badge.classList.toggle('is-on', !!n);
    paneScr.innerHTML = `<div class="mp-scr"><small>${group}</small><b>${name || 'Ten ekran'}</b></div>`
      + (items.length || (hint && !st.length) ? `<div class="mp-grp">${items.map(item).join('')}${hint && !st.length ? `<p class="mp-hint">${hint}</p>` : ''}</div>` : '')
      + (st.length ? `<div class="mp-grp"><span class="mp-row__label">Stany do przetestowania</span><div class="mp-st">${st.map(([k, l]) => `<button type="button" class="mp-st__b" data-state="${k}"><i>${PLAY}</i>${l}</button>`).join('')}</div>${hint ? `<p class="mp-hint">${hint}</p>` : ''}</div>` : '')
      + (!n && !hint ? `<div class="mp-empty"><b>Ten ekran nie ma wariantów</b><span>Wybierz inny ekran na mapie.</span></div>` : '');
  }
  const findItem = (key) => { const [sid, i] = key.split(':'); const s = bc().sections().find((x) => x.id === sid); return s && s.items[+i]; };

  function open() { const api = bc(); if (!api) return; try { where = api.where(); } catch (e) { where = ''; }
    renderMap(); renderScreen(); setTab(tab); root.hidden = false; onOpen && onOpen();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-open')));
    const on = paneMap.querySelector('.mp-it.is-on'); if (on && tab === 'map') setTimeout(() => on.scrollIntoView({ block: 'center' }), 60); }
  function close(then) { root.classList.remove('is-open'); onClose && onClose(); setTimeout(() => { root.hidden = true; card.style.transform = ''; if (then) then(); }, 380); }
  // going somewhere closes the sheet first, so you see the phone move
  const closeThen = (fn) => close(() => setTimeout(fn, 40));

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-mp-close]')) return close();
    const t = e.target.closest('[data-mp-tab]'); if (t) return setTab(t.dataset.mpTab);
    const fv = e.target.closest('[data-flow-v]'); if (fv) { const g = MAP[+fv.dataset.flowG]; localStorage.setItem(g.flow.key, fv.dataset.flowV); renderMap(); return closeThen(() => bc().go(itemsOf(g)[0][0])); }
    const go = e.target.closest('[data-go]'); if (go) return closeThen(() => bc().go(go.dataset.go));
    const sb = e.target.closest('[data-state]'); if (sb) { const w = where; return closeThen(() => bc().state(w, sb.dataset.state)); }
    const o = e.target.closest('[data-key][data-val]'); if (o) { const it = findItem(o.dataset.key); if (!it) return; it.set(o.dataset.val);
      if (o.dataset.demo === 'demo') return closeThen(() => bc().demo());
      if (o.dataset.demo === 'flow' && /^join-[3567]$/.test(where)) return closeThen(() => bc().go(o.dataset.val === 'theirs' ? (where === 'join-3' ? 'join-7' : where) : 'join-3'));
      renderScreen(); }
  });
  root.addEventListener('change', (e) => { const c = e.target.closest('input[data-key]'); if (!c) return; const it = findItem(c.dataset.key); if (it) it.set(c.checked); renderScreen(); });
  dragSheet(root, card, () => close(), { handle: '.mp__head' });
  return { open, close, get isOpen() { return !root.hidden; } };
}
