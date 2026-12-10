// The dashboard, variant D (Jarek, 10.12: A + B, extended). From the top: a dark band with the Mastercard signet and the points,
// at its foot the goals as equal cards (photo, a ring with the percent, the next step); below, a white drawer: how to collect faster,
// rewards you may like (with category filters, a plus adds one to the goals), a promotion, partners, card benefits.
// Points are one balance: a goal's percent is how much of the reward the balance already covers.
// Rewards and their categories live here too, so joining (step 3) and the dashboard draw them the same way.
import { $, $$, dragScroll } from './ui.js';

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
const RETURNING = { balance: 1240, expiring: 120, goals: ['kino2d', 'pociag', 'nocleg'] };   // three goals: 100%, 77%, 31% - a fuller carousel (Jarek, 10.12)
const SIG = '<svg class="hd-sig" viewBox="0 0 160 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
const CHEV = I('<path d="M9 5l7 7-7 7"/>'), TICK = I('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
// the same tile as step 3 of joining (Jarek, 10.12): a pill photo, a plus that turns into a tick, the points as a badge
const T_PLUS = '<svg class="p" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>', T_TICK = '<svg class="t" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>';
const ROT = [-16, 12, -8, 18, -12, 9];
const TAB_IC = [I('<path d="M4 11l8-6.5 8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>'),
  I('<rect x="4" y="9" width="16" height="11" rx="1.8"/><path d="M3 9h18v-2.2A1.8 1.8 0 0 0 19.2 5H4.8A1.8 1.8 0 0 0 3 6.8zM12 5v15"/>'),
  I('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  I('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>')];
// partners and the promotion as they are in today's app (As-is, Pulpit 6:241)
const PARTNERS = [['Circle K', 'Stacje paliw', 'circle-k'], ['Douglas', 'Perfumerie', 'douglas']];   // real logos (Wikimedia Commons, assets/partners/SOURCES.txt)
// how the programme works, in the words of onboarding (Jarek, 10.12: a short section on the dashboard)
const HOW = [['Płać kartą u Partnerów', 'Kartą Mastercard zarejestrowaną w programie.'], ['Zbieraj punkty', 'Dopisują się same, widzisz je tutaj.'], ['Wymieniaj na nagrody', 'Wybierz cel i patrz, jak się do niego zbliżasz.']];
const HOW_IC = [I('<rect x="3" y="6" width="18" height="12" rx="2.2"/><path d="M3 10h18M7 14.5h4"/>'), I('<circle cx="12" cy="12" r="8"/><path d="M12 15.5v-7M9 11.2l3-3 3 3"/>'), I('<rect x="4" y="9" width="16" height="11" rx="1.8"/><path d="M3 9h18v-2.2A1.8 1.8 0 0 0 19.2 5H4.8A1.8 1.8 0 0 0 3 6.8zM12 5v15M12 5c-1-2.5-4.5-2.8-4.5-.6C7.5 5.6 10 5 12 5zm0 0c1-2.5 4.5-2.8 4.5-.6 0 1.2-2.5.6-4.5.6z"/>')];
const ARROW = I('<path d="M5 12h14M13 6l6 6-6 6"/>');
// the card carousel (g) is the default; values of removed variants (b, d, e) fall back to it
const TOP = () => { const v = localStorage.getItem('bc-home-top'); if (v === 'f') return 'i'; return ['g', 'h', 'i', 'a', 'c'].includes(v) ? v : 'i'; };   // the wheel is the default (Jarek, 10.12)   // f (the circle from the corner) was replaced by the wheel
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)', ENTER = 'cubic-bezier(0.22, 1, 0.36, 1)', EXIT = 'cubic-bezier(0.4, 0, 0.2, 1)', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The lab's motion (Jarek, 10.12; lab-board's LabUI): children keyed with data-k glide from where they were to where they land,
   new ones rise 10 px into place one after another (no growing), leaving ones only fade, and the box's height follows instead of jumping. */
function flip(box, mutate, dur = 400) {
  if (reduce || box.offsetParent === null) { mutate(); return; }
  const b0 = box.getBoundingClientRect(), h0 = box.offsetHeight, before = new Map();
  [...box.children].forEach((el) => { if (el.dataset.k) before.set(el.dataset.k, { el, r: el.getBoundingClientRect() }); });
  mutate();
  const seen = new Set(), b1 = box.getBoundingClientRect(); let n = 0;
  [...box.children].forEach((el) => { const k = el.dataset.k; if (!k) return; seen.add(k); const was = before.get(k), r = el.getBoundingClientRect();
    if (was) { const dx = was.r.left - r.left, dy = was.r.top - r.top; if (Math.abs(dx) + Math.abs(dy) > 0.5) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: dur, easing: EASE }); }
    else el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: dur, easing: ENTER, delay: 90 + 40 * Math.min(n++, 6), fill: 'backwards' }); });
  before.forEach(({ el, r }, k) => { if (seen.has(k)) return;
    Object.assign(el.style, { position: 'absolute', left: `${r.left - b1.left + box.scrollLeft}px`, top: `${r.top - b1.top + box.scrollTop}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', pointerEvents: 'none', zIndex: '0' });
    el.removeAttribute('data-k'); box.appendChild(el);
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: EXIT, fill: 'forwards' }).onfinish = () => el.remove(); });
  const h1 = box.offsetHeight; if (Math.abs(h1 - h0) > 1) box.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: dur, easing: EASE });
  void b0;
}
// numbers count up when the screen opens (Jarek, 10.12)
function countUp(el, to, dur = 1100, suffix = '') { if (reduce || !to) { el.textContent = fmt(to) + suffix; return; }
  const t0 = performance.now(); const tick = (now) => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(to * e)) + suffix; if (p < 1) requestAnimationFrame(tick); };
  el.textContent = '0' + suffix; requestAnimationFrame(tick); }

/* the brand's dots from onboarding, quietly alive in the band's top right corner, cut off along a slant from the top left (Jarek, 10.12) */
function bandDots(host, live) {
  const cv = document.createElement('canvas'); cv.className = 'hd-dotsbg'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, t = 0, last = 0;
  const A = -0.5, ux = Math.cos(A), uy = Math.sin(A), px = -uy, py = ux;
  function size() { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw(); }
  function draw() { if (!W || !H || !cv.width) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
    const al = host.closest('.hd--c') ? 0.5 : host.closest('.hd--g') ? 0.42 : 0.7, g = ctx.createLinearGradient(W * 0.3, 0, W, H * 0.6); g.addColorStop(0, `rgba(235,0,27,${al})`); g.addColorStop(0.5, `rgba(255,95,0,${al})`); g.addColorStop(1, `rgba(247,158,27,${al})`);
    ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.setLineDash([0.01, 5]);
    const R = Math.hypot(W, H) / 2 + 40, ox = W / 2, oy = H / 2;
    for (let v = -R; v <= R; v += 8) { ctx.beginPath();
      for (let u = -R; u <= R; u += 18) { const bend = 26 * Math.sin(u * 0.009 + v * 0.012 + t) * (0.55 + 0.45 * Math.sin(v * 0.006 + 0.8)) + 10 * Math.sin(u * 0.0035 - v * 0.004 - t * 0.6);
        const x = ox + u * ux + (v + bend) * px, y = oy + u * uy + (v + bend) * py; if (u === -R) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke(); }
    ctx.setLineDash([]);
    // the slant: from the top left corner down to the right; dots only above it, fading towards it
    // across the whole top edge, into both corners, gone a little below the balance (Jarek, 10.12: like the onboarding)
    const m = ctx.createLinearGradient(0, 0, 0, H);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.28, 'rgba(0,0,0,0.55)'); m.addColorStop(0.62, 'rgba(0,0,0,0.12)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = m; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  function loop(now) { requestAnimationFrame(loop); if (!live() || document.hidden) return; if (now - last < 50) return; t += Math.min(0.1, (now - last) / 1000) * 0.36; last = now; draw(); }   /* twice onboarding's pace: livelier (Jarek, 10.12) */
  addEventListener('resize', size); if (!reduce) requestAnimationFrame(loop);
  return { size };
}

export function initHome({ root, chrome, toast }) {
  root.insertAdjacentHTML('beforeend', `<section class="lg-home hd" hidden aria-label="Pulpit"><div class="lg-home__scroll hd-scroll">
      <div class="hd-hero"><header class="hd-top"><span class="hd-brand"><button type="button" class="hd-sigbtn" data-home="panel" aria-label="Bezcenne Chwile">${SIG}</button><span class="hd-hi">Cześć, Anna</span></span><button class="hd-icon" type="button" aria-label="Powiadomienia">${I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>')}</button></header>
        <div class="hd-bal"><span class="hd-bal__lbl">Twoje punkty</span><b class="hd-bal__pts"><span data-bal>0</span><small>pkt</small></b>
          <span class="hd-bal__row"><button type="button" class="hd-bal__exp" data-home="hist"><span data-exp></span><i class="hd-bal__go">${CHEV}</i></button><button class="hd-bal__hist" type="button" data-home="hist">Historia${CHEV}</button></span></div>
        <section class="hd-goalsec" aria-label="Twoje cele"><div class="hd-head hd-head--dark"><b>Twoje cele<span class="hd-count" data-count></span></b><button type="button" class="hd-link" data-home="add">Dodaj cel</button></div>
          <div class="hd-goals" data-goals></div><div class="hd-dots" data-dots aria-hidden="true"></div></section></div>
      <div class="hd-drawer">
      <section class="hd-sec" aria-label="Zbieraj szybciej"><div class="hd-head"><b>Zbieraj szybciej</b><button type="button" class="hd-link">Wszystkie</button></div><div class="hd-rows" data-fast></div></section>
      <section class="hd-sec hd-sec--rew" aria-label="Może Ci się spodobać"><div class="hd-head"><b>Może Ci się spodobać</b><button type="button" class="hd-link">Wszystkie nagrody</button></div>
        <div class="cat-chips hd-chips" role="tablist">${['Wszystkie', ...CATS].map((c, i) => `<button type="button" role="tab" class="cat-chip${i ? '' : ' is-on'}" data-cat="${i ? c : ''}">${CAT_IC[c] ? `<span class="cat-chip__ic">${CAT_IC[c]}</span>` : ''}${c}<i class="cat-chip__n"></i></button>`).join('')}</div>
        <div class="hd-rew" data-rew></div></section>
      <article class="hd-promo"><span class="hd-promo__tag">Tylko w promocji piątek lub weekend</span><b>Zgarnij voucher na kolejne zakupy</b><button type="button" class="hd-promo__go">Sprawdź</button>
        <span class="hd-promo__art" aria-hidden="true"><i class="hd-promo__disc"></i><img src="assets/rewards/promo.jpg" alt=""></span></article>
      <section class="hd-sec hd-sec--partners" aria-label="Partnerzy"><div class="hd-head"><b>Partnerzy</b></div>
        <div class="hd-partners" data-partners></div>
        <button type="button" class="btn btn--secondary btn--sm hd-all">Zobacz wszystkich Partnerów</button></section>
      <section class="hd-sec" aria-label="Jak działa program"><div class="hd-head"><b>Jak działa program</b></div>
        <ol class="hd-how" data-how></ol>
        <button type="button" class="btn btn--secondary btn--sm hd-all">Zobacz zasady programu</button></section>
      <section class="hd-sec" aria-label="Benefity Twojej karty"><div class="hd-head"><b>Benefity Twojej karty</b></div>
        <div class="hd-benefits"><div class="hd-benefit"><img src="assets/rewards/benefit-podroze.jpg" alt=""><b>Podróże za punkty</b><small>Loty, hotele i koleje</small></div>
          <div class="hd-benefit hd-benefit--dark"><span class="hd-benefit__art" aria-hidden="true">${SIG}</span><b>Strefa Premium</b><small>Fast Track na lotnisku</small></div></div></section>
      </div>
    </div>
    <nav class="lg-tabbar hd-tabbar">${['Start', 'Nagrody', 'Partnerzy', 'Konto'].map((t, i) => (i === 3
      // Konto takes the prototype back to its start (Jarek, 10.12; it replaces the removed "Wyloguj")
      ? `<button type="button" class="hd-tab" data-home="start" aria-label="Konto: wróć na start prototypu">${TAB_IC[i]}${t}</button>`
      : `<span class="${i === 0 ? 'is-on' : ''}">${TAB_IC[i]}${t}</span>`)).join('')}</nav></section>`);
  const home = root.lastElementChild, $h = (s) => $(s, home), scroll = $h('.hd-scroll');
  const goalsEl = $h('[data-goals]'), dotsEl = $h('[data-dots]'), rewEl = $h('[data-rew]'), fastEl = $h('[data-fast]'), chipsEl = $h('.hd-chips');
  let S = { balance: 0, expiring: 0, goals: [], cat: '' };
  // a mouse can drag every carousel, like a finger (Jarek, 10.12)
  [goalsEl, chipsEl, $h('.hd-partners'), $h('.hd-benefits')].forEach(dragScroll);
  const dots = bandDots($h('.hd-hero'), () => !home.hidden && scroll.scrollTop < 420);

  const RR = 27, RC = 2 * Math.PI * RR;
  const ring = (pct) => `<span class="hd-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${RR}" class="hd-ring__bg"/><circle cx="32" cy="32" r="${RR}" class="hd-ring__fg" stroke-dasharray="${RC.toFixed(1)}" stroke-dashoffset="${RC.toFixed(1)}" data-to="${(RC * (1 - pct / 100)).toFixed(1)}"/></svg><b data-pct="${pct}">0%</b></span>`;
  function goalCard(g) {
    const have = Math.min(S.balance, g.pts), pct = Math.floor((have / g.pts) * 100), miss = g.pts - have, done = miss <= 0;
    const step = done ? 'Możesz odebrać nagrodę' : S.balance ? `Brakuje ${fmt(miss)} pkt · ${NEXT[g.cat]}` : `Pierwsze punkty: ${NEXT[g.cat]}`;
    // B (Jarek, 10.12, closer to today's app): on the band itself, the name and a progress bar on the left, the photo in a circle on the right with the percent in a white disc
    if (TOP() === 'g' || TOP() === 'h' || TOP() === 'i') return `<article class="hd-gc" data-k="${g.id}"><img src="${g.img}" alt="" draggable="false">`
      + `<b class="hd-gc__pct${done ? ' is-done' : ''}" data-p="${pct}" aria-label="${done ? 'Cel osiągnięty' : `${pct}% celu`}"><i class="hd-gc__fill"></i>`
      + `<svg class="hd-gc__ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="9.5" class="f" stroke-dasharray="59.7" stroke-dashoffset="59.7"/></svg>`
      + `<span class="hd-gc__tick">${TICK}</span><span class="hd-gc__num" data-pct="${pct}">0%</span><span class="hd-gc__done">Gotowe</span></b><span class="hd-gc__sub">${fmt(have)} / ${fmt(g.pts)} pkt</span></article>`;
    if (TOP() === 'b' || TOP() === 'd') return `<article class="hd-gb${done ? ' is-done' : ''}" data-k="${g.id}"><span class="hd-gb__t"><small>${g.cat}</small><b>${g.name}</b>
        <span class="hd-bar"><i data-w="${pct}"></i></span><span class="hd-gb__pts">${fmt(have)} / ${fmt(g.pts)} pkt</span></span>
      <span class="hd-gb__pic"><img src="${g.img}" alt=""><b class="hd-gb__pct" data-pct="${pct}">0%</b></span>
      <button type="button" class="hd-gb__next">${done ? TICK : ''}<span>${step}</span>${CHEV}</button></article>`;
    return `<article class="hd-goal${done ? ' is-done' : ''}" data-k="${g.id}"><img class="hd-goal__img" src="${g.img}" alt=""><div class="hd-goal__row">${ring(pct)}<span class="hd-goal__t"><small>${g.cat}</small><b>${g.name}</b><span>${fmt(have)} / ${fmt(g.pts)} pkt</span></span></div>
      <button type="button" class="hd-goal__next">${done ? TICK : ''}<span>${step}</span>${CHEV}</button></article>`;
  }
  // rings fill and their percent counts up: all on entering, only a new card's when one is added
  function fillRings(scope, animate) {
    $$('.hd-bar i', scope).forEach((i) => { const to = `${i.dataset.w}%`; if (!animate || reduce) { i.style.transition = 'none'; i.style.width = to; return; } i.getBoundingClientRect(); requestAnimationFrame(() => { i.style.width = to; }); });
    $$('.hd-ring__fg', scope).forEach((c) => { const to = c.dataset.to; if (!animate || reduce) { c.style.transition = 'none'; c.style.strokeDashoffset = to; return; } c.getBoundingClientRect(); requestAnimationFrame(() => { c.style.strokeDashoffset = to; }); });
    $$('[data-pct]', scope).forEach((b) => { if (!animate) b.textContent = `${b.dataset.pct}%`; else countUp(b, +b.dataset.pct, 900, '%'); });
  }
  function goalsHTML() { const goals = S.goals.map((id) => REWARDS.find((r) => r.id === id)).filter(Boolean);
    goalsEl.classList.toggle('is-one', goals.length < 2); $h('[data-count]').textContent = goals.length > 1 ? ` · ${goals.length}` : '';
    dotsEl.innerHTML = goals.length > 1 ? goals.map((_, i) => `<i class="${i ? '' : 'is-on'}"></i>`).join('') : '';
    return goals.map(goalCard).join(''); }
  /* E (Jarek's draft, 10.12): one goal at a time in a big circle running off the right edge, its ring is the progress, the percent in a white disc;
     swipe left/right (or tap the dots) and the photo turns over, the percent counts to the new value, the text swaps */
  const geEl = document.createElement('div'); geEl.className = 'hd-ge'; geEl.hidden = true; $h('.hd-goalsec').appendChild(geEl);
  const GR = 150, GC = 2 * Math.PI * GR; let gi = 0, gPct = 0;
  geEl.innerHTML = `<small class="hd-ge__lbl">Twoje cele</small><div class="hd-ge__t"></div><div class="hd-ge__dots"></div>
    <div class="hd-ge__stage"><svg class="hd-ge__ring" viewBox="0 0 320 320" aria-hidden="true"><circle cx="160" cy="160" r="${GR}" class="hd-ge__track" stroke-dasharray="${(GR * Math.PI * 0.34).toFixed(1)} ${GC.toFixed(1)}"/><circle cx="160" cy="160" r="${GR}" class="hd-ge__fill" stroke-dasharray="0 ${GC.toFixed(1)}"/></svg>
      <div class="hd-ge__pic"></div><b class="hd-ge__pct"><span>0</span><small>%</small></b></div>`;
  const geT = $('.hd-ge__t', geEl), gePic = $('.hd-ge__pic', geEl), geFill = $('.hd-ge__fill', geEl), gePct = $('.hd-ge__pct span', geEl), geDots = $('.hd-ge__dots', geEl), geDisc = $('.hd-ge__pct', geEl);
  // the quarter from 9 to 12 o'clock is all that shows: p (0..1) maps onto it; the disc sits where the progress ends
  const ARC = () => (TOP() === 'f' ? [0.57, 0.13] : [1.08, 0.34]);   // F ends where Jarek's disc sits (Figma 89:3631)   // [start, span] in half-turns, clockwise on screen
  const setArc = (p) => { const [a0, sp] = ARC(); geFill.setAttribute('stroke-dasharray', `${(GR * Math.PI * sp * p).toFixed(1)} ${GC.toFixed(1)}`);
    const a = Math.PI * (a0 + sp * p), S2 = geEl.querySelector('.hd-ge__stage').offsetWidth / 320;
    geDisc.style.left = `${(160 + GR * Math.cos(a)) * S2}px`; geDisc.style.top = `${(160 + GR * Math.sin(a)) * S2}px`; };
  let arcRaf = 0; function arcTo(from, to, dur) { cancelAnimationFrame(arcRaf); if (reduce || !dur) { setArc(to); return; } const t0 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); setArc(from + (to - from) * e); if (k < 1) arcRaf = requestAnimationFrame(tick); }; arcRaf = requestAnimationFrame(tick); }
  function countFrom(el, from, to, dur = 700) { if (reduce || from === to) { el.textContent = to; return; } const t0 = performance.now();
    const tick = (now) => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  function renderGE(animate, dir = 0) {
    const L = S.goals.map((id) => REWARDS.find((r) => r.id === id)).filter(Boolean); if (!L.length) return; gi = (gi + L.length) % L.length;
    const g = L[gi], have = Math.min(S.balance, g.pts), pct = Math.floor((have / g.pts) * 100), miss = g.pts - have, done = miss <= 0;
    const step = done ? 'Możesz odebrać nagrodę' : S.balance ? `Brakuje ${fmt(miss)} pkt` : `Pierwsze punkty: ${NEXT[g.cat]}`;
    const t = document.createElement('div'); t.className = 'hd-ge__txt';
    t.innerHTML = `<small>${g.cat}</small><b>${g.name}</b><span class="hd-ge__bar"><i style="width:${pct}%"></i></span><span class="hd-ge__pts">${fmt(have)} / ${fmt(g.pts)} pkt</span><button type="button" class="hd-ge__step${done ? ' is-done' : ''}">${done ? `<i class="hd-tick">${TICK}</i>` : ''}<span>${step}</span>${CHEV}</button>`;
    const oldT = geT.firstElementChild, oldP = gePic.firstElementChild, img = new Image(); img.src = g.img; img.alt = ''; img.draggable = false;
    geT.appendChild(t); gePic.appendChild(img);
    const moving = animate && !reduce && dir;
    if (oldT) { if (moving) oldT.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-16 * dir}px)` }], { duration: 220, easing: EXIT, fill: 'forwards' }).onfinish = () => oldT.remove(); else oldT.remove(); }
    if (oldP) { if (moving) oldP.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(0.92) rotate(${-10 * dir}deg)` }], { duration: 420, easing: EXIT, fill: 'forwards' }).onfinish = () => oldP.remove(); else oldP.remove(); }
    if (moving) { t.animate([{ opacity: 0, transform: `translateX(${18 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: ENTER, delay: 120, fill: 'backwards' });
      img.animate([{ opacity: 0, transform: `scale(1.1) rotate(${12 * dir}deg)` }, { opacity: 1, transform: 'none' }], { duration: 620, easing: ENTER }); }
    $('.hd-ge__track', geEl).setAttribute('stroke-dasharray', TOP() === 'f' ? `${GC.toFixed(1)} 0` : `${(GR * Math.PI * 0.34).toFixed(1)} ${GC.toFixed(1)}`);
    arcTo((animate ? gPct : 0) / 100, pct / 100, dir ? 800 : 1200);
    countFrom(gePct, animate ? gPct : pct, pct, dir ? 700 : 1100); gPct = pct;
    geDots.innerHTML = L.length > 1 ? L.map((_, i) => `<i class="${i === gi ? 'is-on' : ''}" data-gi="${i}"></i>`).join('') : '';
  }
  { let x0 = null; geEl.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    geEl.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 36) { gi += dx < 0 ? 1 : -1; renderGE(true, dx < 0 ? 1 : -1); } });
    geEl.addEventListener('click', (e) => { const d = e.target.closest('[data-gi]'); if (d) { const n = +d.dataset.gi; if (n !== gi) { const dir = n > gi ? 1 : -1; gi = n; renderGE(true, dir); } } }); }
  // G: the info under the carousel belongs to the centred card; it swaps as the cards glide
  const giEl = document.createElement('div'); giEl.className = 'hd-gi'; giEl.hidden = true; goalsEl.after(giEl); let giIdx = -1;
  const goalsNow = () => S.goals.map((id) => REWARDS.find((r) => r.id === id)).filter(Boolean);
  function setInfo(i, anim) { const g = goalsNow()[i]; if (!g || (i === giIdx && !anim && giEl.firstElementChild)) return; const dir = i > giIdx ? 1 : -1; giIdx = i;
    const have = Math.min(S.balance, g.pts), pct = Math.floor((have / g.pts) * 100), n = document.createElement('div'); n.className = 'hd-gi__in';
    const miss = g.pts - have;
    n.innerHTML = `<span class="hd-gi__t"><small>${g.cat}</small><b>${g.name}</b></span><span class="hd-gi__p"><span class="hd-gi__pts"><b>${fmt(have)}</b> / ${fmt(g.pts)} pkt</span><span class="hd-gi__bar"><i style="width:0"></i></span>`
      + `<small class="hd-gi__miss${miss <= 0 ? ' is-done' : ''}">${miss <= 0 ? 'Możesz odebrać' : `Brakuje ${fmt(miss)} pkt`}</small></span>`;
    const old = giEl.firstElementChild; giEl.appendChild(n); const bar = $('.hd-gi__bar i', n); requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = `${pct}%`; }));
    if (old) { if (anim && !reduce) { old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-10 * dir}px)` }], { duration: 180, easing: EXIT, fill: 'forwards' }).onfinish = () => old.remove();
      n.animate([{ opacity: 0, transform: `translateX(${12 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, easing: ENTER, delay: 90, fill: 'backwards' }); } else old.remove(); } }
  // as the cards glide, each one eases by how far it is from the centre: a touch smaller and dimmer at the sides, the percent only on the centred one
  let gcRaf = 0; function gcFx() { gcRaf = 0; const cs = [...goalsEl.children]; if (!cs.length) return; const mid = goalsEl.scrollLeft + goalsEl.clientWidth / 2; let best = 0, bd = 9;
    cs.forEach((c, i) => { const d = Math.min(1, Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) / (c.offsetWidth + 12)); c.style.setProperty('--d', d.toFixed(3)); if (d < bd) { bd = d; best = i; } });
    if (best !== giIdx) setInfo(best, true); }
  goalsEl.addEventListener('scroll', () => { if (TOP() === 'g' && !gcRaf) gcRaf = requestAnimationFrame(gcFx); }, { passive: true });
  dotsEl.addEventListener('click', (e) => { const i = [...dotsEl.children].indexOf(e.target); if (TOP() !== 'g' || i < 0) return; const c = goalsEl.children[i]; if (c) goalsEl.scrollTo({ left: c.offsetLeft - (goalsEl.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); });
  /* H (Jarek's Figma 97:5090): the goals as a deck of photo pills inside a dark card; the front one follows the finger and, let go,
     slides back to the side while the next one comes forward; the text under it and the dots follow */
  const ghEl = document.createElement('div'); ghEl.className = 'hd-gh'; ghEl.hidden = true; $h('.hd-goalsec').appendChild(ghEl);
  ghEl.innerHTML = '<small class="hd-gh__lbl">Twoje nagrody</small><div class="hd-gh__stack"></div><div class="hd-gh__dots" aria-hidden="true"></div>';
  const ghStack = $('.hd-gh__stack', ghEl), ghDots = $('.hd-gh__dots', ghEl); let ghIdx = 0;
  /* the motion inside the dark card in three ways (panel > Ekran, Jarek 10.12: "make it really well done"):
     A a deck - the front pill is tossed aside and tucks behind, the next one comes forward with a soft settle, the mark pops in when it lands;
     B a strip - the pills scroll inside the card and settle in the centre, the sides smaller and dimmer;
     C a window - the pill stays put and the photos pass through it: the new one slides in at full speed, the old one drifts slower and darkens */
  const DECK = () => localStorage.getItem('bc-home-deck') || 'a';
  const ghCards = () => [...ghStack.querySelectorAll('.hd-gc')];
  function relOf(i, n, drag) { let rel = (i - ghIdx + n) % n; if (rel > n / 2) rel -= n; if (n === 2 && rel !== 0) rel = drag > 0 ? -1 : 1; return rel; }
  function ghLayout(drag = 0) { const mode = DECK(), cs = ghCards(), n = cs.length; if (mode === 'b') return;
    cs.forEach((c, i) => { const rel = relOf(i, n, drag), front = rel === 0; let t, z;
      if (mode === 'c') { const W = 300, inc = !front && drag !== 0 && Math.sign(rel) === -Math.sign(drag);
        t = `translateX(${(front ? drag * 0.32 : rel * W + drag).toFixed(1)}px)`; z = front ? 2 : inc ? 3 : 1;
        c.style.setProperty('--shade', front ? Math.min(0.5, (Math.abs(drag) / 300) * 0.5).toFixed(3) : 0); c.classList.toggle('is-off', false); }
      else { const x = front ? drag : rel * 30 + drag * 0.16, s = front ? 1 : 0.88, r = front ? drag * 0.03 : 0;
        t = `translateX(${x.toFixed(1)}px) scale(${s}) rotate(${r.toFixed(2)}deg)`; z = front ? 3 : 2 - Math.min(2, Math.abs(rel)); c.classList.toggle('is-off', Math.abs(rel) > 1); }
      c.style.transform = t; c.style.zIndex = z; c.classList.toggle('is-front', front); });
    [...ghDots.children].forEach((d, k) => d.classList.toggle('is-on', k === ghIdx)); }
  function ghGo(i, dir) { const n = ghCards().length; if (n < 2) { ghLayout(0); return; } const mode = DECK();
    if (mode === 'b') { const c = ghCards()[(i + n) % n]; if (c) { const st = ghStack.firstElementChild; st.scrollTo({ left: c.offsetLeft - (st.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); } return; }
    const leaving = ghStack.querySelector('.hd-gc.is-front'); ghIdx = (i + n) % n;
    if (mode === 'c' && n === 2) { /* the other photo enters from the side the finger pushed to */ const inc = ghCards()[ghIdx]; inc.style.transition = 'none'; inc.style.transform = `translateX(${dir * 300}px)`; inc.getBoundingClientRect(); inc.style.transition = ''; }
    ghLayout(0); setInfo(ghIdx, true);
    if (mode === 'a' && leaving && !reduce) { const rest = leaving.style.transform; leaving.style.zIndex = 4; leaving.style.transition = 'transform 230ms cubic-bezier(0.4, 0, 1, 1)';
      leaving.style.transform = `translateX(${-dir * 240}px) rotate(${-dir * 8}deg) scale(0.95)`;
      setTimeout(() => { leaving.style.zIndex = 1; leaving.style.transition = ''; leaving.style.transform = rest; }, 230); }
    if (mode === 'c' && leaving) { leaving.style.setProperty('--shade', '0.5'); setTimeout(() => leaving.style.setProperty('--shade', '0'), 520); } }
  { let x0 = null, dx = 0;
    ghStack.addEventListener('pointerdown', (e) => { if (DECK() === 'b') return; x0 = e.clientX; dx = 0; ghStack.classList.add('is-drag'); try { ghStack.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ } });
    ghStack.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; ghLayout(DECK() === 'c' ? dx : dx * 0.9); });
    const end = () => { if (x0 === null) return; x0 = null; ghStack.classList.remove('is-drag'); if (Math.abs(dx) > 56) { const dir = dx < 0 ? 1 : -1; ghGo(ghIdx + dir, dir); } else ghLayout(0); };
    ghStack.addEventListener('pointerup', end); ghStack.addEventListener('pointercancel', end);
    ghDots.addEventListener('click', (e) => { const k = [...ghDots.children].indexOf(e.target); if (k >= 0 && k !== ghIdx) ghGo(k, k > ghIdx ? 1 : -1); }); }
  // B: the strip follows the native scroll; the nearest card is the front one
  function stripFx() { const st = ghStack.firstElementChild; if (!st) return; const mid = st.scrollLeft + st.clientWidth / 2; let best = 0, bd = 9;
    ghCards().forEach((c, i) => { const d = Math.min(1, Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) / (c.offsetWidth + 12)); c.style.setProperty('--d', d.toFixed(3)); c.classList.toggle('is-front', d < 0.5); if (d < bd) { bd = d; best = i; } });
    if (best !== ghIdx) { ghIdx = best; setInfo(ghIdx, true); } [...ghDots.children].forEach((d, k) => d.classList.toggle('is-on', k === ghIdx)); }
  addEventListener('bc-home-deck', () => { if (TOP() === 'h' && !home.hidden) renderGoals(false); });
  /* I (Jarek's Figma 99:5475): round photos on the rim of a big wheel (radius ~860 px, a goal every 17.5 degrees). Dragging turns the wheel,
     so the photos travel along the arc, not sideways; let go, a soft spring settles it on the nearest goal (the flick's speed counts).
     The sides dim and shrink a touch with their distance; the percent, the text and the dots follow the goal in front. */
  const ciEl = document.createElement('div'); ciEl.className = 'hd-ci'; ciEl.hidden = true; goalsEl.before(ciEl);
  // measured from the frame (10.12, second take): photos 213 px, a wheel of ~950 px, a goal every 16 degrees; a still outline ring of 271 px around the front one
  const CI_R = 950, CI_STEP = 16 * Math.PI / 180, CI_D = 213, CI_TOP = 29, CI_PX = CI_R * Math.sin(CI_STEP);
  let ciPos = 0, ciVel = 0, ciTarget = 0, ciRaf = 0, ciShown = -1;
  const ciCards = () => [...ciEl.querySelectorAll('.hd-gc')];
  function ciPaint() { const cs = ciCards(), n = cs.length; if (!n) return; const W = ciEl.clientWidth || 390;
    cs.forEach((c, i) => { let rel = i - ciPos; if (n > 2) { rel = ((rel % n) + n) % n; if (rel > n / 2) rel -= n; }
      const a = rel * CI_STEP, d = Math.min(1, Math.abs(rel));
      const x = W / 2 + CI_R * Math.sin(a) - CI_D / 2, y = CI_TOP + CI_R * (1 - Math.cos(a));
      c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(1 - d * 0.08).toFixed(3)})`;
      c.style.setProperty('--d', d.toFixed(3)); c.style.setProperty('--px', (-rel * 22).toFixed(1)); c.style.zIndex = String(10 - Math.round(d * 5)); c.classList.toggle('is-front', d < 0.5); });
    const frac = Math.min(0.5, Math.abs(ciPos - Math.round(ciPos))) * 2, ring = ciEl.querySelector('.hd-ci__ring');
    if (ring) { ring.style.transform = `translateX(-50%) scale(${(1 - frac * 0.045).toFixed(4)})`; ring.style.opacity = (1 - frac * 0.65).toFixed(3); }
    const idx = ((Math.round(ciPos) % n) + n) % n;
    if (idx !== ciShown) { const dir = ciShown < 0 ? 0 : 1; ciShown = idx; giIdx = -1; setInfo(idx, dir !== 0);
      const arc = ciEl.querySelector('.hd-ci__ring .a'), p = +(cs[idx].querySelector('.hd-gc__pct') || { dataset: { p: 0 } }).dataset.p; if (arc) requestAnimationFrame(() => { arc.style.strokeDashoffset = (848.2 * (1 - p / 100)).toFixed(1); }); [...dotsEl.children].forEach((dd, k) => dd.classList.toggle('is-on', k === idx)); } }
  function ciSpring(now) { // a gently damped spring: soft, no bounce to speak of
    const last = ciSpring.t || now, dt = Math.min(0.032, (now - last) / 1000); ciSpring.t = now;
    const k = 120, c = 2 * Math.sqrt(k) * 0.92; ciVel += (-k * (ciPos - ciTarget) - c * ciVel) * dt; ciPos += ciVel * dt; ciPaint();
    if (Math.abs(ciPos - ciTarget) < 0.0015 && Math.abs(ciVel) < 0.002) { ciPos = ciTarget; ciVel = 0; ciPaint(); ciRaf = 0; ciSpring.t = 0; return; }
    ciRaf = requestAnimationFrame(ciSpring); }
  function ciGo(target) { ciTarget = target; if (reduce) { ciPos = target; ciPaint(); return; } if (!ciRaf) { ciSpring.t = 0; ciRaf = requestAnimationFrame(ciSpring); } }
  { let x0 = null, p0 = 0, hist = [];
    ciEl.addEventListener('pointerdown', (e) => { cancelAnimationFrame(ciRaf); ciRaf = 0; ciVel = 0; x0 = e.clientX; p0 = ciPos; hist = [[performance.now(), e.clientX]]; try { ciEl.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ } });
    ciEl.addEventListener('pointermove', (e) => { if (x0 === null) return; ciPos = p0 - (e.clientX - x0) / CI_PX; hist.push([performance.now(), e.clientX]); if (hist.length > 6) hist.shift(); ciPaint(); });
    const end = () => { if (x0 === null) return; x0 = null; const [t0, xa] = hist[0], [t1, xb] = hist[hist.length - 1], v = t1 > t0 ? (xb - xa) / (t1 - t0) : 0;   // px per ms
      const n = ciCards().length, aim = ciPos - (v * 140) / CI_PX; let tgt = Math.round(aim); if (n < 2) tgt = Math.round(p0); if (n === 2 || n > 2) tgt = Math.max(Math.round(p0) - 1, Math.min(Math.round(p0) + 1, tgt));
      if (n === 2) tgt = Math.max(0, Math.min(1, tgt)); ciVel = -(v * 1000) / CI_PX * 0.6; ciGo(tgt); };
    ciEl.addEventListener('pointerup', end); ciEl.addEventListener('pointercancel', end);
    dotsEl.addEventListener('click', (e) => { if (TOP() !== 'i') return; const k = [...dotsEl.children].indexOf(e.target), n = ciCards().length; if (k < 0) return;
      const cur = ((Math.round(ciPos) % n) + n) % n; let step = k - cur; if (n > 2 && Math.abs(step) > n / 2) step -= Math.sign(step) * n; ciGo(Math.round(ciPos) + step); }); }
  // the wheel's mouse parallax (desktop only, quiet): the pointer's place over the band, -1..1, eased by CSS
  $h('.hd-hero').addEventListener('pointermove', (e) => { if (TOP() !== 'i' || e.pointerType !== 'mouse') return; const r = ciEl.getBoundingClientRect();
    ciEl.style.setProperty('--mx', Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2))).toFixed(3));
    ciEl.style.setProperty('--my', Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2))).toFixed(3)); });
  $h('.hd-hero').addEventListener('pointerleave', () => { ciEl.style.setProperty('--mx', '0'); ciEl.style.setProperty('--my', '0'); });
  function renderGoals(animate, fresh) {
    ciEl.hidden = TOP() !== 'i';
    if (TOP() === 'i') { geEl.hidden = true; ghEl.hidden = true; goalsEl.classList.remove('hd-goals--g'); const L = goalsNow(); ciEl.innerHTML = '<span class="hd-ci__ring" aria-hidden="true"><svg viewBox="0 0 271 271"><circle cx="135.5" cy="135.5" r="135" class="t"/><circle cx="135.5" cy="135.5" r="135" class="a" stroke-dasharray="848.2" stroke-dashoffset="848.2"/></svg></span>' + L.map(goalCard).join('');
      dotsEl.innerHTML = L.length > 1 ? L.map(() => '<i></i>').join('') : ''; if (giEl.previousElementSibling !== ciEl) ciEl.after(giEl); giEl.hidden = false;
      if (fresh) { const k = Math.max(0, S.goals.indexOf(fresh)); ciShown = -1; ciPaint(); ciGo(k); } else { ciPos = ciTarget = 0; ciVel = 0; ciShown = -1; }
      requestAnimationFrame(() => { ciPaint(); fillRings(ciEl, animate || !!fresh);
        requestAnimationFrame(() => $$('.hd-gc__pct', ciEl).forEach((m) => { const p = +m.dataset.p; m.style.setProperty('--p', `${p}%`); const f = m.querySelector('.hd-gc__ring .f'); if (f) f.style.strokeDashoffset = (59.7 * (1 - p / 100)).toFixed(1); })); });
      $h('[data-count]').textContent = L.length > 1 ? ` · ${L.length}` : ''; return; }
    goalsEl.classList.toggle('hd-goals--g', TOP() === 'g'); giEl.hidden = TOP() !== 'g'; ghEl.hidden = TOP() !== 'h';
    if (TOP() !== 'h' && giEl.previousElementSibling !== goalsEl) goalsEl.after(giEl);
    if (TOP() === 'h') { geEl.hidden = true; const L = goalsNow(), mode = DECK(); ghEl.dataset.deck = mode;
      ghStack.innerHTML = mode === 'b' ? `<div class="hd-gh__strip">${L.map(goalCard).join('')}</div>` : mode === 'c' ? `<div class="hd-gh__win">${L.map(goalCard).join('')}</div>` : L.map(goalCard).join('');
      if (mode === 'b') { const st = ghStack.firstElementChild; dragScroll(st); let raf = 0; st.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; stripFx(); }); }, { passive: true }); }
      ghDots.innerHTML = L.length > 1 ? L.map(() => '<i></i>').join('') : ''; if (fresh) ghIdx = Math.max(0, S.goals.indexOf(fresh)); ghIdx = Math.min(ghIdx, Math.max(0, L.length - 1));
      ghEl.insertBefore(giEl, ghDots); giEl.hidden = false; giIdx = -1; if (mode === 'b') { ghIdx = 0; requestAnimationFrame(stripFx); } else ghLayout(0); setInfo(ghIdx, !!fresh); fillRings(ghStack, animate || !!fresh);
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.hd-gc__pct', ghStack).forEach((m) => { const p = +m.dataset.p; m.style.setProperty('--p', `${p}%`); const f = m.querySelector('.hd-gc__ring .f'); if (f) f.style.strokeDashoffset = (59.7 * (1 - p / 100)).toFixed(1); })));
      $h('[data-count]').textContent = L.length > 1 ? ` · ${L.length}` : ''; return; }
    if (TOP() === 'g') { requestAnimationFrame(() => { giIdx = -1; gcFx(); if (giIdx < 0) setInfo(0, false);
      requestAnimationFrame(() => $$('.hd-gc__pct', goalsEl).forEach((m) => { const p = +m.dataset.p; m.style.setProperty('--p', `${p}%`); const f = m.querySelector('.hd-gc__ring .f'); if (f) f.style.strokeDashoffset = (59.7 * (1 - p / 100)).toFixed(1); })); }); }
    if (TOP() === 'e' || TOP() === 'f') { geEl.hidden = false; if (fresh) gi = S.goals.indexOf(fresh); renderGE(animate || !!fresh, fresh ? 1 : 0); $h('[data-count]').textContent = S.goals.length > 1 ? ` · ${S.goals.length}` : ''; return; }
    geEl.hidden = true;
    const keep = new Map($$('.hd-goal', goalsEl).map((el) => [el.dataset.k, el]));
    if (fresh === undefined) { goalsEl.innerHTML = goalsHTML(); goalsEl.scrollLeft = 0; fillRings(goalsEl, animate); return; }
    flip(goalsEl, () => { goalsEl.innerHTML = goalsHTML(); });
    $$('.hd-goal', goalsEl).forEach((el) => fillRings(el, el.dataset.k === fresh && !keep.has(fresh)));
  }
  // "Zbieraj szybciej" in three ways (panel > Ekran, Jarek 10.12: the rows did not convince): A rows, B a card carousel, C a light list
  const FAST = (g) => [['Kawiarnia na Rynku', '2 pkt za każde 5 zł', '300 m stąd', 'kawa', ''], ['Kino Partnera', g ? `Przybliża: ${g.name}` : 'Do niedzieli', 'Do niedzieli', 'kino2d', '×2'],
    ['Księgarnia Partnera', '2 pkt za każde 5 zł', '800 m stąd', 'ksiegarnia', '']];
  function renderFast() { const g = REWARDS.find((r) => r.id === S.goals[0]), v = localStorage.getItem('bc-home-fast') || 'd';
    // D (the default, Jarek 10.12): the rows as white boxes on a soft grey panel, like the programme's own site
    fastEl.closest('.hd-sec').classList.toggle('hd-fastgrey', v === 'd');
    fastEl.className = `hd-rows${v === 'b' ? ' hd-fast--cards' : v === 'c' ? ' hd-fast--list' : ''}`;
    if (v === 'b') { fastEl.innerHTML = FAST(g).map(([t, s, w, img, tag]) => `<button type="button" class="hd-fc"><span class="hd-fc__img"><img src="assets/rewards/${img}.jpg" alt="" draggable="false"><i>${tag || '+2 pkt'}</i></span><b>${t}</b><small>${tag ? `Punkty ×2 · ${w.toLowerCase()}` : `${s} · ${w}`}</small></button>`).join(''); return; }
    if (v === 'c') { fastEl.innerHTML = FAST(g).map(([t, s, w, img, tag]) => `<button type="button" class="hd-fl"><span class="hd-fl__badge${tag ? ' is-x2' : ''}">${tag || '+2'}</span><span class="hd-fl__t"><b>${tag ? `Punkty ×2 · ${t}` : t}</b><small>${s} · ${w}</small></span>${CHEV}</button>`).join(''); return; }
    // A / D: white rows with a photo (D drops the hairline and sits on grey)
    fastEl.innerHTML = FAST(g).slice(0, v === 'd' ? 3 : 2).map(([t, s, w, img, tag]) => `<button type="button" class="hd-row"><span class="hd-row__img"><img src="assets/rewards/${img}.jpg" alt="">${tag ? `<i>${tag}</i>` : ''}</span><span class="hd-row__t"><b>${tag ? `Punkty ×2 w ${t.replace('Kino', 'Kinie')}` : t}</b><small>${tag ? `${w} · ${s.replace(/^P/, 'p')}` : `${s} · ${w}`}</small></span>${CHEV}</button>`).join(''); }
  // rewards stay put when chosen: they get a status instead of disappearing (Jarek, 10.12)
  const tile = (r) => { const on = S.goals.includes(r.id);
    return `<button class="gt${on ? ' is-selected' : ''}" type="button" aria-pressed="${on}" data-id="${r.id}" data-k="${r.id}" data-cat="${r.cat}" style="--rot:${ROT[REWARDS.indexOf(r) % ROT.length]}deg">`
      + `<span class="gt__img"><img src="${r.img}" alt="" loading="lazy"><span class="gt__add">${T_PLUS}${T_TICK}</span></span>`
      + `<span class="gt__pts"><b>${fmt(r.pts)}</b> pkt</span><b class="gt__name">${r.name}</b><small class="hd-state">${on ? `${TICK}W Twoich celach` : (r.desc || r.cat)}</small></button>`; };
  const rewHTML = () => REWARDS.filter((r) => !S.cat || r.cat === S.cat).slice(0, 6).map(tile).join('');
  function renderRewards(animate) { if (animate) flip(rewEl, () => { rewEl.innerHTML = rewHTML(); }); else rewEl.innerHTML = rewHTML(); chipCounts(); }
  function chipCounts() {
    $$('.cat-chip', chipsEl).forEach((x) => { const n = S.goals.filter((id) => REWARDS.find((r) => r.id === id).cat === x.dataset.cat).length, i = $('.cat-chip__n', x);
      x.classList.toggle('has-n', !!(x.dataset.cat && n)); i.textContent = x.dataset.cat && n ? n : ''; }); }
  function setTile(id) { const el = rewEl.querySelector(`[data-id="${id}"]`); if (!el) return; const on = S.goals.includes(id), r = REWARDS.find((x) => x.id === id);
    el.classList.toggle('is-selected', on); el.setAttribute('aria-pressed', String(on));
    const st = $('.hd-state', el); st.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
    st.innerHTML = on ? `${TICK}W Twoich celach` : (r.desc || r.cat); chipCounts();
    if (on && !reduce) { el.classList.remove('is-just'); void el.offsetWidth; el.classList.add('is-just'); setTimeout(() => el.classList.remove('is-just'), 700); } }
  function render(animate) {
    const bal = $h('[data-bal]'); if (animate) countUp(bal, S.balance, 1200); else bal.textContent = fmt(S.balance);
    $h('[data-exp]').textContent = S.expiring ? `${fmt(S.expiring)} pkt wygasa 31.12` : S.balance ? 'Żadne punkty nie wygasają w tym roku' : 'Płać kartą u Partnerów, punkty dopiszą się same';
    $$('.cat-chip', chipsEl).forEach((x, i) => x.classList.toggle('is-on', i === 0)); chipsEl.scrollLeft = 0;
    renderGoals(animate); renderFast(); renderRewards(false);
  }
  goalsEl.addEventListener('scroll', () => { const w = goalsEl.firstElementChild ? goalsEl.firstElementChild.offsetWidth + (parseFloat(getComputedStyle(goalsEl).columnGap) || 0) : 1, i = Math.round(goalsEl.scrollLeft / w); [...dotsEl.children].forEach((d, k) => d.classList.toggle('is-on', k === i)); }, { passive: true });
  home.addEventListener('click', (e) => {
    const c = e.target.closest('.cat-chip'); if (c) { if (c.classList.contains('is-on')) return; S.cat = c.dataset.cat; $$('.cat-chip', chipsEl).forEach((x) => x.classList.toggle('is-on', x === c));
      c.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); renderRewards(true); return; }
    const t = e.target.closest('.gt'); if (t) { const id = t.dataset.id, r = REWARDS.find((x) => x.id === id), on = S.goals.includes(id);
      if (on && S.goals.length < 2) { if (toast) toast('To Twój jedyny cel. Dodaj inny, zanim go usuniesz.'); return; }
      S.goals = on ? S.goals.filter((g) => g !== id) : [...S.goals, id]; setTile(id); renderFast(); renderGoals(false, on ? null : id);
      if (!on) setTimeout(() => goalsEl.scrollTo({ left: goalsEl.scrollWidth, behavior: 'smooth' }), 120);
      if (toast) toast(on ? `${r.name} nie jest już Twoim celem.` : `${r.name} jest teraz Twoim celem.`, on ? undefined : 'ok'); return; }
    if (e.target.closest('[data-home="start"]')) { if (window.__bc) window.__bc.go('onb-0'); else hide(); return; }
    if (e.target.closest('[data-home="panel"]')) { dispatchEvent(new CustomEvent('bc-open-panel', { detail: 'screen' })); return; }
    if (e.target.closest('[data-home="add"]')) { const y = $h('.hd-sec--rew').offsetTop - 12; scroll.scrollTo({ top: y, behavior: 'smooth' }); return; }
  });
  const hide = () => { document.documentElement.classList.remove('on-home', 'on-home-light'); home.classList.add('is-out'); chrome && chrome(false); setTimeout(() => { home.hidden = true; home.classList.remove('is-out'); }, 320); };
  // the top of the dashboard has four variants (panel > Ekran): A dark band with the cards over the drawer, B dark band the drawer slides over, C light, D as B with the goals in a box
  // partners in three ways (panel > Ekran, Jarek 10.12): A cards with the rate drawn as an exchange, B a wall of logos, C a list with the rate as a badge
  const PV = () => localStorage.getItem('bc-home-partners') || 'c', partnersEl = $h('[data-partners]');
  function renderPartners() { const v = PV(); home.dataset.partners = v;
    partnersEl.innerHTML = v === 'b'
      ? PARTNERS.map(([n, , f]) => `<button type="button" class="hd-pw"><span class="hd-pw__logo"><img src="assets/partners/${f}.svg" alt="${n}"></span><span class="hd-pw__rate"><b>2 pkt</b> za 5 zł</span></button>`).join('')
        + `<button type="button" class="hd-pw hd-pw--all"><span>Wszyscy<br>Partnerzy</span>${CHEV}</button>`
      : v === 'c'
        ? PARTNERS.map(([n, k, f]) => `<button type="button" class="hd-pl"><span class="hd-pl__logo"><img src="assets/partners/${f}.svg" alt=""></span><span class="hd-pl__t"><b>${n}</b><small>${k}</small></span><span class="hd-pl__rate"><b>+2 pkt</b><small>za każde 5 zł</small></span></button>`).join('')
        : PARTNERS.map(([n, k, f]) => `<button type="button" class="hd-partner"><span class="hd-partner__logo"><img src="assets/partners/${f}.svg" alt="${n}"></span><span class="hd-partner__t"><b>${n}</b><small>${k}</small></span>`
          + `<span class="hd-rate" aria-label="2 punkty za każde wydane 5 zł"><span class="hd-rate__zl">5 zł</span>${ARROW}<span class="hd-rate__pt">+2 pkt</span><small>za każde wydane</small></span></button>`).join('');
    partnersEl.className = `hd-partners${v === 'b' ? ' hd-partners--wall' : v === 'c' ? ' hd-partners--list' : ''}`; }
  addEventListener('bc-home-partners', () => flip(partnersEl, renderPartners)); renderPartners();
  // the promotion in two ways: A the signet's circles (photo + red-orange disc), B a photo pill from the right
  const applyPromo = () => home.classList.toggle('hd-promo--pill', localStorage.getItem('bc-home-promo') === 'b');
  addEventListener('bc-home-promo', applyPromo); applyPromo();
  // how the programme works in three ways (panel > Ekran): A steps on a dotted thread, B three tiles with icons, C a horizontal stepper
  const howEl = $h('[data-how]');
  function renderHow() { const v = localStorage.getItem('bc-home-how') || 'c';
    howEl.className = `hd-how${v === 'b' ? ' hd-how--tiles' : v === 'c' ? ' hd-how--steps' : ''}`;
    howEl.innerHTML = HOW.map(([t, d], i) => v === 'b' ? `<li><span class="hd-how__ic">${HOW_IC[i]}</span><b>${t}</b><small>${d}</small></li>`
      : `<li><span class="hd-how__n">${i + 1}</span><span><b>${t}</b><small>${d}</small></span></li>`).join(''); }
  addEventListener('bc-home-how', () => flip(howEl, renderHow)); renderHow();
  // the drawer in two ways (panel > Ekran, Jarek 10.12): A white with thin dividers, B cream with every section in a white box (like Lloyds)
  const applyDrawer = () => home.classList.toggle('hd-boxed', localStorage.getItem('bc-home-drawer') === 'b');
  addEventListener('bc-home-drawer', applyDrawer); applyDrawer();
  // the progress mark on the cards in three ways (panel > Ekran): A a glass pill that fills with orange, B a white pill with a mini ring, C the plain orange pill
  const applyMark = () => { const v = localStorage.getItem('bc-home-mark') || 'a'; ['a', 'b', 'c', 'd'].forEach((k) => home.classList.toggle(`hd-mark--${k}`, v === k)); };
  addEventListener('bc-home-mark', applyMark); applyMark();
  addEventListener('bc-home-fast', () => flip(fastEl, renderFast));
  dragScroll(fastEl);
  // sticky tops: as the drawer slides over, the band's content recedes a little (slower, smaller, dimmer) - a light parallax (Jarek, 10.12)
  { let raf = 0; scroll.addEventListener('scroll', () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; home.style.setProperty('--sy', Math.min(scroll.scrollTop, 700).toFixed(0)); }); }, { passive: true }); }
  /* G with a mouse (the desktop presentation, Jarek 10.12): the browser's snap jumped on release. Here the drag is ours and so is the landing:
     a soft spring that carries the hand's speed settles the nearest card in the centre (one card per throw at most). Touch keeps the native scroll. */
  { let d = null, raf = 0; const stepW = () => (goalsEl.firstElementChild ? goalsEl.firstElementChild.offsetWidth + 12 : 1);
    goalsEl.parentElement.addEventListener('pointerdown', (e) => { if (TOP() !== 'g' || e.pointerType !== 'mouse' || e.button !== 0 || !goalsEl.contains(e.target)) return;
      e.stopImmediatePropagation(); cancelAnimationFrame(raf); goalsEl.style.scrollSnapType = 'none'; goalsEl.classList.add('is-dragging');
      d = { x: e.clientX, left: goalsEl.scrollLeft, hist: [[performance.now(), e.clientX]], moved: false }; }, true);
    addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; goalsEl.scrollLeft = d.left - dx; d.hist.push([performance.now(), e.clientX]); if (d.hist.length > 6) d.hist.shift(); });
    addEventListener('pointerup', () => { if (!d) return; const { hist, left, moved } = d; d = null; goalsEl.classList.remove('is-dragging');
      const [t0, x0] = hist[0], [t1, x1] = hist[hist.length - 1], v = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0, s = stepW(), n = goalsEl.children.length, from = Math.round(left / s);
      let idx = Math.round((goalsEl.scrollLeft - v * 180) / s); idx = Math.max(0, Math.min(n - 1, Math.max(from - 1, Math.min(from + 1, idx)))); const to = idx * s;
      if (moved) goalsEl.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
      if (reduce) { goalsEl.scrollLeft = to; goalsEl.style.scrollSnapType = ''; return; }
      let pos = goalsEl.scrollLeft, vel = -v * 1000, last = 0; const k = 140, c = 2 * Math.sqrt(k) * 0.9;
      const tick = (now) => { const dt = last ? Math.min(0.032, (now - last) / 1000) : 0.016; last = now; vel += (-k * (pos - to) - c * vel) * dt; pos += vel * dt; goalsEl.scrollLeft = pos;
        if (Math.abs(pos - to) < 0.5 && Math.abs(vel) < 8) { goalsEl.scrollLeft = to; goalsEl.style.scrollSnapType = ''; raf = 0; return; } raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick); }); }
  const BAL = () => localStorage.getItem('bc-home-bal') || 'a';
  function applyBal() { const v = BAL(); home.classList.toggle('hd-bal--line', v === 'b' || v === 'c'); home.classList.toggle('hd-bal--card', v === 'c'); }
  addEventListener('bc-home-bal', applyBal); applyBal();
  function applyTop() { const t = TOP(), d = document.documentElement; home.classList.toggle('hd--b', t === 'b' || t === 'd'); home.classList.toggle('hd--d', t === 'd'); home.classList.toggle('hd--c', t === 'c'); home.classList.toggle('hd--e', t === 'e'); home.classList.toggle('hd--f', t === 'f'); home.classList.toggle('hd--g', t === 'g'); home.classList.toggle('hd--h', t === 'h'); home.classList.toggle('hd--i', t === 'i');
    d.classList.toggle('on-home-light', (t === 'c' || t === 'h') && !home.hidden); if (!home.hidden) { if (chrome) chrome(t === 'c' || t === 'h'); renderGoals(false); dots.size(); } }
  addEventListener('bc-home-top', applyTop); addEventListener('storage', (e) => { if (e.key === 'bc-home-top') applyTop(); });
  // every entry re-reads the dashboard's variants, so a setting changed while away (another tab, the panel, a comparison) is honoured
  const open = () => { ghIdx = 0; home.style.setProperty('--sy', '0'); renderFast(); applyMark(); applyDrawer(); applyPromo(); applyBal(); renderPartners(); renderHow(); document.documentElement.classList.add('on-home'); home.classList.toggle('hd--b', TOP() === 'b' || TOP() === 'd'); home.classList.toggle('hd--d', TOP() === 'd'); home.classList.toggle('hd--c', TOP() === 'c'); home.classList.toggle('hd--e', TOP() === 'e'); home.classList.toggle('hd--f', TOP() === 'f'); home.classList.toggle('hd--g', TOP() === 'g'); home.classList.toggle('hd--h', TOP() === 'h'); home.classList.toggle('hd--i', TOP() === 'i'); document.documentElement.classList.toggle('on-home-light', TOP() === 'c' || TOP() === 'h'); home.hidden = false; home.classList.remove('is-out'); scroll.scrollTop = 0; dots.size(); };
  const api = {
    // goals given = someone who just joined (0 points); none = someone who logs in and already collects
    show(goals) { if (goals && goals.length) S = { balance: 0, expiring: 0, goals: goals.map((g) => g.id), cat: '' }; else S = { ...RETURNING, goals: [...RETURNING.goals], cat: '' };
      open(); render(true); },
    hide,
    // states for the desktop panel
    state(k) { if (k === 'fresh') S = { balance: 0, expiring: 0, goals: ['kino2d'], cat: '' }; else if (k === 'reached') S = { balance: 1240, expiring: 0, goals: ['kino2d', 'popcorn', 'nocleg'], cat: '' }; else S = { ...RETURNING, goals: [...RETURNING.goals], cat: '' };
      open(); render(true); },
  };
  return api;
}
