// Joining, step 1: the first 8 digits of the card. Built from the components in ui.js, like the login.
// Nothing is greyed out: Dalej always answers (how many digits are missing, or the result of the check).
// The check runs by itself once 8 digits are in. For the prototype the first digit picks the answer, as in the login:
// 4-9 take part, 1 is not a Mastercard, 2 is a bank not in the programme yet, 3 is a kind of card that does not collect points.
import { $, $$, field, fieldMsg, bindMasked, fmtCard, buzz, result, showResult } from './ui.js';

const SHIELD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l7 2.9v5.2c0 4.4-2.9 8.1-7 9.5-4.1-1.4-7-5.1-7-9.5V6.1z"/><path d="M9.2 12.1l2 2 3.8-4"/></svg>';
const RULES = {
  1: ['To nie jest karta Mastercard', 'W programie punkty zbierasz kartą Mastercard. Spróbuj innej karty.', 'card-q'],
  2: ['Ten bank nie bierze jeszcze udziału', 'Sprawdź listę banków w programie albo spróbuj karty z innego banku.', 'bank'],
  3: ['Ten rodzaj karty nie zbiera punktów', 'Spróbuj innej swojej karty Mastercard.', 'card-off'],
};

export function initJoin({ sheet, next }) {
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
  const clearState = () => { fieldMsg(fieldEl, ''); fieldEl.classList.remove('is-error', 'has-mark', 'is-checking'); showResult(res); };
  function check(d) {
    clearTimeout(S.t); fieldEl.classList.add('is-checking'); showResult(res);
    S.t = setTimeout(() => {
      fieldEl.classList.remove('is-checking'); const r = RULES[d[0]]; S.checked = d; S.ok = !r;
      if (r) { fieldEl.classList.add('is-error'); showResult(res, 'error', r[0], r[1], r[2]); buzz(20); }
      else { fieldEl.classList.add('has-mark'); showResult(res, 'ok', 'Twoja karta bierze udział w programie', 'Bank Przykładowy · Mastercard Debit'); buzz(12); }
    }, 800);
  }
  bindMasked(inp, 8, fmtCard, (d) => { S.d = d; S.ok = false; S.checked = ''; clearTimeout(S.t); clearState(); if (d.length === 8) { inp.blur(); check(d); } });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); btn.click(); } });
  btn.addEventListener('click', () => {
    const d = S.d;
    if (S.ok) return next();
    if (!d.length) { fieldMsg(fieldEl, 'Wpisz 8 pierwszych cyfr karty.'); buzz(20); return inp.focus(); }
    if (d.length < 8) { const n = 8 - d.length; fieldMsg(fieldEl, `Brakuje jeszcze ${n === 1 ? 'jednej cyfry' : `${n} cyfr`}.`); buzz(20); return inp.focus(); }
    if (S.checked !== d) return check(d);
    const r = RULES[d[0]]; if (r) { showResult(res, 'error', r[0], r[1], r[2]); buzz(20); }   // the answer is there already: it nudges again
  });
  function reset() { clearTimeout(S.t); S = { d: '', checked: '', ok: false, t: 0 }; inp.value = ''; clearState(); inp._ghost && inp._ghost(); }
  new MutationObserver(() => { if (!sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
}
