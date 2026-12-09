// The dashboard: the new root after logging in or joining. The goals you collect for sit at the top as cards
// you swipe between (dots show where you are); the rest of the dashboard is still a quiet placeholder.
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
// img: a photo of the reward (fills the pill); without it the pill shows the category's gradient and icon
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
// photos of the rewards (Unsplash, free licence), one per reward, named after its id
REWARDS.forEach((r) => { r.img = `assets/rewards/${r.id}.jpg`; });
const fmt = (n) => n.toLocaleString('pl-PL');
// someone who logs in already collects: one goal under way (the onboarding's 600 / 800)
const SAMPLE = [{ ...REWARDS[0], have: 600 }];

export function initHome({ root, chrome }) {
  root.insertAdjacentHTML('beforeend', `<section class="lg-home" hidden aria-label="Pulpit"><div class="lg-home__scroll">
      <div class="lg-dash__top"><div><small>Bezcenne Chwile</small><h1 class="sheet__title">Cześć!</h1></div><button class="lg-dash__out" type="button" data-home="out">Wyloguj</button></div>
      <section class="goals" aria-label="Twoje cele"><div class="goals__head"><b>Twoje cele</b><span class="goals__count"></span></div>
        <div class="goals__track"></div><div class="goals__dots" aria-hidden="true"></div></section>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk-tiles"><span class="lg-sk"></span><span class="lg-sk"></span></div></div>
    <nav class="lg-tabbar">${['Start', 'Nagrody', 'Partnerzy', 'Konto'].map((t, i) => `<span class="${i === 0 ? 'is-on' : ''}"><i></i>${t}</span>`).join('')}</nav></section>`);
  const home = root.lastElementChild, track = $('.goals__track', home), dots = $('.goals__dots', home), count = $('.goals__count', home);
  const card = (g) => { const have = g.have || 0, pct = Math.min(100, Math.round((have / g.pts) * 100));
    return `<article class="goal-card"><div class="goal-card__top"><span class="goal-card__ic">${CAT_IC[g.cat] || ''}</span><span><small>${g.cat}</small><b>${g.name}</b></span></div>
      <div class="goal-card__bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.pts}" aria-valuenow="${have}"><i style="width:${pct}%"></i></div>
      <p class="goal-card__pts"><b>${fmt(have)}</b> / ${fmt(g.pts)} pkt<span>${have ? `brakuje ${fmt(g.pts - have)}` : 'Płać kartą u Partnerów'}</span></p></article>`; };
  function render(goals) {
    $('.goals', home).classList.toggle('is-many', goals.length > 1); track.innerHTML = goals.map(card).join(''); track.scrollLeft = 0;
    count.textContent = goals.length > 1 ? `${goals.length}` : '';
    dots.innerHTML = goals.length > 1 ? goals.map((_, i) => `<i class="${i ? '' : 'is-on'}"></i>`).join('') : '';
  }
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / (track.firstElementChild ? track.firstElementChild.offsetWidth + 12 : 1)); [...dots.children].forEach((d, k) => d.classList.toggle('is-on', k === i)); }, { passive: true });
  const hide = () => { home.classList.add('is-out'); chrome && chrome(false); setTimeout(() => { home.hidden = true; home.classList.remove('is-out'); }, 320); };
  $('[data-home="out"]', home).addEventListener('click', hide);
  return {
    show(goals) { render(goals && goals.length ? goals : SAMPLE); home.hidden = false; home.classList.remove('is-out'); },
    hide,
  };
}
