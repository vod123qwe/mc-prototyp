// Login with the Karta / E-mail switch, as tested on the phone. Built from the components in ui.js
// (the same ones ds.html shows), so a change to a component shows up here and in the design system.
// Every field uses the phone's own keyboard. Nothing is sent or stored: no <form>, no network, autocomplete off.
// Only e-mail and password fill themselves once per visit, like the keychain (Jarek, 09.12: saves typing in tests).
// The test scenario in the prototype panel decides what the "server" answers after Zaloguj się.
// The card scan really reads the number: text recognition runs on the phone (Tesseract), the picture never leaves it,
// and only 16 digits that pass the card checksum count. You confirm the number before it goes into the field.
// Navigation follows iOS: the login is a full-screen cover (X closes all of it), inner steps are pushed
// (back chevron and the left-edge swipe go one step back).
import { check as checkBox, $, $$, IC, wait, buzz, digits, fmtCard, fmtDate, field, fieldMsg, bindMasked, bindShowPass, otp, renderSlots, shake,
  modeSwitch, syncSwitch, bindChoice, iosKeypad, bindIosKeypad, banner, showBanner as setBanner, busy, noticeSheet, cardThumb, stateArt, wheelSheet, choiceSheet, createWheel, dragSheet, alertBox, hud, runHud, note, bindNote } from './ui.js';

// Test scenarios (prototype panel): the answer after Zaloguj się. Age, impossible dates, a bad e-mail
// and a wrong code come from what is typed. The scan reads the scenario's card (it cannot read a real one).
export const SCENARIOS = {
  auto:     { label: 'Według pierwszej cyfry', card: '5123456789010837' },
  ok:       { label: 'Poprawne dane',         card: '5123456789010837' },
  badnum:   { label: 'Zły numer karty',       card: '5123456789010873' },
  notin:    { label: 'Karta spoza programu',  card: '5123456789014417' },
  mismatch: { label: 'Dane się nie zgadzają', card: '5123456789010837' },
  locked:   { label: 'Za dużo prób',          card: '5123456789010837' },
  factory:  { label: 'Karta z banku, bez konta', card: '6123456789010837' },
};
const scKey = () => (SCENARIOS[localStorage.getItem('bc-login-sc')] ? localStorage.getItem('bc-login-sc') : 'auto');
// easy to try on the phone (Jarek, 09.12): the card's first digit picks the answer. 4-9 log in (e.g. sixteen 4s),
// 1 = not in the programme, 2 = number and date do not match, 3 = too many tries (paused after the second go).
// A scenario chosen in the panel overrides this; a wrong checksum stays a panel scenario.
// 6 = a card the bank already put in the programme, but no account in the app yet: we ask for what is missing
const byDigit = { 1: 'notin', 2: 'mismatch', 3: 'locked', 6: 'factory' };
const outcomeKey = (card) => { const k = scKey(); return k !== 'auto' ? k : byDigit[card[0]] || 'ok'; };
const scenario = () => SCENARIOS[scKey()];
// a random test number would fail a real checksum, so the checksum error belongs to its own scenario
const luhn = () => scKey() !== 'badnum';
const BAD_CARD = 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.';

export function initLogin({ sheet, toJoin, toGoals, toast, close, chrome, home }) {
  const block = $('.lv--segment', sheet); if (!block) return;
  block.innerHTML = '';
  block.insertAdjacentHTML('beforeend', `<div class="lg-switch-slot"></div>
    <div class="lg-panes">
      <div class="lg-pane" data-lg-pane="card">${field({ f: 'card', label: 'Numer karty', kind: 'card', name: 'bc-demo-n' })}${field({ f: 'date', label: 'Data urodzenia', kind: 'date', name: 'bc-demo-d' })}</div>
      <div class="lg-pane" data-lg-pane="mail" aria-hidden="true">${field({ f: 'email', label: 'E-mail', kind: 'email', name: 'bc-demo-mail' })}${field({ f: 'pass', label: 'Hasło', kind: 'password', name: 'bc-demo-pass' })}
        <button class="lg-link" type="button" data-act="forgot">Nie pamiętasz hasła?</button></div>
    </div>
    ${banner()}
    <button class="btn btn--dark lg-submit" type="button"><span>Zaloguj się</span></button>
    <button class="lg-link lg-swap" type="button" data-act="swap" hidden></button>`);

  // inner steps (pushed): code, PIN, locked, reset, sent
  const panes = $('.panes', sheet), first = $('.pane', panes);
  const stepHTML = (id, body, foot = '') => `<div class="pane lg-step" data-lg-step="${id}"><div class="pane__scroll"><div class="sheet__body">${body}</div></div>${foot ? `<footer class="sheet__foot">${foot}</footer>` : ''}</div>`;
  panes.insertAdjacentHTML('beforeend',
    // the code, like the PIN: centred, the app shows the iOS number pad itself so the code from Mail can be suggested above it
    stepHTML('code', `<div class="otp-step"><h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Logujesz się kartą po raz pierwszy. Wpisz kod, który wysłaliśmy na Twój e-mail przypisany do karty.</p>
      <div class="code-wrap">${otp({ kind: 'code', name: 'bc-demo-code', label: 'Kod z e-maila' })}<span class="code__ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.5 4.5L18.5 8"/></svg></span></div>
      <div class="lg-msg lg-msg--c" data-code-msg><p>Ten kod nie pasuje albo wygasł.</p></div><button class="lg-resend" type="button" data-act="resend">Wyślij ponownie za 0:28</button></div>`) +
    // PIN, the way banking apps do it: big dots in brand orange, the app's own round keypad, a small Pokaż cyfry link
    // a card login is the first one in the app: after the code the person sets a password for next time (Jarek, 11.12)
    stepHTML('newpass', `<h1 class="sheet__title">Ustaw hasło</h1><p class="sheet__lead">Następnym razem zalogujesz się e-mailem i tym hasłem, bez karty i daty urodzenia.</p>
      ${field({ f: 'npass', label: 'Nowe hasło', kind: 'password', name: 'bc-demo-npass', enter: 'done' })}
      <div class="pw-meter" data-lv="0" aria-live="polite"><span class="pw-meter__bar"><i></i><i></i><i></i><i></i></span><b class="pw-meter__t">Siła hasła</b></div>
      <ul class="pw-rules"><li data-r="len">Co najmniej 8 znaków</li><li data-r="mix">Litera i cyfra</li></ul>`,
      `<button class="btn btn--dark" type="button" data-savepass>Zapisz hasło</button>`) +
    stepHTML('pin', `<div class="pin"><h1 class="sheet__title" data-pin-t>Ustaw PIN aplikacji</h1><p class="sheet__lead" data-pin-l>Wpisz 4 cyfry. Będziesz ich używać zamiast karty i daty.</p>
      <div class="pin__dots" data-pin-dots role="status" aria-label="Wpisane cyfry: 0 z 4">${'<span></span>'.repeat(4)}<span class="pin__ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5.5 12.5l4.5 4.5L18.5 8"/></svg></span></div>
      <div class="lg-msg lg-msg--c" data-pin-msg><p></p></div>
      <p class="pin__hint" data-pin-hint>Bez powtórzeń i ciągów, jak 1111 czy 1234.</p>
      <button class="lg-inline pin__show btn btn--secondary btn--sm" type="button" data-act="pinshow">Pokaż cyfry</button></div>`,
      `<div class="pin__pad" role="group" aria-label="Klawiatura PIN">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => `<button class="pin__key" type="button" data-k="${d}">${d}</button>`).join('')}<span class="pin__key pin__key--blank" aria-hidden="true"></span><button class="pin__key" type="button" data-k="0">0</button><button class="pin__key pin__key--del" type="button" data-k="del" aria-label="Usuń"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h10a2 2 0 012 2v10a2 2 0 01-2 2H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg></button></div>`) +
    stepHTML('locked', `<div class="lg-art" data-art="lock"></div><h1 class="sheet__title">Wstrzymaliśmy logowanie kartą</h1><p class="sheet__lead">Przekroczono limit nieudanych prób logowania.</p>
      <div class="lock-note"><span class="lock-note__ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg></span><span class="lock-note__t">Logowanie kartą wróci <b data-lock-at>o 14:35</b></span></div>`,
      `<button class="btn btn--secondary" type="button" data-act="tomail">Zaloguj się e-mailem</button>`) +
    stepHTML('reset', `<h1 class="sheet__title">Ustaw nowe hasło</h1><p class="sheet__lead">Wyślemy link do ustawienia hasła na adres przypisany do konta.</p>
      ${field({ f: 'remail', label: 'E-mail', kind: 'email', name: 'bc-demo-remail', enter: 'send' })}`,
      `<button class="btn btn--dark" type="button" data-act="sendlink">Wyślij link</button>`) +
    // a card the bank put in the programme, no account in the app yet (Jarek, 09.12): ask only for what is missing, then confirm the address with a code
    stepHTML('complete', `<h1 class="sheet__title">Uzupełnij dane konta</h1><p class="sheet__lead">Twoją kartę do programu dodał bank, więc nie masz jeszcze konta w aplikacji. Podaj e-mail, a wyślemy na niego kod.</p>
      ${field({ f: 'cmail', label: 'E-mail', kind: 'email', name: 'bc-demo-cmail', enter: 'send' })}${checkBox({ name: 'crules', html: 'Akceptuję <u>regulamin aplikacji</u> Bezcenne Chwile' })}`,
      `<button class="btn btn--dark" type="button" data-complete>Wyślij kod</button>`) +
    stepHTML('sent', `<div class="lg-art" data-art="mail"></div><h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Link do ustawienia hasła jest w wiadomości od Bezcennych Chwil. Jest ważny przez 30 minut.</p>`,
      `<button class="btn btn--dark" type="button" data-act="openmail">Otwórz pocztę</button><p class="lg-fine">Nie przyszło? <button class="lg-inline" type="button" data-act="sendlink">Wyślij jeszcze raz</button></p>`));

  // overlays: date wheel, scan, Face ID / PIN choice, system alert, Face ID HUD, mail notification
  sheet.insertAdjacentHTML('beforeend', wheelSheet() + `
    <div class="lg-scan" aria-hidden="true"><video class="lg-scan__video" playsinline muted autoplay></video><div class="lg-scan__top"><button type="button" data-act="scanclose" aria-label="Zamknij">×</button></div>
      <div class="lg-scan__frame"><i></i><i></i><i></i><i></i><span class="lg-scan__card"></span><span class="lg-scan__line"></span><span class="lg-scan__num"></span></div>
      <p class="lg-scan__t">Umieść kartę w ramce</p><p class="lg-scan__s">Odczytamy tylko numer. Obraz nie opuszcza telefonu.</p>
      <div class="lg-scan__bottom"><button class="lg-scan__torch" type="button" data-act="torch" aria-label="Latarka">${IC.torch}</button><button class="lg-scan__manual" type="button" data-act="manual">Wpisz numer ręcznie</button></div>
      <div class="lg-scan__found"><button class="lg-scan__manual" type="button" data-act="rescan">Skanuj ponownie</button><button class="btn btn--dark" type="button" data-act="usecard">Użyj numeru</button></div></div>` +
    choiceSheet({ title: 'Jak chcesz logować się następnym razem?', sub: 'Bez karty, daty i kodu z e-maila.', cta: 'Włącz Face ID', skip: 'Nie teraz',
      options: [{ id: 'face', icon: IC.face, title: 'Face ID', sub: 'Jedno spojrzenie i jesteś w środku' }, { id: 'pin', icon: IC.pin, title: 'PIN aplikacji', sub: '4 cyfry, gdy wolisz bez skanu twarzy' }] }) +
    alertBox({ title: 'Czy zezwolić aplikacji „Bezcenne Chwile” na używanie Face ID?', body: 'Logujesz się jednym spojrzeniem, bez karty i daty.', no: 'Nie pozwalaj', ok: 'OK' }) +
    hud() + note() +
    noticeSheet({ id: 'notin', title: 'Tej karty nie ma jeszcze w programie', sub: 'Możesz ją teraz zarejestrować i od razu zbierać nią punkty. Jeśli masz już kartę w programie, zaloguj się jej numerem.', cta: 'Zarejestruj tę kartę', skip: 'Wpisz inny numer karty' }));

  const wheel = $('.lg-wheel', sheet), scan = $('.lg-scan', sheet), bio = $('.lg-sheet:not(.lg-notice)', sheet), notice = $('[data-notice="notin"]', sheet), alertEl = $('.ios-alert', sheet), hudEl = $('.ios-hud', sheet), noteEl = $('.ios-note', sheet);
  // overlays must not start the cover's edge swipe
  [wheel, scan, bio, alertEl, hudEl, noteEl, notice].forEach((o) => o.addEventListener('pointerdown', (e) => e.stopPropagation()));
  // focusing a field makes the browser scroll layers that must stay put; only the pane inside may scroll
  const lockScroll = (el, keepY) => el.addEventListener('scroll', () => { if (el.scrollLeft) el.scrollLeft = 0; if (!keepY && el.scrollTop) el.scrollTop = 0; });
  [sheet, panes, block, ...$$('.pane, .lg-panes, .lg-pane, .sheet__body, .lg-code, .lg-pin', sheet)].forEach((el) => lockScroll(el, false));
  $$('.pane__scroll', sheet).forEach((el) => lockScroll(el, true));

  const F = {}; $$('.lg-field', sheet).forEach((el) => { F[el.dataset.f] = { el, inp: $('.lg-in', el) }; });
  const bannerEl = $('.lg-banner-wrap', block), showBanner = (t, a, fn, kind) => setBanner(bannerEl, t, a, fn, kind);
  const submit = $('.lg-submit', block), backBtn = $('[data-step-back]', sheet);
  const S = sheet._lg = { card: '', date: '', email: '', pass: '', remail: '', reveal: false, fresh: false, mode: 'card', code: '', codeTarget: '', pin: '', pin1: '', pinShow: false, stack: [], tries: 0, autofilled: false };
  const msg = (f, text, info) => fieldMsg(F[f].el, text, info);
  function clearMsgs() { Object.keys(F).forEach((k) => msg(k, '')); showBanner(''); }
  function blurAll() { const a = document.activeElement; if (a && sheet.contains(a) && a.blur) a.blur(); }

  /* ---------- card number ---------- */
  const cardIn = F.card.inp, dateIn = F.date.inp;
  function cardView() { const d = S.card, focused = document.activeElement === cardIn, hide = !focused && d.length === 16 && !S.reveal && !S.fresh;
    const v = hide ? '•••• ' + d.slice(-4) : fmtCard(d); if (cardIn.value !== v) cardIn.value = v;
    F.card.el.classList.toggle('has-mark', /^[25]/.test(d));
    $('[data-act="scan"]', F.card.el).hidden = d.length > 0;
    const rv = $('[data-act="reveal"]', F.card.el); rv.hidden = !(d.length === 16 && !focused); rv.textContent = hide ? 'Pokaż' : 'Ukryj'; cardIn._ghost && cardIn._ghost(); }
  // unmasked on focus: the cursor goes to the end, unless typing has already started
  cardIn.addEventListener('focus', () => { const was = cardIn.value; cardView(); if (cardIn.value === was) return; const v = cardIn.value, end = () => { if (cardIn.value === v) try { cardIn.setSelectionRange(v.length, v.length); } catch (e) {} }; end(); setTimeout(end, 0); });
  cardIn.addEventListener('blur', cardView);
  bindMasked(cardIn, 16, fmtCard, (d) => { S.card = d; S.fresh = false; msg('card', ''); showBanner(''); cardView();
    if (d.length === 16 && !luhn(d)) msg('card', BAD_CARD); });
  cardIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); dateIn.focus(); } });

  /* ---------- date of birth ---------- */
  function dateError(d) { if (d.length < 8) return 'Wpisz pełną datę: dzień, miesiąc i rok.'; const day = +d.slice(0, 2), mon = +d.slice(2, 4), yr = +d.slice(4);
    const dt = new Date(yr, mon - 1, day); if (mon < 1 || mon > 12 || dt.getDate() !== day || yr < 1900) return 'Taki dzień nie istnieje. Sprawdź datę.';
    const now = new Date(); let age = now.getFullYear() - yr; if (now.getMonth() < mon - 1 || (now.getMonth() === mon - 1 && now.getDate() < day)) age--;
    if (age < 18) return 'Program jest dla osób od 18 lat. Sprawdź rok urodzenia.'; return ''; }
  const dateView = () => { const v = fmtDate(S.date); if (dateIn.value !== v) dateIn.value = v; dateIn._ghost && dateIn._ghost(); };
  bindMasked(dateIn, 8, fmtDate, (d) => { S.date = d; msg('date', ''); showBanner(''); if (S.fresh) { S.fresh = false; msg('card', ''); cardView(); }
    if (d.length === 8) { const e = dateError(d); if (e) msg('date', e); } });
  dateIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); dateIn.blur(); } });
  const wheelCtl = createWheel(wheel, { onDone: (d8) => { S.date = d8; dateView(); msg('date', ''); showBanner(''); const e = dateError(d8); if (e) setTimeout(() => msg('date', e), 300); } });
  const openWheel = () => { blurAll(); wheelCtl.open(S.date.length === 8 && !dateError(S.date) ? S.date : '15061990'); };

  /* ---------- e-mail and password (fill themselves once, like the keychain; then they are yours) ---------- */
  const mailIn = F.email.inp, passIn = F.pass.inp, pass = bindShowPass(F.pass.el);
  let kc = null; // the running keychain fill
  function keychain() { S.autofilled = true; const steps = [[mailIn, 'email', 'nazwa@poczta.pl', 30], [passIn, 'pass', 'haslo-demo-2026', 26]]; let si = 0, i = 0;
    const tick = () => { if (!kc) return; const [inp, f, text, ms] = steps[si];
      if (i === 0 && si === 1) { kc.moving = true; inp.focus({ preventScroll: true }); kc.moving = false; }
      i++; inp.value = text.slice(0, i); S[f] = inp.value; try { inp.setSelectionRange(i, i); } catch (e) {} msg(f, ''); if (f === 'pass') pass.view();
      if (i < text.length) kc.t = setTimeout(tick, ms); else if (++si < steps.length) { i = 0; kc.t = setTimeout(tick, 240); } else kc = null; };
    kc = { t: setTimeout(tick, 200), moving: false }; }
  const stopKc = () => { if (kc) { clearTimeout(kc.t); kc = null; } };
  mailIn.addEventListener('focus', () => { if (!S.autofilled && !S.email && !S.pass) keychain(); });
  ['email', 'pass', 'remail'].forEach((f) => { const inp = F[f].inp;
    inp.addEventListener('beforeinput', (e) => { if (e.isTrusted) stopKc(); });
    inp.addEventListener('blur', () => { if (kc && !kc.moving) stopKc(); });
    inp.addEventListener('input', () => { S[f] = inp.value.trim(); msg(f, ''); showBanner(''); });
    inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault();
      if (f === 'email') passIn.focus(); else if (f === 'pass') submit.click(); else $('[data-act="sendlink"]', panes).click(); }); });
  const mailError = (m) => (!m ? 'Wpisz adres e-mail.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? '' : 'To nie wygląda na adres e-mail. Sprawdź, czy ma @ i domenę.');

  // tapping the empty part of the screen puts the keyboard away (as on iOS)
  $('.pane__scroll', first).addEventListener('click', (e) => { if (!e.target.closest('.lg-box, .lg-switch, button, a')) blurAll(); });

  /* ---------- buttons ---------- */
  sheet.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a || !sheet.contains(a)) return; const act = a.dataset.act;
    if (act === 'scan') openScan(); else if (act === 'reveal') { const shown = S.reveal || S.fresh; S.reveal = !shown; S.fresh = false; cardView(); } else if (act === 'swap') setMode(S.mode === 'card' ? 'mail' : 'card');
    else if (act === 'wheel') openWheel();
    else if (act === 'forgot') { blurAll(); stopKc(); S.remail = S.email; F.remail.inp.value = S.email; msg('remail', ''); go('reset'); }
    else if (act === 'sendlink') { if (current() === 'sent') return toast('Wysłaliśmy link jeszcze raz'); blurAll(); const er = mailError(S.remail); if (er) { msg('remail', er); buzz(20); return; }
      busy(a, true); setTimeout(() => { busy(a, false); go('sent'); }, 700); }
    else if (act === 'openmail') toast('Tu otworzy się aplikacja poczty', 'info');
    else if (act === 'tomail') { backTo(); setMode('mail'); } else if (act === 'helpline') toast('Infolinia programu: 22 000 00 00', 'info');
    else if (act === 'resend') resend(); else if (act === 'pinshow') { S.pinShow = !S.pinShow; a.textContent = S.pinShow ? 'Ukryj cyfry' : 'Pokaż cyfry'; renderPin(); }
    else if (act === 'torch') { const on = !scan.classList.contains('torch'); scan.classList.toggle('torch', on); torch(on); } else if (act === 'scanclose') closeScan(false); else if (act === 'usecard') closeScan(true); else if (act === 'rescan') rescan(); else if (act === 'manual') { closeScan(false); cardIn.focus(); }
    else if (act === 'biocta') bioGo(); else if (act === 'bioskip') finish(); });

  /* ---------- Karta / E-mail switch ---------- */
  const slot = $('.lg-switch-slot', block), swap = $('.lg-swap', block);
  const panesEl = $('.lg-panes', block);
  function setMode(m) { const changed = S.mode !== m && !sheet.hidden; S.mode = m; blurAll(); stopKc(); showBanner('');
    const h0 = panesEl.offsetHeight;
    $$('.lg-pane', block).forEach((p) => p.setAttribute('aria-hidden', String(p.dataset.lgPane !== m)));
    // only the active tab is in the flow (plain auto layout): its height decides where Zaloguj się sits; the change glides
    const h1 = panesEl.offsetHeight; if (changed && h0 !== h1) panesEl.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 360, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    syncSwitch($('.lg-switch', slot), m); swap.textContent = m === 'card' ? 'Zaloguj się e-mailem' : 'Zaloguj się kartą'; if (S.headReady) setHead(); }
  function renderSwitch() { const v = localStorage.getItem('bc-login-sw') || 'segment'; /* segmented by default (Jarek, 10.12) */ block.dataset.sw = v; slot.innerHTML = modeSwitch(v); swap.hidden = v !== 'link';
    $$('[data-mode]', slot).forEach((b) => b.addEventListener('click', () => { if (S.mode !== b.dataset.mode) setMode(b.dataset.mode); })); setMode(S.mode); }
  window.addEventListener('bc-login-sw', () => { renderSwitch(); setMode('card'); });
  // swipe sideways anywhere on the Witaj ponownie screen: left goes to E-mail, right back to Karta.
  // The form follows the finger a little (more resistance where there is no tab to go to); the left edge stays the back gesture.
  { const area = $('.pane__scroll', first); let g = null;
    const follow = (x) => { panesEl.style.transform = x ? `translateX(${x}px)` : ''; panesEl.style.opacity = x ? String(1 - Math.min(0.35, Math.abs(x) / 400)) : ''; };
    area.addEventListener('pointerdown', (e) => { g = e.clientX - sheet.getBoundingClientRect().left < 30 || S.stack.length ? null : { x: e.clientX, y: e.clientY, on: false }; });
    area.addEventListener('pointermove', (e) => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) { g.on = true; panesEl.classList.add('is-swipe'); } else if (Math.abs(dy) > 12) { g = null; return; } else return; }
      const toward = dx < 0 ? 'mail' : 'card', k = toward === S.mode ? 0.12 : 0.4; follow(dx * k); });
    const end = (e) => { if (!g) return; const on = g.on, dx = e.clientX - g.x, dy = e.clientY - g.y; g = null; panesEl.classList.remove('is-swipe'); follow(0);
      if (on && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) { const m = dx < 0 ? 'mail' : 'card'; if (m !== S.mode) setMode(m); } };
    area.addEventListener('pointerup', end); area.addEventListener('pointercancel', () => { g = null; panesEl.classList.remove('is-swipe'); follow(0); }); }
  // labels above the fields are the default (Jarek, 09.12); the panel can put them inside
  const syncFl = () => sheet.classList.toggle('lg-fl', localStorage.getItem('bc-login-fl') === 'inside');
  window.addEventListener('bc-login-fl', syncFl); syncFl();
  // field look: white with an outline (default again, Jarek 09.12); the others stay in the panel to compare
  const syncFv = () => { const v = localStorage.getItem('bc-login-fv') || 'outline'; ['grey', 'soft', 'pill', 'shadow', 'filled', 'outline'].forEach((k) => sheet.classList.toggle('fv-' + k, k === v)); };
  window.addEventListener('bc-login-fv', syncFv); syncFv();
  // state screens (link sent, login paused): an illustration from the brand's pills, three looks to compare in the panel
  const syncArt = () => { const v = 'ripple';   // decided 09.12: the dotted rings from the icon, the only look
    $$('[data-art]', panes).forEach((el) => { const lock = el.dataset.art === 'lock';
      // 'orbit-mix': the light circles for the mail, the dark panel for the lock (a stop reads heavier)
      const ve = v === 'orbit-mix' ? (lock ? 'orbit-dark' : 'orbit') : v; el.innerHTML = stateArt(ve, lock ? IC.lock : IC.mail, lock ? 'lock' : 'mail');
      const pane = el.closest('.pane'); pane.dataset.artv = ve;
      // a small label above the title separates the picture from the words (all the dotted takes)
      let eb = $('.art-eyebrow', pane); if (/^(dots|halo|hero|asset|glass|orbit|ripple)/.test(ve)) { if (!eb) { eb = document.createElement('p'); eb.className = 'art-eyebrow'; $('.sheet__title', pane).before(eb); } eb.textContent = lock ? 'Bezpieczeństwo' : 'Poczta'; } else if (eb) eb.remove(); }); };
  window.addEventListener('bc-art', syncArt); syncArt();
  renderSwitch();

  /* ---------- submit: nothing is ever greyed out ---------- */
  submit.addEventListener('click', () => { clearMsgs(); let bad = false;
    if (S.mode === 'card') {
      if (!S.card) { msg('card', 'Wpisz numer karty albo go zeskanuj.'); bad = true; } else if (S.card.length < 16) { msg('card', 'Numer karty ma 16 cyfr.'); bad = true; } else if (!luhn(S.card)) { msg('card', BAD_CARD); bad = true; }
      if (!S.date) { msg('date', 'Wpisz datę urodzenia.'); bad = true; } else { const e = dateError(S.date); if (e) { msg('date', e); bad = true; } }
    } else { const er = mailError(S.email); if (er) { msg('email', er); bad = true; } if (!S.pass) { msg('pass', 'Wpisz hasło.'); bad = true; } }
    if (bad) { blurAll(); buzz(20); return; }
    const k = outcomeKey(S.card); let out = 'code';
    if (S.mode === 'mail') out = 'bio'; else if (k === 'notin') out = 'notin'; else if (k === 'locked') { S.tries++; out = S.tries >= 2 ? 'locked' : 'mismatch'; } else if (k === 'mismatch') out = 'mismatch';
    // the code field takes the focus inside this tap, so the keyboard stays up for the next step
    if (out === 'code') { prepCode(); S.viaCard = true; } blurAll();
    busy(submit, true);
    setTimeout(() => { busy(submit, false);
      if (out === 'bio') return openBio();
      if (out === 'notin') return openNotice();
      // the exact time beats "in 15 minutes" (Jarek, 09.12); the length of the pause is to be confirmed with Mastercard
      if (out === 'locked') { const t = new Date(Date.now() + 15 * 60000), at = $('[data-lock-at]', panes); if (at) at.textContent = `o ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`; return go('locked'); }
      if (out === 'complete') return go('complete');
      if (out === 'mismatch') return showBanner('Numer karty albo data urodzenia się nie zgadzają. Sprawdź oba pola.', 'Zaloguj się e-mailem', () => setMode('mail'));
      go('code'); }, 750); });

  /* ---------- inner steps: pushed from the right, back goes one step ---------- */
  const current = () => S.stack[S.stack.length - 1] || 'main';
  const paneOf = (id) => (id === 'main' ? first : $(`[data-lg-step="${id}"]`, panes));
  const syncNav = () => { backBtn.hidden = false; };   // back on every step; on the first one it returns to the onboarding (app.js)
  function go(id) { const art = $(`[data-lg-step="${id}"] .art`, panes); if (art) { art.classList.remove('is-in'); void art.offsetWidth; art.classList.add('is-in'); }
    const a = document.activeElement; if (a && a.classList && a.classList.contains('lg-in')) a.blur();
    const from = paneOf(current()); S.stack.push(id); from.classList.remove('is-current'); from.classList.add('is-past'); const to = paneOf(id); to.classList.remove('is-past'); requestAnimationFrame(() => to.classList.add('is-current'));
    syncNav(); if (id === 'code') { countdown(); clearTimeout(S.noteT); S.noteT = setTimeout(showCodeNote, 1300); } }
  function back() { if (!S.stack.length) return false; const leaving = S.stack.pop(); const from = paneOf(leaving); from.classList.remove('is-current'); const to = paneOf(current()); to.classList.remove('is-past'); to.classList.add('is-current');
    if (leaving === 'code') { noteCtl.hide(); clearTimeout(S.noteT); clearInterval(S.timer); }
    syncNav(); return true; }
  function backTo() { while (S.stack.length) back(); }
  backBtn.addEventListener('click', (e) => { if (S.stack.length) { e.stopImmediatePropagation(); back(); } }, true);
  // the cover's edge swipe (app.js) asks this for the panes it drags
  sheet._nav = { depth: () => S.stack.length, cur: () => paneOf(current()), prev: () => paneOf(S.stack.length > 1 ? S.stack[S.stack.length - 2] : 'main'), back };

  /* ---------- e-mail code: arrives as a notification; tap it or type it ---------- */
  const codeStep = $('[data-lg-step="code"]', panes), codeEl = $('.lg-code', panes), codeWrap = $('.code-wrap', panes), slots = $$('.lg-code__slot', codeEl), codeMsg = $('[data-code-msg]', panes), resendBtn = $('[data-act="resend"]', panes);
  $('.lg-otp', codeEl).remove();   // the app's own pad types here; the system keyboard must not come up
  slots.forEach((s, i) => s.style.setProperty('--i', i));
  codeStep.insertAdjacentHTML('beforeend', iosKeypad());
  const codeKb = bindIosKeypad($('.ios-kb', codeStep), (k) => codeKey(k));
  const newCode = () => String(100000 + Math.floor(Math.random() * 900000));
  const renderCode = (newIdx = -1) => renderSlots(slots, S.code, !S.codeBusy, { newIdx });
  /* ---------- the missing details of a card the bank put in the programme ---------- */
  const cStep = $('[data-lg-step="complete"]', panes), cMail = $('[data-f="cmail"]', cStep), cRules = $('[data-f="crules"]', cStep), cIn = $('.lg-in', cMail), cBox = $('input', cRules);
  const codeLead = $('[data-lg-step="code"] .sheet__lead', panes), codeLeadOrig = codeLead.textContent;
  const npStep = $('[data-lg-step="newpass"]', panes), npF = $('[data-f="npass"]', npStep), npIn = $('.lg-in', npF), npShow = bindShowPass(npF), npBtn = $('[data-savepass]', npStep);
  const npRules = (v) => ({ len: v.length >= 8, mix: /\d/.test(v) && /[a-ząćęłńóśźż]/i.test(v) });
  // how strong the password is, on the screen as the person types: four steps, a word for each (Jarek, 11.12)
  const npLevel = (v) => { if (!v) return 0; const r = npRules(v); let sc = 0; if (r.len) sc++; if (r.mix) sc++; if (v.length >= 12) sc++; if (/[^a-z0-9ąćęłńóśźż]/i.test(v) || (/[a-z]/.test(v) && /[A-Z]/.test(v))) sc++;
    return !r.len || !r.mix ? 1 : Math.max(2, sc); };
  const npMeter = $('.pw-meter', npStep), npWords = ['Siła hasła', 'Za słabe', 'Średnie', 'Dobre', 'Mocne'];
  const npPaint = () => { const r = npRules(npIn.value), lv = npLevel(npIn.value); $$('.pw-rules li', npStep).forEach((li) => li.classList.toggle('is-ok', r[li.dataset.r]));
    npMeter.dataset.lv = String(lv); $('.pw-meter__t', npMeter).textContent = npWords[lv]; };
  npIn.addEventListener('input', () => { fieldMsg(npF, ''); npPaint(); });
  function savePass() { const v = npIn.value, r = npRules(v);
    if (!v) { fieldMsg(npF, 'Wpisz hasło.'); buzz(20); return; }
    if (!r.len || !r.mix) { fieldMsg(npF, 'Hasło potrzebuje co najmniej 8 znaków, w tym litery i cyfry.'); buzz(20); return; }
    npIn.blur(); busy(npBtn, true); setTimeout(() => { busy(npBtn, false); openBio(); }, 650); }
  npBtn.addEventListener('click', savePass);
  npIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') savePass(); });
  cIn.addEventListener('input', () => { S.cmail = cIn.value.trim(); fieldMsg(cMail, ''); });
  cBox.addEventListener('change', () => fieldMsg(cRules, ''));
  $('[data-complete]', cStep).addEventListener('click', () => { let bad = false; const er = mailError(S.cmail || ''); if (er) { fieldMsg(cMail, er); bad = true; }
    if (!cBox.checked) { fieldMsg(cRules, 'Zaznacz zgodę na regulamin, żeby założyć konto.'); bad = true; }
    if (bad) { buzz(20); return; }
    codeLead.textContent = `Wysłaliśmy 6-cyfrowy kod na ${S.cmail}. Wpisz go, żeby potwierdzić adres.`; prepCode(); go('code'); });
  function prepCode() { S.codeTarget = newCode(); S.code = ''; S.codeBusy = false; codeEl.classList.remove('is-bad', 'is-good'); codeWrap.classList.remove('is-ok'); codeMsg.classList.remove('is-on'); codeKb.suggest(); renderCode(); }
  function codeKey(k) { if (S.codeBusy || current() !== 'code') return; codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on');
    if (k === 'del') { S.code = S.code.slice(0, -1); renderCode(); return; }
    if (S.code.length >= 6) return; S.code += k; renderCode(S.code.length - 1); if (S.code.length === 6) checkCode(); }
  document.addEventListener('keydown', (e) => { if (sheet.hidden || current() !== 'code') return; if (/^\d$/.test(e.key)) { e.preventDefault(); codeKey(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); codeKey('del'); } });
  function countdown() { let s = 28; resendBtn.classList.remove('is-ready'); resendBtn.textContent = 'Kod wyślemy ponownie za 0:28'; clearInterval(S.timer); S.timer = setInterval(() => { s--; if (s <= 0) { clearInterval(S.timer); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij ponownie'; } else resendBtn.textContent = `Kod wyślemy ponownie za 0:${String(s).padStart(2, '0')}`; }, 1000); }
  function resend() { if (!resendBtn.classList.contains('is-ready') && !codeMsg.classList.contains('is-on')) return; prepCode(); countdown(); noteCtl.hide(); clearTimeout(S.noteT); S.noteT = setTimeout(showCodeNote, 1100); }
  async function fillCode() { if (S.codeBusy) return; S.codeBusy = true; codeKb.suggest(); codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on'); S.code = ''; for (const ch of S.codeTarget) { S.code += ch; renderCode(S.code.length - 1); await wait(70); } S.codeBusy = false; checkCode(); }
  async function checkCode() { S.codeBusy = true; renderCode(); await wait(300);
    // right: an orange wave runs through the digits, the row steps back and a tick takes its place, then the Face ID / PIN choice
    if (S.code === S.codeTarget) { codeEl.classList.add('is-good'); noteCtl.hide(); codeKb.suggest(); clearInterval(S.timer); buzz(12);
      await wait(620); codeWrap.classList.add('is-ok'); await wait(820); S.codeBusy = false; go('newpass'); return; }
    buzz([20, 40, 20]); codeEl.classList.add('is-bad'); await shake(codeEl); await wait(260);
    for (let i = 5; i >= 0; i--) { S.code = S.code.slice(0, i); renderCode(); await wait(40); }
    S.codeBusy = false; renderCode(); codeMsg.classList.add('is-on'); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij nowy kod'; clearInterval(S.timer); }
  const noteCtl = bindNote(noteEl, { onTap: fillCode });
  // the mail arrives: a notification at the top and, as iOS does, the code offered above the keyboard
  const showCodeNote = () => { if (current() !== 'code') return; const c = `${S.codeTarget.slice(0, 3)} ${S.codeTarget.slice(3)}`; noteCtl.show(`Twój kod logowania: ${c}. Nie podawaj go nikomu.`); codeKb.suggest('Z Poczty', c, fillCode); };

  /* ---------- Face ID or PIN ---------- */
  let bioChoice = 'face';
  bindChoice(bio, (id) => { bioChoice = id; $('[data-act="biocta"]', bio).textContent = id === 'face' ? 'Włącz Face ID' : 'Ustaw PIN'; });
  $('.lg-sheet__scrim', bio).addEventListener('click', () => finish());
  function openBio() { bio.classList.add('is-open'); bio.setAttribute('aria-hidden', 'false'); }
  function closeBio() { bio.classList.remove('is-open'); bio.setAttribute('aria-hidden', 'true'); }
  dragSheet(bio, $('.lg-sheet__in', bio), () => finish());
  function bioGo() {
    if (bioChoice === 'pin') { closeBio(); S.pin = ''; S.pin1 = ''; S.pinBusy = false; pinDotsBox.classList.remove('is-ok', 'is-bad'); pinMsg(''); pinStage(1); renderPin(); go('pin'); return; }
    // the system asks first (as iOS does on the first use of Face ID), then the scan runs in its own HUD
    closeBio(); setTimeout(() => { alertEl.classList.add('is-on'); alertEl.setAttribute('aria-hidden', 'false'); }, 300); }
  $$('[data-alert]', alertEl).forEach((b) => b.addEventListener('click', () => { alertEl.classList.remove('is-on'); alertEl.setAttribute('aria-hidden', 'true');
    if (b.dataset.alert === 'no') return setTimeout(() => finish('Face ID włączysz później w ustawieniach konta', 'info'), 250);
    setTimeout(() => runHud(hudEl, () => finish()), 260); }));
  // PIN: type it, type it again
  const pinStep = $('[data-lg-step="pin"]', panes), pinDotsBox = $('[data-pin-dots]', panes), pinDots = $$('[data-pin-dots] > span:not(.pin__ok)', panes), pinMsgEl = $('[data-pin-msg]', panes), pinHint = $('[data-pin-hint]', panes);
  function pinStage(n) { $('[data-pin-t]', panes).textContent = n === 1 ? 'Ustaw PIN aplikacji' : 'Powtórz PIN'; $('[data-pin-l]', panes).textContent = n === 1 ? 'Wpisz 4 cyfry. Będziesz ich używać zamiast karty i daty.' : 'Wpisz te same 4 cyfry jeszcze raz.';
    pinHint.hidden = n !== 1; }
  function renderPin(newIdx = -1) { pinDots.forEach((s, i) => { s.classList.toggle('is-set', i < S.pin.length); s.classList.toggle('is-new', i === newIdx); s.classList.toggle('is-cur', i === S.pin.length && !S.pinBusy); s.textContent = S.pinShow && i < S.pin.length ? S.pin[i] : ''; });
    pinDotsBox.classList.toggle('is-show', S.pinShow); pinDotsBox.setAttribute('aria-label', `Wpisane cyfry: ${S.pin.length} z 4`); }
  const pinMsg = (t) => { if (t) { $('p', pinMsgEl).textContent = t; pinMsgEl.classList.add('is-on'); } else pinMsgEl.classList.remove('is-on'); };
  // too easy: four of a kind or a run up or down
  const weakPin = (p) => /^(\d)\1{3}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);
  async function pinFail(text) { buzz([20, 40, 20]); pinDotsBox.classList.add('is-bad'); await shake(pinDotsBox); await wait(160); S.pin = ''; renderPin(); pinDotsBox.classList.remove('is-bad'); pinMsg(text); }
  async function pinKey(k) { if (S.pinBusy || current() !== 'pin') return;
    if (k === 'del') { S.pin = S.pin.slice(0, -1); renderPin(); return; }
    if (S.pin.length >= 4) return; S.pin += k; buzz(6); pinMsg(''); renderPin(S.pin.length - 1); if (S.pin.length < 4) return;
    S.pinBusy = true; await wait(240);
    if (!S.pin1) {
      if (weakPin(S.pin)) await pinFail('Ten PIN łatwo zgadnąć. Wybierz cztery cyfry bez powtórzeń i ciągów.');
      else { S.pin1 = S.pin; S.pin = ''; pinStage(2); renderPin(); pinDotsBox.animate([{ transform: 'translateX(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(0.3, 1.2, 0.5, 1)' }); }
      S.pinBusy = false; return; }
    if (S.pin === S.pin1) { pinDotsBox.classList.add('is-ok'); buzz(14); await wait(900); S.pinBusy = false; return finish('PIN ustawiony'); }
    S.pin1 = ''; await pinFail('PIN-y się różnią. Ustaw go jeszcze raz.'); pinStage(1); S.pinBusy = false; }
  $$('.pin__key[data-k]', pinStep).forEach((b) => b.addEventListener('click', () => pinKey(b.dataset.k)));
  // a hardware keyboard works too (handy on a computer)
  document.addEventListener('keydown', (e) => { if (sheet.hidden || current() !== 'pin') return; if (/^\d$/.test(e.key)) { e.preventDefault(); pinKey(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); pinKey('del'); } });

  /* ---------- after logging in: the cover closes and the dashboard becomes the new root ---------- */
  function finish(txt, kind) { closeBio();
    if (S.viaCard && toGoals) { S.viaCard = false; toGoals(); if (txt) setTimeout(() => toast(txt, kind), 420); return; }
    home && home.show(); close(); setTimeout(() => { chrome && chrome(false); if (txt) toast(txt, kind); }, 40); }
  /* a card not in the programme: a decision, not a mistake, so it gets a sheet with the card it is about */
  function openNotice() { $('.lg-notice__visual', notice).innerHTML = cardThumb(S.card.slice(-4)); notice.classList.add('is-open'); notice.setAttribute('aria-hidden', 'false'); }
  function closeNotice() { notice.classList.remove('is-open'); notice.setAttribute('aria-hidden', 'true'); }
  $('.lg-sheet__scrim', notice).addEventListener('click', closeNotice);
  dragSheet(notice, $('.lg-sheet__in', notice), closeNotice);
  $('[data-notice-act="cta"]', notice).addEventListener('click', () => { const d8 = S.card.slice(0, 8); closeNotice(); setTimeout(() => toJoin(d8), 200); });   // joining starts with this card, checked already
  $('[data-notice-act="skip"]', notice).addEventListener('click', () => { closeNotice(); S.card = ''; S.reveal = false; S.fresh = false; cardView(); cardIn.focus(); });

  /* ---------- card scan: the real back camera shows the card; the number read is the test scenario's ---------- */
  const video = $('.lg-scan__video', scan); let stream = null;
  async function startCam() { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      video.srcObject = stream; await video.play().catch(() => {}); scan.classList.add('has-cam'); return true; } catch (e) { return false; } }
  function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } video.srcObject = null; scan.classList.remove('has-cam'); }
  async function torch(on) { const t = stream && stream.getVideoTracks()[0]; if (!t || !t.getCapabilities || !t.getCapabilities().torch) return false; try { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch (e) { return false; } }
  const scanT = $('.lg-scan__t', scan), scanNum = $('.lg-scan__num', scan), frameEl = $('.lg-scan__frame', scan);
  let ocr = null, scanRun = 0, scanned = '';
  async function loadOcr() { if (ocr) return ocr;
    if (!window.Tesseract) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const w = await window.Tesseract.createWorker('eng'); await w.setParameters({ tessedit_char_whitelist: '0123456789 ', tessedit_pageseg_mode: '6' }); ocr = w; return w; }
  const realLuhn = (n) => { let s = 0; [...n].reverse().forEach((d, i) => { let v = +d; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; }); return s % 10 === 0; };
  // 16 digits in a row (spaces allowed) that start like a payment card and pass the checksum
  function findCard(text) { for (const line of text.split('\n')) { const d = line.replace(/\D/g, ''); for (let i = 0; i + 16 <= d.length; i++) { const n = d.slice(i, i + 16); if (/^[2-6]/.test(n) && realLuhn(n)) return n; } } return ''; }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  // the part of the camera picture under the frame, grey and with more contrast
  function grab() { const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null; const vr = video.getBoundingClientRect(), fr = frameEl.getBoundingClientRect();
    const k = Math.max(vr.width / vw, vr.height / vh), ox = (vr.width - vw * k) / 2, oy = (vr.height - vh * k) / 2;
    const sx = (fr.left - vr.left - ox) / k, sy = (fr.top - vr.top - oy) / k, sw = fr.width / k, sh = fr.height / k;
    const W = 1100, H = Math.round(W * sh / sw); cv.width = W; cv.height = H; cx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
    const img = cx.getImageData(0, 0, W, H), p = img.data; let lo = 255, hi = 0;
    for (let i = 0; i < p.length; i += 4) { const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = g; if (g < lo) lo = g; if (g > hi) hi = g; }
    const span = Math.max(40, hi - lo); for (let i = 0; i < p.length; i += 4) { const g = Math.min(255, Math.max(0, ((p[i] - lo) / span) * 255)); p[i] = p[i + 1] = p[i + 2] = g; }
    cx.putImageData(img, 0, 0); return cv; }
  async function scanLoop(run) { scanT.textContent = 'Przygotowuję skaner…';
    let w; try { w = await loadOcr(); } catch (e) { if (run === scanRun) scanT.textContent = 'Skaner się nie wczytał. Wpisz numer ręcznie.'; return; }
    if (run !== scanRun) return; scanT.textContent = 'Umieść kartę w ramce';
    while (run === scanRun) { const c = grab(); if (c) { try { const { data } = await w.recognize(c); if (run !== scanRun) return; S.ocrText = data.text; /* last read, for checks */ const n = findCard(data.text || ''); if (n) return found(n, true); } catch (e) {} } await wait(160); } }
  function found(n, cam) { scanned = n; scanNum.textContent = fmtCard(n); scanT.textContent = 'Sprawdź numer'; scan.classList.add('is-found'); buzz(15); if (cam) video.pause(); }
  function openScan() { blurAll(); scan.classList.remove('is-found', 'torch', 'no-cam'); scanNum.textContent = ''; scanned = ''; scan.classList.add('is-open'); scan.setAttribute('aria-hidden', 'false');
    const run = ++scanRun; clearTimeout(S.scanT);
    startCam().then((cam) => { if (run !== scanRun) return;
      if (cam) scanLoop(run);
      // no camera (a computer, or access refused): the drawn card and the test scenario's number stand in
      else { scan.classList.add('no-cam'); } if (!cam) S.scanT = setTimeout(() => { if (run === scanRun) found(scenario().card, false); }, 1700); }); }
  function rescan() { scan.classList.remove('is-found'); scanNum.textContent = ''; scanned = ''; const run = ++scanRun; if (stream) { video.play().catch(() => {}); scanLoop(run); } else S.scanT = setTimeout(() => { if (run === scanRun) found(scenario().card, false); }, 1700); }
  function closeScan(use) { scanRun++; clearTimeout(S.scanT); scan.classList.remove('is-open'); scan.setAttribute('aria-hidden', 'true'); stopCam(); torch(false);
    if (use && scanned) { S.card = scanned; S.fresh = true; S.reveal = false; msg('card', ''); showBanner(''); cardView();
      if (!luhn(S.card)) msg('card', BAD_CARD); } }

  /* ---------- reset whenever the cover opens ---------- */
  const lead = $('.sheet__lead', first), leadOrig = lead.textContent;
  function syncLead() { lead.textContent = sheet.dataset.lv === 'segment' ? 'Użyj karty, która zbiera punkty, albo e-maila i hasła do konta.' : leadOrig; }
  new MutationObserver(syncLead).observe(sheet, { attributes: true, attributeFilter: ['data-lv'] });
  function reset() { syncLead(); stopKc(); Object.assign(S, { card: '', date: '', email: '', pass: '', remail: '', reveal: false, fresh: false, code: '', pin: '', pin1: '', pinShow: false, tries: 0, autofilled: false });
    S.stack = []; clearInterval(S.timer); clearTimeout(S.noteT); noteCtl.hide(); stopCam(); $$('.pane', panes).forEach((p) => { p.classList.remove('is-past'); p.classList.toggle('is-current', p === first); });
    $$('.lg-in, .lg-otp', sheet).forEach((i) => (i.value = '')); pass.reset();
    wheel.classList.remove('is-open'); closeBio(); closeNotice(); scan.classList.remove('is-open'); alertEl.classList.remove('is-on'); hudEl.classList.remove('is-on');
    S.cmail = ''; cIn.value = ''; cBox.checked = false; fieldMsg(cMail, ''); fieldMsg(cRules, ''); codeLead.textContent = codeLeadOrig;
    S.viaCard = false; fieldMsg(npF, ''); npShow.reset && npShow.reset(); npPaint();
    clearMsgs(); setMode('card'); cardView(); syncNav(); }
  /* ---------- variant B of the login path (Jarek, 10.12): first two tiles, card or e-mail, then only that form.
     The same screen in a "choosing" state, so every answer, the code, the PIN and the lock work in both variants ---------- */
  const flowB = () => localStorage.getItem('bc-login-flow') === 'pick';
  const titleEl = $('.sheet__title', first), opts = $('.lv--options', sheet);
  function setHead() { sheet.dataset.flow = flowB() ? 'pick' : 'tabs'; sheet.dataset.pick = flowB() && S.picking ? '1' : '';
    if (!flowB()) { titleEl.textContent = 'Witaj ponownie'; syncLead(); return; }
    if (S.picking) { titleEl.textContent = 'Jak chcesz się zalogować?'; lead.textContent = 'Wybierz sposób, a pola pokażemy w następnym kroku.'; }
    else if (S.mode === 'mail') { titleEl.textContent = 'Zaloguj się e-mailem'; lead.textContent = 'Adres e-mail i hasło do konta w Bezcennych Chwilach.'; }
    else { titleEl.textContent = 'Zaloguj się kartą'; lead.textContent = 'Numer karty, która zbiera punkty, i data urodzenia. Bez hasła.'; } }
  const body0 = $('.sheet__body', first);
  const slide = (dir) => body0.animate([{ opacity: 0, transform: `translateX(${dir * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  function setPick(on, anim) { S.picking = !!on && flowB(); setHead(); if (anim) slide(on ? -1 : 1); }
  if (opts) $$('.option', opts).forEach((b, i) => b.addEventListener('click', () => { if (!S.picking) return; setMode(i ? 'mail' : 'card'); setPick(false, true); }));
  // back from the form goes to the tiles first
  backBtn.addEventListener('click', (e) => { if (!S.stack.length && flowB() && !S.picking) { e.stopImmediatePropagation(); blurAll(); showBanner(''); clearMsgs(); setPick(true, true); } }, true);
  new MutationObserver(() => { if (!sheet.hidden) { reset(); setPick(flowB()); } }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  S.headReady = true; reset(); setPick(flowB());
  // for the desktop view's map
  // the help button in the header shows only while the lock screen is in front
  const helpBtn = $('.lg-help', sheet), lockPane = $('[data-lg-step="locked"]', panes);
  if (helpBtn && lockPane) { const syncHelp = () => { helpBtn.hidden = !lockPane.classList.contains('is-current'); };
    new MutationObserver(syncHelp).observe(lockPane, { attributes: true, attributeFilter: ['class'] }); syncHelp();
    helpBtn.addEventListener('click', () => toast('Infolinia programu: 22 000 00 00', 'info')); }
  sheet._jump = (id) => { reset(); if (id === 'code' || id === 'newpass') S.viaCard = true; setPick(id === 'pick'); if (id === 'pick') return; if (id === 'mail') return setMode('mail'); if (id === 'bio') return openBio();
    if (id === 'locked') { const t = new Date(Date.now() + 15 * 60000), at = $('[data-lock-at]', panes); if (at) at.textContent = `o ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`; }
    if (id === 'code') prepCode();   // straight from the map: a code has to exist, as after sending the form
    if (id && id !== 'main') go(id); };
  // the desktop panel shows a chosen answer at once: sample card and date go in, then "Zaloguj się" is pressed (Jarek, 09.12)
  sheet._demo = () => { reset(); setPick(false); S.card = scenario().card; S.date = '15041990'; S.reveal = true; cardView(); dateView(); clearMsgs(); showBanner('');
    setTimeout(() => submit.click(), 700); if (scKey() === 'locked') setTimeout(() => submit.click(), 700 + 2800); };
  // states to play from the desktop panel (Jarek, 09.12): sample data goes in and the screen answers, like a person typing
  const setVal = (inp, v) => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
  const W = (ms) => new Promise((r) => setTimeout(r, ms));
  sheet._state = async (k) => {
    // the card login: the panel's answer is set for this one go and put back afterwards, so typing by hand still follows the first digit
    if (k.startsWith('card-')) { const sc = k.slice(5); if (sc === 'empty') { reset(); setPick(false); await W(200); submit.click(); return; }
      localStorage.setItem('bc-login-sc', sc); sheet._demo(); setTimeout(() => localStorage.setItem('bc-login-sc', 'auto'), sc === 'locked' ? 4200 : 1600); return; }
    if (k.startsWith('mail-')) { reset(); setPick(false); S.autofilled = true; setMode('mail'); await W(350);
      if (k === 'mail-bad') { setVal(mailIn, 'anna.poczta.pl'); setVal(passIn, 'haslo-demo-2026'); } else if (k === 'mail-ok') { setVal(mailIn, 'anna@poczta.pl'); setVal(passIn, 'haslo-demo-2026'); }
      await W(250); submit.click(); return; }
    if (k.startsWith('code-')) { reset(); prepCode(); go('code'); await W(900);
      if (k === 'code-ok') return fillCode();
      const wrong = S.codeTarget === '111111' ? '222222' : '111111'; for (const ch of wrong) { codeKey(ch); await W(110); } return; }
    if (k.startsWith('pin-')) { reset(); go('pin'); await W(700);
      const seq = { 'pin-weak': '1111', 'pin-mismatch': '13572468', 'pin-ok': '13571357' }[k] || '';
      for (const ch of seq) { await pinKey(ch); await W(160); } return; }
    if (k.startsWith('reset-')) { reset(); go('reset'); await W(700); const ri = $('[data-f="remail"] .lg-in', panes);
      setVal(ri, k === 'reset-bad' ? 'anna@' : 'anna@poczta.pl'); await W(200); $('[data-act="sendlink"]', panes).click(); return; }
    if (k.startsWith('newpass-')) { reset(); S.viaCard = true; go('newpass'); await W(700); npIn.focus(); setVal(npIn, k === 'newpass-weak' ? 'haslo' : 'Chwile2026'); await W(300); return savePass(); }
    if (k.startsWith('complete-')) { reset(); go('complete'); await W(700);
      if (k === 'complete-ok') { setVal(cIn, 'anna@poczta.pl'); cBox.checked = true; cBox.dispatchEvent(new Event('change')); }
      await W(200); $('[data-complete]', cStep).click(); }
  };
  sheet._where = () => (bio.classList.contains('is-open') ? 'bio' : current() !== 'main' ? current() : S.picking ? 'pick' : S.mode === 'mail' ? 'mail' : 'main');
  return { reset };
}
