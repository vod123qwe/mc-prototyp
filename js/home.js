// The dashboard, variant D (Jarek, 10.12: A + B, extended). From the top: a dark band with the Mastercard signet and the points,
// at its foot the goals as equal cards (photo, a ring with the percent, the next step); below, a white drawer: how to collect faster,
// rewards you may like (with category filters, a plus adds one to the goals), a promotion, partners, card benefits.
// Points are one balance: a goal's percent is how much of the reward the balance already covers.
// Rewards and their categories live here too, so joining (step 3) and the dashboard draw them the same way.
import { $, $$ } from './ui.js';

const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const CAT_IC = {
  Kino: I('<path d="M4 7.5a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="1.6 2"/>'),
  Podróże: I('<path d="M10.5 13.5L4 11l1.5-1.5 7.5 1 4.2-4.2a1.8 1.8 0 0 1 2.5 2.5L15.5 13l1 7.5L15 22l-2.5-6.5L9 19v2.5L7.5 23 6 19.5 2.5 18 4 16.5h2.5z"/>'),
  Vouchery: I('<rect x="4" y="9" width="16" height="11" rx="1.8"/><path d="M3 9h18v-2.2A1.8 1.8 0 0 0 19.2 5H4.8A1.8 1.8 0 0 0 3 6.8zM12 5v15M12 5c-1-2.5-4.5-2.8-4.5-.6C7.5 5.6 10 5 12 5zm0 0c1-2.5 4.5-2.8 4.5-.6 0 1.2-2.5.6-4.5.6z"/>'),
  Gaming: I('<path d="M7 9h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.3 1.9L14.8 15H9.2l-.9 1.4A3 3 0 0 1 3 14.5V13a4 4 0 0 1 4-4z"/><path d="M8 11.5v3M6.5 13h3M15.5 12.4h.01M17.5 14h.01"/>'),
  Audiobooki: I('<path d="M4.5 15v-2.5a7.5 7.5 0 0 1 15 0V15"/><rect x="3.5" y="14" width="4" height="6" rx="1.6"/><rect x="16.5" y="14" width="4" height="6" rx="1.6"/>'),
};
export const CATS = Object.keys(CAT_IC);
// example rewards for the prototype's catalogue (names and points are placeholders, not the programme's offer)
export const REWARDS = [
  { id: 'kino2d', name: 'Bilet do kina 2D', cat: 'Kino', pts: 800, desc: 'Seans w kinie partnerskim' },
  { id: 'kino3d', name: 'Bilet do kina 3D', cat: 'Kino', pts: 1100, desc: 'Seans 3D z okularami' },
  { id: 'popcorn', name: 'Popcorn i napój', cat: 'Kino', pts: 400, desc: 'Zestaw na seans' },
  { id: 'nocleg', name: 'Voucher na nocleg', cat: 'Podróże', pts: 4000, desc: 'Noc dla dwojga' },
  { id: 'pociag', name: 'Bilet kolejowy', cat: 'Podróże', pts: 1600, desc: 'Przejazd po Polsce' },
  { id: 'ksiegarnia', name: 'Voucher do księgarni', cat: 'Vouchery', pts: 1500, desc: 'Na dowolne książki' },
  { id: 'kawa', name: 'Kawa na Rynku', cat: 'Vouchery', pts: 300, desc: 'Jedna kawa do wyboru' },
  { id: 'gry', name: 'Doładowanie do gier', cat: 'Gaming', pts: 1200, desc: 'Do portfela gracza' },
  { id: 'audiobook', name: 'Audiobook', cat: 'Audiobooki', pts: 2600, desc: 'Miesiąc słuchania' },
];
REWARDS.forEach((r) => { r.img = `assets/rewards/${r.id}.jpg`; });
const fmt = (n) => n.toLocaleString('pl-PL');
// where to pay to get closer, by the reward's category (example partners)
const NEXT = { Kino: 'Kino Partnera, 600 m stąd', Podróże: 'Hotele i koleje Partnera', Vouchery: 'Kawiarnia na Rynku, 300 m stąd', Gaming: 'Sklep z grami Partnera', Audiobooki: 'Księgarnia Partnera' };
// someone who logs in already collects; someone who just joined starts at 0
const RETURNING = { balance: 1240, expiring: 120, goals: ['kino2d', 'nocleg'] };
const SIG = '<svg class="hd-sig" viewBox="0 0 160 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
const CHEV = I('<path d="M9 5l7 7-7 7"/>'), PLUS = I('<path d="M12 5v14M5 12h14"/>'), TICK = I('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
const TAB_IC = [I('<path d="M4 11l8-6.5 8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>'),
  I('<rect x="4" y="9" width="16" height="11" rx="1.8"/><path d="M3 9h18v-2.2A1.8 1.8 0 0 0 19.2 5H4.8A1.8 1.8 0 0 0 3 6.8zM12 5v15"/>'),
  I('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  I('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>')];
const PARTNERS = [['Kawiarnia na Rynku', '2 pkt za każde 5 zł', 'K'], ['Kino Partnera', '3 pkt za każde 5 zł', 'K'], ['Stacja Partnera', '1 pkt za każde 5 zł', 'S'], ['Księgarnia Partnera', '2 pkt za każde 5 zł', 'K']];

export function initHome({ root, chrome, toast }) {
  root.insertAdjacentHTML('beforeend', `<section class="lg-home hd" hidden aria-label="Pulpit"><div class="lg-home__scroll hd-scroll">
      <div class="hd-hero"><header class="hd-top"><span class="hd-brand">${SIG}<span>Bezcenne Chwile</span></span><div class="hd-top__r"><button class="hd-icon" type="button" aria-label="Powiadomienia">${I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>')}</button>
          <button class="hd-out" type="button" data-home="out">Wyloguj</button></div></header>
        <p class="hd-hi">Cześć, Anna</p>
        <div class="hd-bal"><span class="hd-bal__lbl">Twoje punkty</span><b class="hd-bal__pts"><span data-bal>0</span><small>pkt</small></b>
          <span class="hd-bal__row"><span class="hd-bal__exp" data-exp></span><button class="hd-bal__hist" type="button" data-home="hist">Historia${CHEV}</button></span></div>
        <section class="hd-goalsec" aria-label="Twoje cele"><div class="hd-head hd-head--dark"><b>Twoje cele<span class="hd-count" data-count></span></b><button type="button" class="hd-link" data-home="add">Dodaj cel</button></div>
          <div class="hd-goals" data-goals></div><div class="hd-dots" data-dots aria-hidden="true"></div></section></div>
      <div class="hd-drawer">
      <section class="hd-sec" aria-label="Zbieraj szybciej"><div class="hd-head"><b>Zbieraj szybciej</b><button type="button" class="hd-link">Wszystkie</button></div><div class="hd-rows" data-fast></div></section>
      <section class="hd-sec" aria-label="Może Ci się spodobać"><div class="hd-head"><b>Może Ci się spodobać</b></div>
        <div class="hd-chips" role="tablist">${['Wszystkie', ...CATS].map((c, i) => `<button type="button" role="tab" class="hd-chip${i ? '' : ' is-on'}" data-cat="${i ? c : ''}">${c}</button>`).join('')}</div>
        <div class="hd-rew" data-rew></div></section>
      <article class="hd-promo"><small>Tylko w piątek i weekend</small><b>Zgarnij voucher na kolejne zakupy</b><span>Zapłać kartą u Partnera i odbierz kod rabatowy.</span><button type="button" class="hd-promo__go">Sprawdź</button><img src="assets/rewards/ksiegarnia.jpg" alt=""></article>
      <section class="hd-sec" aria-label="Partnerzy"><div class="hd-head"><b>Partnerzy</b><button type="button" class="hd-link">Wszyscy</button></div>
        <div class="hd-partners">${PARTNERS.map(([n, s, l]) => `<div class="hd-partner"><span class="hd-partner__logo">${l}</span><b>${n}</b><small>${s}</small></div>`).join('')}</div></section>
      <section class="hd-sec" aria-label="Benefity Twojej karty"><div class="hd-head"><b>Benefity Twojej karty</b></div>
        <div class="hd-benefits"><div class="hd-benefit"><img src="assets/rewards/pociag.jpg" alt=""><b>Podróże za punkty</b><small>Loty, hotele i koleje</small></div>
          <div class="hd-benefit hd-benefit--dark"><span class="hd-benefit__art" aria-hidden="true">${SIG}</span><b>Strefa Premium</b><small>Fast Track na lotnisku</small></div></div></section>
      </div>
    </div>
    <nav class="lg-tabbar hd-tabbar">${['Start', 'Nagrody', 'Partnerzy', 'Konto'].map((t, i) => `<span class="${i === 0 ? 'is-on' : ''}">${TAB_IC[i]}${t}</span>`).join('')}</nav></section>`);
  const home = root.lastElementChild, $h = (s) => $(s, home);
  const goalsEl = $h('[data-goals]'), dotsEl = $h('[data-dots]'), rewEl = $h('[data-rew]'), fastEl = $h('[data-fast]');
  let S = { balance: 0, expiring: 0, goals: [], cat: '' };

  const ring = (pct) => { const r = 27, c = 2 * Math.PI * r; return `<span class="hd-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="hd-ring__bg"/><circle cx="32" cy="32" r="${r}" class="hd-ring__fg" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - pct / 100)).toFixed(1)}"/></svg><b>${pct}%</b></span>`; };
  function goalCard(g) {
    const have = Math.min(S.balance, g.pts), pct = Math.floor((have / g.pts) * 100), miss = g.pts - have, done = miss <= 0;
    const step = done ? 'Możesz odebrać nagrodę' : S.balance ? `Brakuje ${fmt(miss)} pkt · ${NEXT[g.cat]}` : `Pierwsze punkty: ${NEXT[g.cat]}`;
    return `<article class="hd-goal${done ? ' is-done' : ''}"><img class="hd-goal__img" src="${g.img}" alt=""><div class="hd-goal__row">${ring(pct)}<span class="hd-goal__t"><small>${g.cat}</small><b>${g.name}</b><span>${fmt(have)} / ${fmt(g.pts)} pkt</span></span></div>
      <button type="button" class="hd-goal__next">${done ? TICK : ''}<span>${step}</span>${CHEV}</button></article>`;
  }
  function renderGoals() {
    const goals = S.goals.map((id) => REWARDS.find((r) => r.id === id)).filter(Boolean);
    goalsEl.innerHTML = goals.map(goalCard).join(''); goalsEl.scrollLeft = 0; goalsEl.classList.toggle('is-one', goals.length < 2);
    $h('[data-count]').textContent = goals.length > 1 ? ` · ${goals.length}` : '';
    dotsEl.innerHTML = goals.length > 1 ? goals.map((_, i) => `<i class="${i ? '' : 'is-on'}"></i>`).join('') : '';
  }
  function renderFast() { const g = REWARDS.find((r) => r.id === S.goals[0]);
    fastEl.innerHTML = [['Kawiarnia na Rynku', '2 pkt za każde 5 zł · 300 m stąd', CAT_IC.Vouchery], ['×2 punkty w Kinie Partnera', g ? `Do niedzieli · przybliża: ${g.name}` : 'Do niedzieli', CAT_IC.Kino]]
      .map(([t, s, ic]) => `<button type="button" class="hd-row"><span class="hd-row__ic">${ic}</span><span class="hd-row__t"><b>${t}</b><small>${s}</small></span>${CHEV}</button>`).join(''); }
  function renderRewards() {
    const list = REWARDS.filter((r) => !S.goals.includes(r.id) && (!S.cat || r.cat === S.cat));
    rewEl.innerHTML = list.map((r) => `<div class="hd-tile"><span class="hd-tile__img"><img src="${r.img}" alt=""><button type="button" class="hd-tile__add" data-add="${r.id}" aria-label="Dodaj do celów: ${r.name}">${PLUS}</button></span><b>${fmt(r.pts)} pkt</b><span>${r.name}</span></div>`).join('')
      || '<p class="hd-empty">Wszystkie nagrody z tej kategorii są już Twoimi celami.</p>';
    rewEl.scrollLeft = 0;
  }
  function render() {
    $h('[data-bal]').textContent = fmt(S.balance); $h('[data-exp]').textContent = S.expiring ? `${fmt(S.expiring)} pkt wygasa 31.12` : S.balance ? 'Żadne punkty nie wygasają w tym roku' : 'Płać kartą u Partnerów, punkty dopiszą się same';
    renderGoals(); renderFast(); renderRewards();
  }
  goalsEl.addEventListener('scroll', () => { const w = goalsEl.firstElementChild ? goalsEl.firstElementChild.offsetWidth + 12 : 1, i = Math.round(goalsEl.scrollLeft / w); [...dotsEl.children].forEach((d, k) => d.classList.toggle('is-on', k === i)); }, { passive: true });
  home.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cat]'); if (c) { S.cat = c.dataset.cat; $$('.hd-chip', home).forEach((x) => x.classList.toggle('is-on', x === c)); renderRewards(); return; }
    const a = e.target.closest('[data-add]'); if (a) { const r = REWARDS.find((x) => x.id === a.dataset.add); S.goals = [...S.goals, r.id]; const tile = a.closest('.hd-tile'); tile.classList.add('is-going');
      setTimeout(() => { renderGoals(); renderFast(); renderRewards(); goalsEl.scrollTo({ left: goalsEl.scrollWidth, behavior: 'smooth' }); if (toast) toast(`${r.name} jest teraz Twoim celem.`, 'ok'); }, 260); return; }
    if (e.target.closest('[data-home="add"]')) { home.querySelector('.hd-chips').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  });
  const hide = () => { home.classList.add('is-out'); chrome && chrome(false); setTimeout(() => { home.hidden = true; home.classList.remove('is-out'); }, 320); };
  $h('[data-home="out"]').addEventListener('click', hide);
  const api = {
    // goals given = someone who just joined (0 points); none = someone who logs in and already collects
    show(goals) { if (goals && goals.length) S = { balance: 0, expiring: 0, goals: goals.map((g) => g.id), cat: '' }; else S = { ...RETURNING, goals: [...RETURNING.goals], cat: '' };
      $$('.hd-chip', home).forEach((x, i) => x.classList.toggle('is-on', i === 0)); render(); $h('.hd-scroll').scrollTop = 0; home.hidden = false; home.classList.remove('is-out'); },
    hide,
    // states for the desktop panel
    state(k) { if (k === 'fresh') S = { balance: 0, expiring: 0, goals: ['kino2d'], cat: '' }; else if (k === 'reached') S = { balance: 1240, expiring: 0, goals: ['kino2d', 'popcorn', 'nocleg'], cat: '' }; else S = { ...RETURNING, goals: [...RETURNING.goals], cat: '' };
      render(); $h('.hd-scroll').scrollTop = 0; home.hidden = false; },
  };
  return api;
}
