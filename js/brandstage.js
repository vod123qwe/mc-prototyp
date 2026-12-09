/* The light brand look with video (Jarek, 09.12): ONE stage for all three slides that morphs as you swipe.
   The pill changes shape (upright, rounder, lying), the clips cross-fade, and the badge, the points label and the
   small circle travel to their next place while their content cross-fades. Position follows the finger; on release it
   eases to the slide the onboarding settles on. Icons: Lucide (ISC licence). */
const SYM = '<svg viewBox="0 0 160 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
const IC = {
  coffee: '<path d="M10 2v2M14 2v2M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
};
// one layout per slide; x, y from the middle of the picture area
const L = [
  { pill: [0, 0, 188, 330], badge: [94, -134], tag: [-76, -30], small: [96, 116, 112], orbit: 1 },
  { pill: [-8, -10, 236, 292], badge: [106, -128], tag: [-62, 122], small: [-108, -112, 104], orbit: 0.94 },
  { pill: [0, -46, 304, 196], badge: [134, -134], tag: [-58, 96], small: [98, 104, 116], orbit: 1.05 },
];
const CONTENT = [
  { clip: 'kawa', badge: ['sym'], tag: ['coffee', '+20 pkt', 'Kawiarnia na Rynku'], small: ['video', 'platnosc'] },
  { clip: 'popcorn', badge: ['num', '150+', 'nagród'], tag: ['ticket', '800 pkt', 'Bilet do kina 2D'], small: ['video', 'kino'] },
  { clip: 'pociag', badge: ['num', '×2', 'punkty'], tag: ['zap', '+150 pkt', 'Tylko przez weekend'], small: ['img', 'nocleg'] },
];
const N = 3, PILL_POS = ['50%', '50%', '50%'];
const vid = (name) => `<video muted loop playsinline preload="none" data-src="assets/video/${name}.mp4" poster="assets/video/${name}.jpg"></video>`;
const dots = (size, cls) => `<svg class="mks-dots ${cls || ''}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" pathLength="${Math.round(size * Math.PI / 18)}"/></svg>`;

export function createBrandStage(onb) {
  const st = document.createElement('div'); st.className = 'mks'; st.setAttribute('aria-hidden', 'true');
  st.innerHTML = `
    <div class="mks-orbits"><span class="mks-orbit mks-orbit--a" style="--s:392px">${dots(392)}<span class="mks-spin"><i></i></span></span>
      <span class="mks-orbit mks-orbit--b" style="--s:264px">${dots(264)}<span class="mks-spin is-rev"><i></i></span></span></div>
    <div class="mks-pill">${CONTENT.map((c, i) => `<div class="mks-l" data-l="${i}">${vid(c.clip)}</div>`).join('')}</div>
    <div class="mks-small">${CONTENT.map((c, i) => `<div class="mks-l" data-l="${i}">${c.small[0] === 'video' ? vid(c.small[1]) : `<img src="assets/rewards/${c.small[1]}.jpg" alt="">`}</div>`).join('')}</div>
    <div class="mks-tag"><div class="mks-tag__in">${CONTENT.map((c, i) => `<div class="mks-l mks-tag__c" data-l="${i}"><i><svg viewBox="0 0 24 24">${IC[c.tag[0]]}</svg></i><b>${c.tag[1]}</b><span>${c.tag[2]}</span></div>`).join('')}</div></div>
    <div class="mks-badge"><span class="mks-badge__bg"></span>${CONTENT.map((c, i) => `<div class="mks-l mks-badge__c${c.badge[0] === 'sym' ? ' is-sym' : ''}" data-l="${i}">${c.badge[0] === 'sym' ? SYM : `<b>${c.badge[1]}</b><small>${c.badge[2]}</small>`}</div>`).join('')}</div>`;
  onb.appendChild(st);
  const $ = (s) => st.querySelector(s), layers = (s) => [...st.querySelectorAll(s + ' > .mks-l, ' + s + ' .mks-tag__in > .mks-l')];
  const pill = $('.mks-pill'), small = $('.mks-small'), tag = $('.mks-tag'), badge = $('.mks-badge'), badgeBg = $('.mks-badge__bg'), orbits = $('.mks-orbits');
  const Lp = layers('.mks-pill'), Ls = layers('.mks-small'), Lt = [...st.querySelectorAll('.mks-tag__c')], Lb = [...st.querySelectorAll('.mks-badge__c')];
  let pos = 0, base = 0, dragOff = 0, tween = 0, on = false, tagW = [0, 0, 0];

  // where the picture area is: the active slide's visual box, in the onboarding's coordinates
  function place() { const v = onb.querySelector('.slide.is-active .slide__visual') || onb.querySelector('.slide__visual'); if (!v) return;
    const r = v.getBoundingClientRect(), o = onb.getBoundingClientRect();
    st.style.left = `${r.left - o.left + r.width / 2}px`; st.style.top = `${r.top - o.top + r.height / 2}px`;
    tagW = Lt.map((c) => c.scrollWidth + 26); }
  // circular distance to slide i, so 3 -> 1 wraps the short way
  const dist = (p, i) => { let d = ((p - i) % N + N) % N; if (d > N / 2) d -= N; return d; };
  const weights = (p) => [0, 1, 2].map((i) => Math.max(0, 1 - Math.abs(dist(p, i))));
  const mix = (w, f) => w.reduce((a, wi, i) => a + wi * f(L[i], i), 0);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function render() {
    const p = pos + dragOff, w = weights(p), sum = w.reduce((a, b) => a + b, 0) || 1; w.forEach((_, i) => (w[i] /= sum));
    const px = mix(w, (l) => l.pill[0]), py = mix(w, (l) => l.pill[1]), pw = mix(w, (l) => l.pill[2]), ph = mix(w, (l) => l.pill[3]);
    pill.style.cssText = `width:${pw}px;height:${ph}px;translate:calc(-50% + ${px}px) calc(-50% + ${py}px)`;
    const s = mix(w, (l) => l.small[2]);
    small.style.cssText = `width:${s}px;height:${s}px;translate:calc(-50% + ${mix(w, (l) => l.small[0])}px) calc(-50% + ${mix(w, (l) => l.small[1])}px)`;
    tag.style.cssText = `width:${mix(w, (l, i) => tagW[i])}px;translate:calc(-50% + ${mix(w, (l) => l.tag[0])}px) calc(-50% + ${mix(w, (l) => l.tag[1])}px)`;
    badge.style.translate = `calc(-50% + ${mix(w, (l) => l.badge[0])}px) calc(-50% + ${mix(w, (l) => l.badge[1])}px)`;
    badgeBg.style.opacity = 1 - w[0];   // white for the symbol, orange for the numbers
    orbits.style.scale = mix(w, (l) => l.orbit);
    // content: each layer shows by its weight, the incoming one slightly sharper so the middle never looks muddy
    // pictures cross-fade; words and icons hand over: the old one leaves in the first half, the new one comes up in the second
    [Lp, Ls].forEach((ls) => ls.forEach((el, i) => { el.style.opacity = Math.pow(w[i], 0.8).toFixed(3); }));
    [Lt, Lb].forEach((ls) => ls.forEach((el, i) => { const o = Math.min(Math.max((w[i] - 0.5) / 0.5, 0), 1);
      el.style.opacity = o.toFixed(3); el.style.translate = `0 ${((1 - o) * 6).toFixed(2)}px`; }));
  }
  function goTo(i) { const d = -dist(pos + dragOff, i), to = pos + dragOff + d;   // the nearest way round to slide i
    const from = pos + dragOff; dragOff = 0; cancelAnimationFrame(tween); const t0 = performance.now(), dur = 720;
    (function f(now) { const k = Math.min((now - t0) / dur, 1); pos = from + (to - from) * ease(k); render(); if (k < 1) tween = requestAnimationFrame(f); else { pos = ((to % N) + N) % N; render(); } })(t0); }
  function setDrag(dx) { if (!on) return; cancelAnimationFrame(tween); const wdt = onb.clientWidth || 390; dragOff = -dx / (wdt * 0.55) * 0.9; render(); }
  function setOn(v) { on = v; st.classList.toggle('is-on', v);
    st.querySelectorAll('video').forEach((el) => { if (v) { if (!el.getAttribute('src')) el.src = el.dataset.src; el.play().catch(() => {}); } else el.pause(); });
    if (v) { place(); render(); } }
  addEventListener('resize', () => { if (on) { place(); render(); } });
  return { goTo, setDrag, setOn, jump(i) { cancelAnimationFrame(tween); pos = i; dragOff = 0; render(); }, place };
}
