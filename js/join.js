// Joining, step 1: the first 8 digits of the card. Built from the components in ui.js, like the login.
// Nothing is greyed out: Dalej always answers (how many digits are missing, or the result of the check).
// The check runs by itself once 8 digits are in. For the prototype the first digit picks the answer, as in the login:
// 1 a card we do not recognise, 2 a bank not in the programme yet, 3 a Mastercard of a kind outside the programme (we suggest ordering one that is in),
// 4 not a Mastercard, 6 a card the bank already put in the programme (no account yet: fill in the missing details), 5 and 7-9 take part.
import { $, $$, field, fieldMsg, bindMasked, fmtCard, fmtDate, buzz, busy, result, showResult, check as checkBox, dragScroll, dragSheet, note, bindNote } from './ui.js';
import { REWARDS, CATS, CAT_IC } from './home.js';

const SHIELD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l7 2.9v5.2c0 4.4-2.9 8.1-7 9.5-4.1-1.4-7-5.1-7-9.5V6.1z"/><path d="M9.2 12.1l2 2 3.8-4"/></svg>';
const RULES = {
  1: ['Nie rozpoznajemy tej karty', 'Sprawdź pierwsze cyfry albo listę banków w programie.', 'card-q'],
  2: ['Ten bank nie bierze jeszcze udziału', 'Sprawdź listę banków w programie albo spróbuj karty z innego banku.', 'bank'],
  3: ['Ta karta nie jest w programie', () => `Załóż ${bank().loc} kartę, która zbiera punkty.`, 'card-off', 'order'],
  // generic, without naming the other network (Jarek, 09.12)
  4: ['To nie jest karta Mastercard', 'Program działa tylko z kartami Mastercard. Spróbuj innej karty.', 'excl'],
};

/* ---------- the bank the card belongs to and how joining goes there (Jarek, 09.12: an instruction per bank) ----------
   VeloBank: from our recording of its app (Figma As-is 5:258-5:339); the entry sits in the card's details. */
const BI = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const B_IC = { card: BI('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>'), star: BI('<path d="M12 4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.9l-4.6 2.4.9-5.2-3.8-3.6 5.2-.7z"/>'),
  doc: BI('<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.8 13l1.8 1.8 3.4-3.6"/>'), lock: BI('<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5M12 14.5v2"/>') };
export const BANKS = {
  velo: { name: 'VeloBank', loc: 'w VeloBanku', open: 'Otwieramy aplikację VeloBanku', cta: 'Otwórz aplikację VeloBanku', lead: 'W VeloBanku program nazywa się VeloChwile. Potwierdzisz go w trzech krokach.', logo: 'assets/banks/velobank.svg', steps: [
    ['card', 'Otwórz szczegóły karty Mastercard', 'W aplikacji VeloBanku'], ['star', 'Wybierz Program VeloChwile', 'Przy karcie, opcja Aktywuj'],
    ['lock', 'Zaakceptuj zgody i potwierdź PIN-em', 'Wybierz kartę, a PIN wpisz jak przy przelewie']] },
  generic: { name: 'Bank Przykładowy', loc: 'w swoim banku', open: 'Otwieramy aplikację banku', cta: 'Otwórz aplikację banku', lead: 'Dołączenie do programu potwierdzasz w swoim banku. To trzy krótkie kroki.', steps: [
    ['doc', 'Zaakceptujesz zgody programu', 'Regulamin i zgodę na naliczanie punktów'], ['card', 'Wybierzesz kartę', 'Punkty zbierasz za płatności tą kartą'], ['lock', 'Potwierdzisz PIN-em', 'Tak samo jak przelew']] },
};
const flow = () => (localStorage.getItem('bc-join-flow') === 'theirs' ? 'theirs' : 'ours');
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
  const showRule = (r) => showResult(res, r[3] === 'order' ? 'info' : 'error', r[0], typeof r[1] === 'function' ? r[1]() : r[1], r[2],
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
      if (S.factory) { showResult(res, 'ok', 'Ta karta już zbiera punkty', `${bank().name} dodał ją do programu. Potwierdź ją w aplikacji banku i zaloguj się.`); buzz(12); return; }
      if (r) { if (r[3] !== 'order') fieldEl.classList.add('is-error'); showRule(r); buzz(20); }
      else { showResult(res, 'ok', known || S.known === d ? 'Tą kartą dołączysz do programu' : 'Twoja karta bierze udział w programie', `${bank().name} · Mastercard Debit`); buzz(12); }
    }, 800);
  }
  bindMasked(inp, 8, fmtCard, (d) => { S.d = d; S.ok = false; S.checked = ''; S.factory = false; clearTimeout(S.t); clearState(); if (d.length === 8) { inp.blur(); check(d); } });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); btn.click(); } });
  btn.addEventListener('click', () => {
    const d = S.d;
    if (S.ok) { sheet.dataset.j2 = 'bank'; sheet.dataset.factory = S.factory ? '1' : ''; sheet.dataset.banked = ''; sheet.dispatchEvent(new Event('bc-banked')); return next(); }
    if (!d.length) { fieldMsg(fieldEl, 'Wpisz 8 pierwszych cyfr karty.'); buzz(20); return inp.focus(); }
    if (d.length < 8) { const n = 8 - d.length; fieldMsg(fieldEl, `Brakuje jeszcze ${n === 1 ? 'jednej cyfry' : `${n} cyfr`}.`); buzz(20); return inp.focus(); }
    if (S.checked !== d) return check(d);
    const r = RULES[d[0]]; if (r) { showRule(r); buzz(20); }   // the answer is there already: it nudges again
  });
  // from the login's "Dołącz tą kartą": the card the person already typed comes along and is checked at once
  // (it is a Mastercard the login knew, so the check says it can join, whatever its first digit)
  sheet._prefill = (d8) => { if (!/^\d{8}$/.test(d8)) return; inp.value = fmtCard(d8); S.d = d8; S.known = d8; inp._ghost && inp._ghost(); clearState(); check(d8, true); };
  // states to play from the desktop panel: each answer of the card check (the first digit decides), too few digits, empty
  const SAMPLE = { ok: '55556666', factory: '66667777', type: '33334444', bank: '22223333', unknown: '11112222', notmc: '44445555', short: '5123' };
  sheet._state1 = (k) => { reset(); if (k === 'empty') return btn.click(); const d = SAMPLE[k]; if (!d) return;
    inp.value = fmtCard(d); inp.dispatchEvent(new Event('input', { bubbles: true })); if (k === 'short') setTimeout(() => btn.click(), 150); };
  function reset() { clearTimeout(S.t); S = { d: '', checked: '', ok: false, t: 0 }; inp.value = ''; clearState(); inp._ghost && inp._ghost(); }
  new MutationObserver(() => { if (!sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
}

/* ---------- Step 2 (the bank confirms) and step 3 (what you collect for: categories, several goals) ---------- */
const TICK = '<svg class="t" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>', PLUS = '<svg class="p" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
const ROT = [-16, 12, -8, 18, -22, 6, -12, 20, -4];
const plGoals = (n) => (n === 1 ? 'cel' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'cele' : 'celów');
export function initJoinRest({ sheet, go, toast, finish, toLogin }) {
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
    setTimeout(() => { busy(dataGo, false); if (flow() === 'theirs') return go(5); go(3); setTimeout(() => showResult(act, 'ok', 'Konto gotowe', 'Zostało już tylko wybrać, na co zbierasz.'), 380); }, 900); });
  const resetData = () => { J.email = ''; J.date = ''; iMail.value = ''; iDate.value = ''; iDate._ghost && iDate._ghost(); iRules.checked = false; [fMail, fDate, fRules].forEach((f) => fieldMsg(f, '')); sheet.dataset.j2 = 'bank'; };
  new MutationObserver(() => { if (sheet.hidden) resetData(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] }); resetData();
  sheet._stateData = (k) => { resetData(); sheet.dataset.j2 = 'data';
    if (k === 'bad') { iMail.value = 'anna@'; iMail.dispatchEvent(new Event('input', { bubbles: true })); iDate.value = fmtDate('31021990'); iDate.dispatchEvent(new Event('input', { bubbles: true })); }
    setTimeout(() => dataGo.click(), 200); };

  // step 2 follows the bank: its name in the hand-off and its own short steps
  const list2 = $('.bank-list', pane2), lead2 = $('.sheet__lead', pane2), name2 = $$('.handoff2__app small', pane2)[1];
  // the bank's own sign in the hand-off (VeloBank: its logo's square sign, file from Jarek 09.12)
  const bankIc = $('.handoff2__ic--bank', pane2), bankIcOrig = bankIc ? bankIc.innerHTML : '';
  function renderBank() { const b = bank(); if (name2) name2.textContent = b.name;
    if (bankIc) { bankIc.classList.toggle('has-logo', !!b.logo); bankIc.innerHTML = b.logo ? `<img class="bank-logo" src="${b.logo}" alt="">` : bankIcOrig; } const jl = $('[data-j2-lead]', body2); if (jl) jl.textContent = `${b.name} dodał Twoją kartę do programu. Załóż konto w aplikacji, żeby widzieć punkty i wybierać nagrody.`; if (!bankGo.classList.contains('is-busy')) $('.btn__label', bankGo).textContent = b.cta; if (lead2) lead2.textContent = b.lead;
    if (list2) { list2.setAttribute('aria-label', `W aplikacji ${b.name}`); list2.innerHTML = b.steps.map(([ic, t, s]) => `<li><span class="bank-list__ic">${B_IC[ic]}</span><span><b>${t}</b><small>${s}</small></span></li>`).join(''); } }
  addEventListener('bc-join-bank', renderBank); renderBank();
  const body3 = grid.parentElement;
  body3.insertAdjacentHTML('afterbegin', result().replace('class="lg-result"', 'class="lg-result lg-result--x"'));
  const act = body3.firstElementChild;
  sheet._joined = () => setTimeout(() => showResult(act, 'ok', 'Program aktywny', 'Zostało już tylko wybrać, na co zbierasz.'), 380);
  $('.lg-result__in', act).insertAdjacentHTML('beforeend', '<button class="lg-result__x" type="button" aria-label="Zamknij"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>');
  $('.lg-result__x', act).addEventListener('click', () => showResult(act));
  // the filters stick to the top while the rewards scroll under them
  const bar = document.createElement('div'); bar.className = 'cat-bar'; chips.before(bar); bar.append(chips); dragScroll(chips);
  // "Otwórz aplikację banku" opens the bank's app, drawn as a skeleton: the bank's side, which we only narrate (Jarek, 11.12).
  // A tap brings the person back; over this screen the app waits for the bank's answer, then goes on to the rewards.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bankApp(back, { mail = false } = {}) { const b = bank(), el = document.createElement('div'); el.className = 'bankapp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `Aplikacja: ${b.name}`);
    const row = '<span class="bankapp__row"><i class="sk sk--circle"></i><span><i class="sk sk--line" style="width:72%"></i><i class="sk sk--line sk--thin" style="width:46%"></i></span></span>';
    el.innerHTML = `<button type="button" class="bankapp__back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>Bezcenne Chwile</button>`
      + `<div class="bankapp__top">${b.logo ? `<img src="${b.logo}" alt="${b.name}">` : `<b>${b.name}</b>`}<i class="sk sk--circle"></i></div>`
      + `<i class="sk sk--line" style="width:48%"></i><i class="sk sk--card"><span class="bankapp__ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-8.5"/></svg></span></i><i class="sk sk--line" style="width:36%;margin-top:22px"></i>${row}${row}${row}<i class="sk sk--btn"></i>`;
    sheet.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-on')));
    let done = false, mailed = false, nt = null;
    if (mail) { el.insertAdjacentHTML('beforeend', note()); nt = bindNote($('.ios-note', el), { onTap: () => leave() }); }
    const leave = () => { if (done) return; done = true; el.classList.remove('is-on'); el.classList.add('is-out'); setTimeout(() => { el.remove(); back(); }, calm ? 0 : 300); };
    el.addEventListener('click', (e) => { if (e.target.closest('.ios-note')) return;
      if (mail && !e.target.closest('.bankapp__back') && !mailed) { mailed = true; el.classList.add('is-done'); buzz(12);
        setTimeout(() => { if (!done) nt.show('Twoja karta jest już w programie. Dokończ aktywację konta w aplikacji Bezcenne Chwile.', 0); }, calm ? 0 : 900); return; }
      leave(); }); }
  function waitBank(then) { const b = bank(), w = document.createElement('div'), h = $('.handoff2', sheet); w.className = 'bankwait'; w.setAttribute('role', 'status');
    w.innerHTML = `<div class="bankwait__card">${h ? h.outerHTML : ''}<b>Czekamy na potwierdzenie</b><small>${b.name} potwierdza Twoje dołączenie do programu.</small></div>`;
    sheet.append(w); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('is-on')));
    setTimeout(() => { then(); w.classList.remove('is-on'); setTimeout(() => w.remove(), 320); }, 2000); }
  bankGo.addEventListener('click', () => { if (bankGo.classList.contains('is-busy')) return;
    const l = $('.btn__label', bankGo); busy(bankGo, true); l.textContent = 'Czekamy na potwierdzenie z banku';
    // after the bank (Jarek, 11.12): the activation e-mail comes as a notification and brings the person back to this same screen;
    // "Zaloguj się" under the bank button then opens the card login (code, password, Face ID / PIN, rewards). No "waiting" card.
    // Both flows work this way (Jarek, 11.12); after the login, today's flow (Obecna) goes on to its own steps.
    bankApp(() => { busy(bankGo, false); l.textContent = bank().cta; if (toLogin) { sheet.dataset.banked = '1'; showBankLogin(true); } }, { mail: !!toLogin });
  });
  // the screen looks the same before and after the bank: two buttons, the bank's app and the login (ours only)
  const bankLogin = $('#bank-login', sheet), syncBankLogin = () => { if (bankLogin) bankLogin.hidden = !toLogin || sheet.dataset.banked !== '1'; };
  // it grows into place (nothing pops in): height and opacity from nothing, the bank button above slides up to make room
  function showBankLogin(animate) { if (!bankLogin || !bankLogin.hidden) return; bankLogin.hidden = false;
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const h = bankLogin.offsetHeight, gap = parseFloat(getComputedStyle(bankLogin.parentElement).rowGap) || 0;
    bankLogin.animate([{ height: '0px', marginTop: `${-gap}px`, opacity: 0, transform: 'translateY(10px)' }, { height: `${h}px`, marginTop: '0px', opacity: 1, transform: 'none' }],
      { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }); }
  sheet.addEventListener('bc-banked', syncBankLogin);
  if (bankLogin) bankLogin.addEventListener('click', () => toLogin && toLogin());
  addEventListener('bc-join-flow', syncBankLogin); syncBankLogin();
  const ALL = 'Wszystkie'; let cat = ALL; const picked = new Set();
  chips.innerHTML = [ALL, ...CATS].map((c) => `<button class="cat-chip" type="button" role="tab" data-cat="${c}">${CAT_IC[c] ? `<span class="cat-chip__ic">${CAT_IC[c]}</span>` : ''}${c}<i class="cat-chip__n"></i></button>`).join('');
  const tile = (r) => `<button class="gt${picked.has(r.id) ? ' is-selected' : ''}" type="button" aria-pressed="${picked.has(r.id)}" data-id="${r.id}" data-cat="${r.cat}" style="--rot:${ROT[REWARDS.indexOf(r) % ROT.length]}deg">`
    // + and the tick sit on the photo; the points are a badge above the name (Jarek, 09.12)
    + `<span class="gt__img">${r.img ? `<img src="${r.img}" alt="" loading="lazy">` : `<span class="gt__ic">${CAT_IC[r.cat]}</span>`}<span class="gt__add">${PLUS}${TICK}</span></span>`
    + `<span class="gt__pts"><b>${r.pts.toLocaleString('pl-PL')}</b> pkt</span><b class="gt__name">${r.name}</b><small>${r.desc || r.cat}</small></button>`;
  /* sort and filter in a bottom sheet (Jarek, 09.12): the order and how many points; the button counts what is left */
  const SORTS = [['rec', 'Polecane'], ['asc', 'Od najtańszych'], ['desc', 'Od najdroższych']];
  const RANGES = [['all', 'Wszystkie', 0, Infinity], ['s', 'Do 1 000', 0, 1000], ['m', '1 000–3 000', 1001, 3000], ['l', 'Powyżej 3 000', 3001, Infinity]];
  let F = { sort: 'rec', pts: 'all' }, D = { ...F };
  const pick = (f, c) => { const r = RANGES.find((x) => x[0] === f.pts); let l = REWARDS.filter((x) => (c === ALL || x.cat === c) && x.pts >= r[2] && x.pts <= r[3]);
    if (f.sort !== 'rec') l = l.slice().sort((x, y) => (f.sort === 'asc' ? x.pts - y.pts : y.pts - x.pts)); return l; };
  sheet.insertAdjacentHTML('beforeend', `<div class="lg-sheet j-sheet" aria-hidden="true" role="dialog" aria-label="Sortuj i filtruj"><div class="lg-sheet__scrim"></div><div class="lg-sheet__in lg-dragpanel"><div class="lg-wheel__grab"></div>
    <h2 class="j-sheet__t">Sortuj i filtruj</h2>
    <div class="j-sheet__g"><p class="j-sheet__h">Kolejność</p><div class="j-sorts">${SORTS.map(([v, l]) => `<button type="button" class="j-sort" data-sort="${v}"><span>${l}</span><i></i></button>`).join('')}</div></div>
    <div class="j-sheet__g"><p class="j-sheet__h">Ile punktów</p><div class="j-ranges">${RANGES.map(([v, l]) => `<button type="button" class="j-range" data-pts="${v}">${l}</button>`).join('')}</div></div>
    <div class="j-sheet__foot"><button type="button" class="btn btn--secondary" data-j="clear">Wyczyść</button><button type="button" class="btn btn--dark" data-j="apply">Pokaż</button></div></div></div>`);
  const jsh = sheet.lastElementChild, jpanel = $('.lg-sheet__in', jsh), fbtn = $('.j-filter', sheet);
  const plural = (n) => (n === 1 ? 'nagrodę' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'nagrody' : 'nagród');
  function syncSheet() { $$('.j-sort', jsh).forEach((b) => b.classList.toggle('is-on', b.dataset.sort === D.sort)); $$('.j-range', jsh).forEach((b) => b.classList.toggle('is-on', b.dataset.pts === D.pts));
    const n = pick(D, cat).length; $('[data-j="apply"]', jsh).textContent = n ? `Pokaż ${n} ${plural(n)}` : 'Brak nagród'; }
  const openSheet = () => { D = { ...F }; syncSheet(); jsh.classList.add('is-open'); jsh.setAttribute('aria-hidden', 'false'); };
  const closeSheet = () => { jsh.classList.remove('is-open'); jsh.setAttribute('aria-hidden', 'true'); };
  if (fbtn) fbtn.addEventListener('click', openSheet);
  $('.lg-sheet__scrim', jsh).addEventListener('click', closeSheet); dragSheet(jsh, jpanel, closeSheet);
  jsh.addEventListener('pointerdown', (e) => e.stopPropagation());
  jsh.addEventListener('click', (e) => { const so = e.target.closest('[data-sort]'), ra = e.target.closest('[data-pts]'), j = e.target.closest('[data-j]');
    if (so) { D.sort = so.dataset.sort; syncSheet(); buzz(6); } else if (ra) { D.pts = ra.dataset.pts; syncSheet(); buzz(6); }
    else if (j && j.dataset.j === 'clear') { D = { sort: 'rec', pts: 'all' }; syncSheet(); }
    else if (j && j.dataset.j === 'apply') { F = { ...D }; if (fbtn) fbtn.classList.toggle('is-set', F.sort !== 'rec' || F.pts !== 'all'); renderGrid(); closeSheet(); } });
  const renderGrid = () => { grid.classList.remove('is-in'); const l = pick(F, cat); grid.innerHTML = l.length ? l.map(tile).join('') : '<div class="w3-empty j-empty"><b>Brak nagród w tym zakresie</b><span>Zmień filtr punktów.</span></div>'; void grid.offsetWidth; grid.classList.add('is-in'); };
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
  sheet._state3 = (k) => { reset(); if (k === 'none') return setTimeout(() => goBtn.click(), 150); if (k === 'filter') return setTimeout(openSheet, 150);
    ['kino2d', 'nocleg'].forEach((id) => picked.add(id)); renderGrid(); sync(); };
  function reset() { F = { sort: 'rec', pts: 'all' }; if (fbtn) fbtn.classList.remove('is-set'); closeSheet(); picked.clear(); chips.scrollLeft = 0; setCat(ALL); sync(); msg.classList.remove('is-on'); showResult(act); const sc = grid.closest('.pane__scroll'); if (sc) sc.scrollTop = 0; }
  new MutationObserver(() => { if (sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
}

/* ---------- the current app's welcome, in our style (Jarek, 09.12: to compare with ours) ----------
   Steps 1-2 from the As-is map (Figma 4:180, 4:204); step 3 from their recording: the catalogue grid and the reward page.
   Their copy kept; the look is ours. */
const WI = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const PASSIONS = [
  ['Film i kultura', 'Kino', CAT_IC.Kino], ['Podróże', 'Podróże', CAT_IC['Podróże']], ['Zakupy', 'Vouchery', WI('<path d="M5.5 8h13l-1 12h-11z"/><path d="M9 8a3 3 0 0 1 6 0"/>')],
  ['Gaming', 'Gaming', CAT_IC.Gaming], ['Kulinaria', '', WI('<path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M16.5 21V3c-2 1-3 3.5-3 7 0 1.7 1 3 3 3"/>')],
  ['Moda', '', WI('<path d="M12 6a1.8 1.8 0 1 0-1.8-1.8M12 6v1.5L3.5 14a1.3 1.3 0 0 0 .8 2.3h15.4a1.3 1.3 0 0 0 .8-2.3L12 7.5"/>')],
  ['Sport', '', WI('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6 6c3 2.5 3 9.5 0 12M18 6c-3 2.5-3 9.5 0 12"/>')],
  ['Rozrywka', 'Audiobooki', WI('<path d="M12 4l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 15.9l-4.6 2.4.9-5.2-3.8-3.6 5.2-.7z"/>')],
  ['Uroda', '', WI('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>')],
];
export function initWelcome({ sheet, go, finish }) {
  const w1 = $('#w1', sheet), w2 = $('#w2', sheet), w3 = $('#w3', sheet); if (!w1 || !w2 || !w3) return;
  w1.innerHTML = `<h1 class="sheet__title">Jak zbierać punkty?</h1>
    <ol class="bank-list w1-list">
      <li><span class="bank-list__ic">${B_IC.card}</span><span><b>Płać kartą Mastercard u Partnerów</b><small>5 zł = 2 do 8 punktów</small></span></li>
      <li><span class="bank-list__ic">${WI('<rect x="4" y="9" width="16" height="11" rx="1.8"/><path d="M3 9h18v-2.2A1.8 1.8 0 0 0 19.2 5H4.8A1.8 1.8 0 0 0 3 6.8zM12 5v15"/>')}</span><span><b>Wymieniaj punkty na nagrody</b></span></li>
      <li><span class="bank-list__ic">${B_IC.star}</span><span><b>Dodatkowe korzyści</b><small>Oferty specjalne i Strefa Premium</small></span></li>
    </ol>`;
  $('#w1-go', sheet).addEventListener('click', () => go(6));
  // step 2: one passion only, as in the current app
  let passion = -1;
  w2.innerHTML = `<h1 class="sheet__title">Co Cię interesuje?</h1><p class="sheet__lead">Możesz zaznaczyć tylko jedną pasję.</p>
    <div class="w2-grid" role="radiogroup" aria-label="Pasje">${PASSIONS.map(([n, , ic], i) => `<button type="button" class="w2-opt" role="radio" aria-checked="false" data-i="${i}"><span class="w2-opt__ic">${ic}</span><b>${n}</b></button>`).join('')}</div>`;
  const w2msg = $('#w2-msg', sheet);
  w2.addEventListener('click', (e) => { const b = e.target.closest('.w2-opt'); if (!b) return; passion = +b.dataset.i;
    $$('.w2-opt', w2).forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); }); w2msg.classList.remove('is-on'); buzz(8);
    // as in today's app (Jarek, 10.12): a tap on any passion moves straight on - there is no way to pick a second one
    clearTimeout(w2.__t); w2.__t = setTimeout(() => $('#w2-go', sheet).click(), 420); });
  { const f = $('#w2-go', sheet).closest('.sheet__foot'); if (f) f.classList.add('w2-nofoot'); }
  $('#w2-go', sheet).addEventListener('click', () => { if (passion < 0) { w2msg.textContent = 'Wybierz jedną pasję, żeby przejść dalej.'; w2msg.classList.remove('is-on'); void w2msg.offsetWidth; w2msg.classList.add('is-on'); buzz(20); return; } go(7); renderW3(); });
  // step 3 as the current app really has it (their recording, 09.12): the catalogue as a 2-column grid under the passion
  // chips, with tags, Sortuj and Filtruj; a tap opens the reward: 0% · Punkty, the description, "Zobacz inne nagrody", "Wybierz"
  let tab = 'all', open = null, asc = false;
  const fmtP = (n) => n.toLocaleString('pl-PL');
  const foot3 = $('#w3-go', sheet).closest('.sheet__foot');
  const list = () => { const l = tab === 'all' ? REWARDS.slice() : REWARDS.filter((r) => r.cat === PASSIONS[passion][1]); return asc ? l.sort((a, b) => a.pts - b.pts) : l; };
  const TAGS = `<div class="w3-tags"><span>${B_IC.star}Nowość</span><span>${WI('<path d="M4 17.5h16l1-9.5-5 4-4-6.5-4 6.5-5-4z"/>')}Premium</span><span>${WI('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>')}Oferta limitowana</span></div>`;
  const FILTER = `<div class="w3-filter" hidden><div class="w3-filter__in"><div class="w3-filter__head"><b>Filtruj</b><button type="button" data-w3="fclose" aria-label="Zamknij">${WI('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
    ${['Nowość', 'Premium', 'Oferta limitowana', 'Do odbioru', 'Wkrótce wygaśnie'].map((n, i) => checkBox({ name: `wf${i}`, html: n })).join('')}
    <div class="w3-filter__foot"><button type="button" class="lg-ghost lg-ghost--plain" data-w3="fclear">Wyczyść</button><button type="button" class="btn btn--dark" data-w3="fsave">Zapisz</button></div></div></div>`;
  function renderW3() {
    const p = PASSIONS[passion] || PASSIONS[0], items = list(), sc = w3.closest('.pane__scroll');
    foot3.hidden = !open;
    if (open) { const r = open;
      w3.innerHTML = `<article class="w3-detail"><span class="w3-card__img"><img src="${r.img}" alt=""></span>
        <div class="w3-detail__prog"><b>0%</b><span>Punkty:<b>0/${fmtP(r.pts)}</b></span></div><i class="w3-detail__bar"><em></em></i>
        <h1 class="w3-detail__name">${r.name}</h1><p class="w3-card__desc">${r.desc}. Szczegóły i warunki realizacji znajdziesz w opisie nagrody.</p></article>`;
      if (sc) sc.scrollTop = 0; return; }
    w3.innerHTML = `<h1 class="sheet__title">Wybierz nagrodę, na którą chcesz zbierać</h1>
      <div class="w3-chips"><button type="button" class="cat-chip${tab === 'all' ? ' is-on' : ''}" data-tab="all">Wszystkie</button><button type="button" class="cat-chip${tab === 'p' ? ' is-on' : ''}" data-tab="p"><span class="cat-chip__ic">${p[2]}</span>${p[0]}</button></div>
      <div class="w3-sec"><i></i><b>${tab === 'all' ? 'Wszystkie' : p[0]}</b></div>${TAGS}
      <div class="w3-tools"><button type="button" data-w3="sort">${WI('<path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3"/>')}${asc ? 'Od najtańszych' : 'Sortuj'}</button><button type="button" data-w3="filter">${WI('<path d="M4 6h16M7 12h10M10 18h4"/>')}Filtruj</button></div>
      ${items.length ? `<div class="w3-grid">${items.map((r) => `<button type="button" class="w3-tile" data-id="${r.id}"><span class="w3-tile__img"><img src="${r.img}" alt="" loading="lazy"></span><span class="w3-tile__pts">0/${fmtP(r.pts)} pkt</span><b>${r.name}</b></button>`).join('')}</div>`
        : '<div class="w3-empty"><b>Brak celów w wybranej pasji</b><span>Sprawdź inne pasje.</span></div>'}${FILTER}`;
  }
  w3.addEventListener('click', (e) => {
    const c = e.target.closest('[data-tab]'); if (c) { tab = c.dataset.tab === 'p' ? 'p' : 'all'; renderW3(); return; }
    const t = e.target.closest('.w3-tile'); if (t) { open = REWARDS.find((r) => r.id === t.dataset.id); renderW3(); return; }
    const a = e.target.closest('[data-w3]'); if (!a) return; const f = $('.w3-filter', w3);
    if (a.dataset.w3 === 'sort') { asc = !asc; renderW3(); }
    else if (a.dataset.w3 === 'filter') { f.hidden = false; requestAnimationFrame(() => f.classList.add('is-on')); }
    else if (a.dataset.w3 === 'fclear') $$('input', f).forEach((x) => (x.checked = false));
    else { f.classList.remove('is-on'); setTimeout(() => (f.hidden = true), 250); }
  });
  $('#w3-other', sheet).addEventListener('click', () => { open = null; renderW3(); });
  $('#w3-go', sheet).addEventListener('click', () => { if (open) finish([{ ...open, have: 0 }]); });
  const reset = () => { passion = -1; tab = 'all'; open = null; asc = false; $$('.w2-opt', w2).forEach((x) => { x.classList.remove('is-on'); x.setAttribute('aria-checked', 'false'); }); w2msg.classList.remove('is-on'); renderW3(); };
  new MutationObserver(() => { if (sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] }); reset();
}
