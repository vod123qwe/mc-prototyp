// Joining, step 1: the first 8 digits of the card. Built from the components in ui.js, like the login.
// Nothing is greyed out: Dalej always answers (how many digits are missing, or the result of the check).
// The check runs by itself once 8 digits are in. For the prototype the first digit picks the answer, as in the login:
// 1 a card we do not recognise, 2 a bank not in the programme yet, 3 a Mastercard of a kind outside the programme (we suggest ordering one that is in),
// 4 not a Mastercard, 6 a card the bank already put in the programme (no account yet: fill in the missing details), 5 and 7-9 take part.
import { $, $$, field, fieldMsg, bindMasked, fmtCard, fmtDate, buzz, busy, result, showResult, check as checkBox } from './ui.js';
import { REWARDS, CATS, CAT_IC } from './home.js';

const SHIELD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l7 2.9v5.2c0 4.4-2.9 8.1-7 9.5-4.1-1.4-7-5.1-7-9.5V6.1z"/><path d="M9.2 12.1l2 2 3.8-4"/></svg>';
const RULES = {
  1: ['Nie rozpoznajemy tej karty', 'Sprawdź pierwsze cyfry albo listę banków w programie.', 'card-q'],
  2: ['Ten bank nie bierze jeszcze udziału', 'Sprawdź listę banków w programie albo spróbuj karty z innego banku.', 'bank'],
  3: ['Ta karta nie zbiera punktów', () => `Nie każda karta Mastercard bierze udział w programie. Zamów ${bank().loc} kartę, która zbiera punkty, albo wpisz inną swoją kartę.`, 'card-off', 'order'],
  // generic, without naming the other network (Jarek, 09.12)
  4: ['To nie jest karta Mastercard', 'Program działa tylko z kartami Mastercard. Spróbuj innej karty.', 'excl'],
};

/* ---------- the bank the card belongs to and how joining goes there (Jarek, 09.12: an instruction per bank) ----------
   VeloBank: from our recording of its app (Figma As-is 5:258-5:339); the entry sits in the card's details. */
const BI = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const B_IC = { card: BI('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>'), star: BI('<path d="M12 4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.9l-4.6 2.4.9-5.2-3.8-3.6 5.2-.7z"/>'),
  doc: BI('<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.8 13l1.8 1.8 3.4-3.6"/>'), lock: BI('<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5M12 14.5v2"/>') };
export const BANKS = {
  velo: { name: 'VeloBank', loc: 'w VeloBanku', open: 'Otwieramy aplikację VeloBanku', cta: 'Otwórz aplikację VeloBanku', lead: 'W VeloBanku program nazywa się VeloChwile. Potwierdzisz go w czterech krokach.', steps: [
    ['card', 'Otwórz szczegóły karty Mastercard', 'W aplikacji VeloBanku'], ['star', 'Wybierz Program VeloChwile', 'Przy karcie, opcja Aktywuj'],
    ['doc', 'Zaakceptuj zgody i wybierz kartę', 'Regulamin i przekazanie danych do Mastercard'], ['lock', 'Potwierdź PIN-em', 'Tak samo jak przelew']] },
  generic: { name: 'Bank Przykładowy', loc: 'w swoim banku', open: 'Otwieramy aplikację banku', cta: 'Otwórz aplikację banku', lead: 'Dołączenie do programu potwierdzasz w swoim banku. To trzy krótkie kroki.', steps: [
    ['doc', 'Zaakceptujesz zgody programu', 'Regulamin i zgodę na naliczanie punktów'], ['card', 'Wybierzesz kartę', 'Punkty zbierasz za płatności tą kartą'], ['lock', 'Potwierdzisz PIN-em', 'Tak samo jak przelew']] },
};
const bankKey = () => (BANKS[localStorage.getItem('bc-join-bank')] ? localStorage.getItem('bc-join-bank') : 'velo');
const bank = () => BANKS[bankKey()];

export function initJoin({ sheet, next, toast }) {
  const pane = $('[data-step="1"]', sheet), body = $('.sheet__body', pane), btn = $('#bin-next', pane);
  if (!pane || !body || !btn) return;
  body.innerHTML = `<h1 class="sheet__title">Sprawdź swoją kartę</h1>
    <p class="sheet__lead">Wpisz 8 pierwszych cyfr karty. Po nich poznamy Twój bank.</p>
    ${field({ f: 'bin', label: 'Pierwsze 8 cyfr karty', kind: 'bin', name: 'bc-demo-bin' })}
    ${result()}
    <p class="hint hint--shield">${SHIELD}<span>Sprawdzamy tylko, czy karta bierze udział w programie. Pełnego numeru nie potrzebujemy.</span></p>`;
  btn.disabled = false;
  const fieldEl = $('.lg-field', body), inp = $('.lg-in', fieldEl), res = $('.lg-result', body);
  // focusing the field must not scroll the layers that stay put; only the pane may scroll
  const lockScroll = (el, keepY) => el.addEventListener('scroll', () => { if (el.scrollLeft) el.scrollLeft = 0; if (!keepY && el.scrollTop) el.scrollTop = 0; });
  [sheet, $('.panes', sheet), ...$$('.pane, .sheet__body', sheet)].forEach((el) => lockScroll(el, false));
  $$('.pane__scroll', sheet).forEach((el) => lockScroll(el, true));

  let S = { d: '', checked: '', ok: false, t: 0 };
  // a card of a kind outside the programme: offer to order one that is in, at the same bank
  const showRule = (r) => showResult(res, 'error', r[0], typeof r[1] === 'function' ? r[1]() : r[1], r[2],
    r[3] === 'order' ? { label: 'Zamów kartę w aplikacji banku', fn: () => toast && toast(bank().open, 'info') } : null);
  // the card's network shows as soon as the first digit is in: 4 is a Visa, 1 is unknown, the rest a Mastercard
  // no other network's name or mark: 1 and 4 show nothing, the rest the Mastercard mark
  const net = (d) => { fieldEl.classList.toggle('has-mark', !!d[0] && !'14'.includes(d[0])); };
  const clearState = () => { fieldMsg(fieldEl, ''); fieldEl.classList.remove('is-error', 'is-checking'); net(S.d); showResult(res); };
  function check(d, known) {
    clearTimeout(S.t); fieldEl.classList.add('is-checking'); showResult(res);
    S.t = setTimeout(() => {
      fieldEl.classList.remove('is-checking'); const fresh = !(known || S.known === d), r = fresh ? RULES[d[0]] : null; S.checked = d; S.ok = !r;
      S.factory = fresh && d[0] === '6';
      if (S.factory) { showResult(res, 'ok', 'Ta karta już zbiera punkty', `${bank().name} dodał ją do programu. Uzupełnij tylko kilka danych.`); buzz(12); return; }
      if (r) { fieldEl.classList.add('is-error'); showRule(r); buzz(20); }
      else { showResult(res, 'ok', known || S.known === d ? 'Tą kartą dołączysz do programu' : 'Twoja karta bierze udział w programie', `${bank().name} · Mastercard Debit`); buzz(12); }
    }, 800);
  }
  bindMasked(inp, 8, fmtCard, (d) => { S.d = d; S.ok = false; S.checked = ''; S.factory = false; clearTimeout(S.t); clearState(); if (d.length === 8) { inp.blur(); check(d); } });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); btn.click(); } });
  btn.addEventListener('click', () => {
    const d = S.d;
    if (S.ok) { sheet.dataset.j2 = S.factory ? 'data' : 'bank'; return next(); }
    if (!d.length) { fieldMsg(fieldEl, 'Wpisz 8 pierwszych cyfr karty.'); buzz(20); return inp.focus(); }
    if (d.length < 8) { const n = 8 - d.length; fieldMsg(fieldEl, `Brakuje jeszcze ${n === 1 ? 'jednej cyfry' : `${n} cyfr`}.`); buzz(20); return inp.focus(); }
    if (S.checked !== d) return check(d);
    const r = RULES[d[0]]; if (r) { showRule(r); buzz(20); }   // the answer is there already: it nudges again
  });
  // from the login's "Dołącz tą kartą": the card the person already typed comes along and is checked at once
  // (it is a Mastercard the login knew, so the check says it can join, whatever its first digit)
  sheet._prefill = (d8) => { if (!/^\d{8}$/.test(d8)) return; inp.value = fmtCard(d8); S.d = d8; S.known = d8; inp._ghost && inp._ghost(); clearState(); check(d8, true); };
  function reset() { clearTimeout(S.t); S = { d: '', checked: '', ok: false, t: 0 }; inp.value = ''; clearState(); inp._ghost && inp._ghost(); }
  new MutationObserver(() => { if (!sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
}

/* ---------- Step 2 (the bank confirms) and step 3 (what you collect for: categories, several goals) ---------- */
const TICK = '<svg class="t" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>', PLUS = '<svg class="p" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
const ROT = [-16, 12, -8, 18, -22, 6, -12, 20, -4];
const plGoals = (n) => (n === 1 ? 'cel' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'cele' : 'celów');
export function initJoinRest({ sheet, go, toast, finish }) {
  const bankGo = $('#bank-go', sheet), chips = $('#cat-chips', sheet), grid = $('#goal-grid', sheet), goBtn = $('#goal-go', sheet), msg = $('#goal-msg', sheet);
  if (!bankGo || !chips || !grid || !goBtn) return;
  /* step 2 has two faces: the bank's steps, or for a card the bank already put in the programme, the details the app is missing */
  const pane2 = bankGo.closest('.pane'), body2 = $('.sheet__body', pane2), foot2 = $('.sheet__foot', pane2);
  const wrapB = document.createElement('div'); wrapB.className = 'j2-bank'; while (body2.firstChild) wrapB.append(body2.firstChild); body2.append(wrapB);
  body2.insertAdjacentHTML('beforeend', `<div class="j2-data"><h1 class="sheet__title">Uzupełnij dane</h1><p class="sheet__lead" data-j2-lead></p>
    ${field({ f: 'jmail', label: 'E-mail', kind: 'email', name: 'bc-demo-jmail' })}${field({ f: 'jdate', label: 'Data urodzenia', kind: 'date', name: 'bc-demo-jdate' })}
    ${checkBox({ name: 'jrules', html: 'Akceptuję <u>regulamin aplikacji</u> Bezcenne Chwile' })}</div>`);
  foot2.insertAdjacentHTML('afterbegin', '<button class="btn btn--dark" type="button" id="data-go">Załóż konto</button>');
  const dataGo = $('#data-go', foot2), fMail = $('[data-f="jmail"]', body2), fDate = $('[data-f="jdate"]', body2), fRules = $('[data-f="jrules"]', body2);
  const iMail = $('.lg-in', fMail), iDate = $('.lg-in', fDate), iRules = $('input', fRules);
  const J = { email: '', date: '' };
  iMail.addEventListener('input', () => { J.email = iMail.value.trim(); fieldMsg(fMail, ''); });
  bindMasked(iDate, 8, fmtDate, (d) => { J.date = d; fieldMsg(fDate, ''); });
  iRules.addEventListener('change', () => fieldMsg(fRules, ''));
  const mailErr = (m) => (!m ? 'Wpisz adres e-mail.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? '' : 'To nie wygląda na adres e-mail. Sprawdź, czy ma @ i domenę.');
  const dateErr = (d) => { if (!d) return 'Wpisz datę urodzenia.'; if (d.length < 8) return 'Wpisz pełną datę: dzień, miesiąc i rok.';
    const dd = +d.slice(0, 2), mm = +d.slice(2, 4), yy = +d.slice(4), dt = new Date(yy, mm - 1, dd);
    if (yy < 1900 || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return 'Taka data nie istnieje. Sprawdź dzień i miesiąc.'; if (dt > new Date()) return 'Data urodzenia nie może być z przyszłości.'; return ''; };
  // nothing greyed out: the button says what is missing
  dataGo.addEventListener('click', () => { let bad = false;
    const em = mailErr(J.email); if (em) { fieldMsg(fMail, em); bad = true; }
    const de = dateErr(J.date); if (de) { fieldMsg(fDate, de); bad = true; }
    if (!iRules.checked) { fieldMsg(fRules, 'Zaznacz zgodę na regulamin, żeby założyć konto.'); bad = true; }
    if (bad) { buzz(20); return; }
    document.activeElement && document.activeElement.blur(); busy(dataGo, true);
    setTimeout(() => { busy(dataGo, false); go(3); setTimeout(() => showResult(act, 'ok', 'Konto gotowe', 'Zostało już tylko wybrać, na co zbierasz.'), 380); }, 900); });
  const resetData = () => { J.email = ''; J.date = ''; iMail.value = ''; iDate.value = ''; iDate._ghost && iDate._ghost(); iRules.checked = false; [fMail, fDate, fRules].forEach((f) => fieldMsg(f, '')); sheet.dataset.j2 = 'bank'; };
  new MutationObserver(() => { if (sheet.hidden) resetData(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] }); resetData();

  // step 2 follows the bank: its name in the hand-off and its own short steps
  const list2 = $('.bank-list', pane2), lead2 = $('.sheet__lead', pane2), name2 = $$('.handoff2__app small', pane2)[1];
  function renderBank() { const b = bank(); if (name2) name2.textContent = b.name; const jl = $('[data-j2-lead]', body2); if (jl) jl.textContent = `${b.name} dodał Twoją kartę do programu. Załóż konto w aplikacji, żeby widzieć punkty i wybierać nagrody.`; if (!bankGo.classList.contains('is-busy')) $('.btn__label', bankGo).textContent = b.cta; if (lead2) lead2.textContent = b.lead;
    if (list2) { list2.setAttribute('aria-label', `W aplikacji ${b.name}`); list2.innerHTML = b.steps.map(([ic, t, s]) => `<li><span class="bank-list__ic">${B_IC[ic]}</span><span><b>${t}</b><small>${s}</small></span></li>`).join(''); } }
  addEventListener('bc-join-bank', renderBank); renderBank();
  const body3 = grid.parentElement;
  body3.insertAdjacentHTML('afterbegin', result().replace('class="lg-result"', 'class="lg-result lg-result--x"'));
  const act = body3.firstElementChild;
  $('.lg-result__in', act).insertAdjacentHTML('beforeend', '<button class="lg-result__x" type="button" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>');
  $('.lg-result__x', act).addEventListener('click', () => showResult(act));
  // the filters stick to the top while the rewards scroll under them
  const bar = document.createElement('div'); bar.className = 'cat-bar'; chips.before(bar); bar.append(chips);
  bankGo.addEventListener('click', () => {
    const l = $('.btn__label', bankGo); busy(bankGo, true); l.textContent = 'Czekamy na potwierdzenie z banku';
    setTimeout(() => { busy(bankGo, false); l.textContent = bank().cta; go(3);
      setTimeout(() => showResult(act, 'ok', 'Program aktywny', 'Zostało już tylko wybrać, na co zbierasz.'), 380); }, 1600);
  });
  const ALL = 'Wszystkie'; let cat = ALL; const picked = new Set();
  chips.innerHTML = [ALL, ...CATS].map((c) => `<button class="cat-chip" type="button" role="tab" data-cat="${c}">${CAT_IC[c] ? `<span class="cat-chip__ic">${CAT_IC[c]}</span>` : ''}${c}<i class="cat-chip__n"></i></button>`).join('');
  const tile = (r) => `<button class="gt${picked.has(r.id) ? ' is-selected' : ''}" type="button" aria-pressed="${picked.has(r.id)}" data-id="${r.id}" data-cat="${r.cat}" style="--rot:${ROT[REWARDS.indexOf(r) % ROT.length]}deg">`
    // + and the tick sit on the photo; the points are a badge above the name (Jarek, 09.12)
    + `<span class="gt__img">${r.img ? `<img src="${r.img}" alt="" loading="lazy">` : `<span class="gt__ic">${CAT_IC[r.cat]}</span>`}<span class="gt__add">${PLUS}${TICK}</span></span>`
    + `<span class="gt__pts"><b>${r.pts.toLocaleString('pl-PL')}</b> pkt</span><b class="gt__name">${r.name}</b><small>${r.desc || r.cat}</small></button>`;
  const renderGrid = () => { grid.classList.remove('is-in'); grid.innerHTML = REWARDS.filter((r) => cat === ALL || r.cat === cat).map(tile).join(''); void grid.offsetWidth; grid.classList.add('is-in'); };
  const setCat = (c) => { cat = c; $$('.cat-chip', chips).forEach((x) => { const on = x.dataset.cat === c; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', String(on)); }); renderGrid(); };
  function sync() {
    const n = picked.size; goBtn.textContent = !n ? 'Wybierz cel' : n === 1 ? 'Zbieram na ten cel' : `Zbieram na ${n} ${plGoals(n)}`;
    // the count grows the chip smoothly (never jumps), and pops when it changes
    $$('.cat-chip', chips).forEach((c) => { const el = $('.cat-chip__n', c), k = c.dataset.cat === ALL ? 0 : REWARDS.filter((r) => r.cat === c.dataset.cat && picked.has(r.id)).length;
      if (k && el.textContent !== String(k)) { el.textContent = k; el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
      c.classList.toggle('has-n', !!k); });
    if (n) msg.classList.remove('is-on');
  }
  chips.addEventListener('click', (e) => { const c = e.target.closest('.cat-chip'); if (!c) return; setCat(c.dataset.cat); chips.scrollTo({ left: Math.max(0, c.offsetLeft - chips.clientWidth / 2 + c.offsetWidth / 2), behavior: 'smooth' }); });
  grid.addEventListener('click', (e) => { const t = e.target.closest('.gt'); if (!t) return; const id = t.dataset.id;
    if (picked.has(id)) picked.delete(id); else picked.add(id);
    t.classList.toggle('is-selected', picked.has(id)); t.setAttribute('aria-pressed', String(picked.has(id))); buzz(8); sync(); });
  // nothing greyed out: with no goal the button says what is missing
  goBtn.addEventListener('click', () => {
    if (!picked.size) { msg.textContent = 'Wybierz co najmniej jeden cel. Możesz też kilka.'; msg.classList.remove('is-on'); void msg.offsetWidth; msg.classList.add('is-on'); buzz(20); return; }
    finish(REWARDS.filter((r) => picked.has(r.id)).map((r) => ({ ...r, have: 0 })));
  });
  function reset() { picked.clear(); chips.scrollLeft = 0; setCat(ALL); sync(); msg.classList.remove('is-on'); showResult(act); const sc = grid.closest('.pane__scroll'); if (sc) sc.scrollTop = 0; }
  new MutationObserver(() => { if (sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
}
