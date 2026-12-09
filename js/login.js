// Login with the Karta / E-mail switch, as tested on the phone.
// Every field uses the phone's own keyboard. Nothing is sent or stored: no <form>, no network, autocomplete off.
// Only e-mail and password fill themselves once per visit, like the keychain (Jarek, 09.12: saves typing in tests).
// The test scenario in the prototype panel decides what the "server" answers after Zaloguj się.
// Navigation follows iOS: the login is a full-screen cover (X closes all of it), inner steps are pushed
// (back chevron and the left-edge swipe go one step back), sheets follow the finger by their grabber.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MARK = '<svg viewBox="0 0 160 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
// Face ID glyph: four rounded corners, eyes, nose with a small hook, a soft smile
const FACE = '<g class="fx-corners"><path d="M3 8.2V6.4A3.4 3.4 0 0 1 6.4 3h1.8M15.8 3h1.8A3.4 3.4 0 0 1 21 6.4v1.8M21 15.8v1.8a3.4 3.4 0 0 1-3.4 3.4h-1.8M8.2 21H6.4A3.4 3.4 0 0 1 3 17.6v-1.8"/></g><g class="fx-face"><path d="M8.6 8.9v1.5M15.4 8.9v1.5M12.2 8.9v4.3c0 .55-.45 1-1 1h-.5M9 16.1c1.7 1.35 4.3 1.35 6 0"/></g>';
const IC = {
  torch: '<svg viewBox="0 0 24 24"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4l-1 9h-3l-1-9z"/></svg>',
  face: `<svg viewBox="0 0 24 24">${FACE}</svg>`,
  pin: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V8a4 4 0 018 0v2M8.5 15h.01M12 15h.01M15.5 15h.01"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
};
// Test scenarios (prototype panel): the answer after Zaloguj się. Age, impossible dates, a bad e-mail
// and a wrong code come from what is typed. The scan reads the scenario's card (it cannot read a real one).
export const SCENARIOS = {
  ok:       { label: 'Poprawne dane',         card: '5123456789010837' },
  badnum:   { label: 'Zły numer karty',       card: '5123456789010873' },
  notin:    { label: 'Karta spoza programu',  card: '5123456789014417' },
  mismatch: { label: 'Dane się nie zgadzają', card: '5123456789010837' },
  locked:   { label: 'Za dużo prób',          card: '5123456789010837' },
};
const scKey = () => (SCENARIOS[localStorage.getItem('bc-login-sc')] ? localStorage.getItem('bc-login-sc') : 'ok');
const scenario = () => SCENARIOS[scKey()];
const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
// a random test number would fail a real checksum, so the checksum error belongs to its own scenario
const luhn = () => scKey() !== 'badnum';
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const digits = (v) => v.replace(/\D/g, '');
const fmtCard = (d) => d.replace(/(\d{4})(?=\d)/g, '$1 ');
const fmtDate = (d) => (d.length > 4 ? `${d.slice(0, 2)} / ${d.slice(2, 4)} / ${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d);
function posAfter(str, n) { if (!n) return 0; let c = 0; for (let i = 0; i < str.length; i++) if (/\d/.test(str[i]) && ++c === n) return i + 1; return str.length; }
// keeps only digits, formats them and puts the cursor right after the digit you just typed
function maskInput(inp, max, fmt) { const raw = inp.value, at = inp.selectionStart == null ? raw.length : inp.selectionStart;
  const before = digits(raw.slice(0, at)).length, d = digits(raw).slice(0, max), v = fmt(d);
  if (v !== raw) { inp.value = v; const p = posAfter(v, Math.min(before, d.length)); try { inp.setSelectionRange(p, p); } catch (e) {} }
  return d; }
const IN = 'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"';

export function initLogin({ sheet, toJoin, toast, close, chrome }) {
  const block = $('.lv--segment', sheet); if (!block) return;
  const seg = $('.seg', block);
  block.innerHTML = '';
  block.appendChild(seg);
  block.insertAdjacentHTML('beforeend', `
    <div class="lg-banner-wrap"><div class="lg-banner"><div class="lg-banner__in"><span class="lg-banner__ic">!</span><p></p><button type="button" hidden></button></div></div></div>
    <div class="lg-panes">
      <div class="lg-pane" data-lg-pane="card">
        <div class="lg-field" data-f="card"><span class="lg-label">Numer karty</span>
          <label class="lg-box"><input class="lg-in lg-in--num" type="text" inputmode="numeric" name="bc-demo-n" placeholder="0000 0000 0000 0000" maxlength="19" enterkeyhint="next" ${IN} aria-label="Numer karty"><span class="lg-mark">${MARK}</span><button class="lg-chip" type="button" data-act="scan">Skanuj</button><button class="lg-chip" type="button" data-act="reveal" hidden>Pokaż</button></label>
          <div class="lg-msg"><p></p></div></div>
        <div class="lg-field" data-f="date"><span class="lg-label">Data urodzenia</span>
          <label class="lg-box"><input class="lg-in lg-in--num" type="text" inputmode="numeric" name="bc-demo-d" placeholder="DD / MM / RRRR" maxlength="14" enterkeyhint="done" ${IN} aria-label="Data urodzenia"><button class="lg-chip" type="button" data-act="wheel">Wybierz</button></label>
          <div class="lg-msg"><p></p></div></div>
      </div>
      <div class="lg-pane" data-lg-pane="mail" aria-hidden="true">
        <div class="lg-field" data-f="email"><span class="lg-label">E-mail</span>
          <label class="lg-box"><input class="lg-in" type="text" inputmode="email" name="bc-demo-mail" placeholder="nazwa@poczta.pl" enterkeyhint="next" ${IN} aria-label="E-mail"></label>
          <div class="lg-msg"><p></p></div></div>
        <div class="lg-field" data-f="pass"><span class="lg-label">Hasło</span>
          <label class="lg-box"><input class="lg-in" type="password" name="bc-demo-pass" placeholder="Hasło" enterkeyhint="go" ${IN} aria-label="Hasło"><button class="lg-chip" type="button" data-act="showpass" hidden>Pokaż</button></label>
          <div class="lg-msg"><p></p></div></div>
        <button class="lg-link" type="button" data-act="forgot">Nie pamiętasz hasła?</button>
      </div>
    </div>
    <button class="btn btn--dark lg-submit" type="button"><span>Zaloguj się</span></button>`);

  // inner steps (pushed): code, PIN, locked, reset, sent
  const panes = $('.panes', sheet), first = $('.pane', panes);
  const stepHTML = (id, body, foot = '') => `<div class="pane lg-step" data-lg-step="${id}"><div class="pane__scroll"><div class="sheet__body">${body}</div></div>${foot ? `<footer class="sheet__foot">${foot}</footer>` : ''}</div>`;
  const otpIn = (name, n, label, otc) => `<input class="lg-otp" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="${n}" name="${name}" ${otc ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} autocorrect="off" spellcheck="false" aria-label="${label}">`;
  panes.insertAdjacentHTML('beforeend',
    stepHTML('code', `<h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Wysłaliśmy 6-cyfrowy kod na adres przypisany do karty. Gdy przyjdzie, telefon podpowie go nad klawiaturą.</p>
      <div class="lg-code">${otpIn('bc-demo-code', 6, 'Kod z e-maila', true)}<div class="lg-code__group">${'<span class="lg-code__slot"></span>'.repeat(3)}</div><div class="lg-code__group">${'<span class="lg-code__slot"></span>'.repeat(3)}</div></div>
      <div class="lg-msg" data-code-msg><p>Ten kod nie pasuje albo wygasł.</p></div><button class="lg-resend" type="button" data-act="resend">Wyślij ponownie za 0:28</button>`) +
    stepHTML('pin', `<h1 class="sheet__title" data-pin-t>Ustaw PIN aplikacji</h1><p class="sheet__lead" data-pin-l>Wpisz 4 cyfry. Będziesz ich używać zamiast karty i daty.</p>
      <div class="lg-pin">${otpIn('bc-demo-pin', 4, 'PIN aplikacji')}${'<span></span>'.repeat(4)}</div><div class="lg-msg lg-msg--c" data-pin-msg><p>PIN-y się różnią. Ustaw go jeszcze raz.</p></div><button class="lg-pin__show" type="button" data-act="pinshow">Pokaż cyfry</button>`) +
    stepHTML('locked', `<span class="lg-big-ic">${IC.lock}</span><h1 class="sheet__title">Wstrzymaliśmy logowanie kartą</h1><p class="sheet__lead">Po kilku nieudanych próbach logowanie kartą wróci za 15 minut. Tak chronimy Twoje konto.</p>`,
      `<button class="btn btn--dark" type="button" data-act="tomail">Zaloguj się e-mailem</button><button class="lg-ghost" type="button" data-act="helpline">Kontakt z infolinią</button>`) +
    stepHTML('reset', `<h1 class="sheet__title">Ustaw nowe hasło</h1><p class="sheet__lead">Wyślemy link do ustawienia hasła na adres przypisany do konta.</p>
      <div class="lg-field" data-f="remail"><span class="lg-label">E-mail</span><label class="lg-box"><input class="lg-in" type="text" inputmode="email" name="bc-demo-remail" placeholder="nazwa@poczta.pl" enterkeyhint="send" ${IN} aria-label="E-mail"></label><div class="lg-msg"><p></p></div></div>`,
      `<button class="btn btn--dark" type="button" data-act="sendlink">Wyślij link</button>`) +
    stepHTML('sent', `<span class="lg-big-ic">${IC.mail}</span><h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Link do ustawienia hasła jest w wiadomości od Bezcennych Chwil. Jest ważny przez 30 minut.</p>`,
      `<button class="btn btn--dark" type="button" data-act="openmail">Otwórz pocztę</button><button class="lg-ghost" type="button" data-act="sendlink">Nie przyszło? Wyślij jeszcze raz</button>`));

  // overlays: date wheel, scan, Face ID / PIN choice, system alert, Face ID HUD, mail notification
  sheet.insertAdjacentHTML('beforeend', `
    <div class="lg-wheel" aria-hidden="true"><div class="lg-wheel__scrim"></div><div class="lg-wheel__sheet lg-dragpanel"><div class="lg-wheel__grab lg-handle"></div>
      <div class="lg-wheel__head lg-handle"><button class="lg-wheel__cancel" type="button">Anuluj</button><b>Data urodzenia</b><button class="lg-wheel__done" type="button">Gotowe</button></div>
      <div class="lg-wheel__cols"><span class="lg-wheel__band"></span>${['d', 'm', 'y'].map((c) => `<div class="lg-wheel__col" data-c="${c}"><div class="lg-wheel__drum"></div><div class="lg-wheel__scroll"><ul></ul></div></div>`).join('')}</div></div></div>
    <div class="lg-scan" aria-hidden="true"><video class="lg-scan__video" playsinline muted autoplay></video><div class="lg-scan__top"><button type="button" data-act="scanclose" aria-label="Zamknij">×</button></div>
      <div class="lg-scan__frame"><i></i><i></i><i></i><i></i><span class="lg-scan__card"></span><span class="lg-scan__line"></span><span class="lg-scan__num"></span></div>
      <p class="lg-scan__t">Umieść kartę w ramce</p><p class="lg-scan__s">Odczytamy tylko numer. Zdjęcie nie jest zapisywane.</p>
      <div class="lg-scan__bottom"><button class="lg-scan__torch" type="button" data-act="torch" aria-label="Latarka">${IC.torch}</button><button class="lg-scan__manual" type="button" data-act="manual">Wpisz numer ręcznie</button></div></div>
    <div class="lg-sheet" aria-hidden="true"><div class="lg-sheet__scrim"></div><div class="lg-sheet__in lg-dragpanel lg-handle"><div class="lg-wheel__grab"></div>
      <h2>Jak chcesz logować się następnym razem?</h2><p>Bez karty, daty i kodu z e-maila.</p>
      <button class="lg-opt" type="button" role="radio" aria-checked="true" data-opt="face"><span class="lg-opt__ic">${IC.face}</span><span><b>Face ID</b><small>Najszybciej</small></span><span class="lg-opt__radio"></span></button>
      <button class="lg-opt" type="button" role="radio" aria-checked="false" data-opt="pin"><span class="lg-opt__ic">${IC.pin}</span><span><b>PIN aplikacji</b><small>4 cyfry, gdy wolisz bez twarzy</small></span><span class="lg-opt__radio"></span></button>
      <button class="btn btn--dark" type="button" data-act="biocta">Włącz Face ID</button><button class="lg-ghost" type="button" data-act="bioskip">Nie teraz</button></div></div>
    <div class="ios-alert" aria-hidden="true" role="alertdialog"><div class="ios-alert__box"><div class="ios-alert__txt"><b>Czy zezwolić aplikacji „Bezcenne Chwile” na używanie Face ID?</b><p>Logujesz się jednym spojrzeniem, bez karty i daty.</p></div>
      <div class="ios-alert__btns"><button type="button" data-alert="no">Nie pozwalaj</button><button type="button" data-alert="ok">OK</button></div></div></div>
    <div class="ios-hud" aria-hidden="true"><div class="ios-hud__box"><svg class="ios-hud__g" viewBox="0 0 24 24">${FACE}<path class="fx-check" d="M7.2 12.6l3.2 3.2 6.6-7.4"/></svg><span>Face ID</span></div></div>
    <div class="ios-note" aria-hidden="true" role="status"><span class="ios-note__ic">${IC.mail}</span><span class="ios-note__body"><span class="ios-note__app">POCZTA<em>teraz</em></span><b>Bezcenne Chwile</b><span class="ios-note__msg"></span></span></div>`);

  const wheel = $('.lg-wheel', sheet), scan = $('.lg-scan', sheet), bio = $('.lg-sheet', sheet), alertEl = $('.ios-alert', sheet), hud = $('.ios-hud', sheet), note = $('.ios-note', sheet);
  // overlays must not start the cover's edge swipe
  [wheel, scan, bio, alertEl, hud, note].forEach((o) => o.addEventListener('pointerdown', (e) => e.stopPropagation()));
  // focusing a field makes the browser scroll layers that must stay put; only the pane inside may scroll
  const lockScroll = (el, keepY) => el.addEventListener('scroll', () => { if (el.scrollLeft) el.scrollLeft = 0; if (!keepY && el.scrollTop) el.scrollTop = 0; });
  [sheet, panes, block, ...$$('.pane, .lg-panes, .lg-pane, .sheet__body, .lg-code, .lg-pin', sheet)].forEach((el) => lockScroll(el, false));
  $$('.pane__scroll', sheet).forEach((el) => lockScroll(el, true));

  const F = {}; $$('.lg-field', sheet).forEach((el) => { F[el.dataset.f] = { el, inp: $('.lg-in', el), msg: $('.lg-msg', el) }; });
  const banner = $('.lg-banner-wrap', block), bannerP = $('p', banner), bannerBtn = $('button', banner);
  const submit = $('.lg-submit', block), backBtn = $('[data-step-back]', sheet);
  const S = sheet._lg = { card: '', date: '', email: '', pass: '', remail: '', reveal: false, fresh: false, showPass: false, mode: 'card', code: '', codeTarget: '', pin: '', pin1: '', pinShow: false, stack: [], tries: 0, autofilled: false };

  /* ---------- messages: they open space softly ---------- */
  function msg(f, text, info) { const m = F[f].msg; if (text) { $('p', m).textContent = text; m.classList.toggle('is-info', !!info); m.classList.add('is-on'); F[f].el.classList.toggle('is-error', !info); } else { m.classList.remove('is-on'); F[f].el.classList.remove('is-error'); } }
  function clearMsgs() { Object.keys(F).forEach((k) => msg(k, '')); showBanner(''); }
  function showBanner(text, action, fn) { if (!text) { banner.classList.remove('is-on'); return; } bannerP.textContent = text; bannerBtn.hidden = !action; bannerBtn.textContent = action || ''; bannerBtn.onclick = fn || null; banner.classList.add('is-on'); }
  function blurAll() { const a = document.activeElement; if (a && sheet.contains(a) && a.blur) a.blur(); }

  /* ---------- card number ---------- */
  const cardIn = F.card.inp, dateIn = F.date.inp;
  function cardView() { const d = S.card, focused = document.activeElement === cardIn, hide = !focused && d.length === 16 && !S.reveal && !S.fresh;
    const v = hide ? '•••• ' + d.slice(-4) : fmtCard(d); if (cardIn.value !== v) cardIn.value = v;
    F.card.el.classList.toggle('has-mark', /^[25]/.test(d));
    $('[data-act="scan"]', F.card.el).hidden = d.length > 0;
    const rv = $('[data-act="reveal"]', F.card.el); rv.hidden = !(d.length === 16 && !focused); rv.textContent = hide ? 'Pokaż' : 'Ukryj'; }
  // unmasked on focus: the cursor goes to the end, unless typing has already started
  cardIn.addEventListener('focus', () => { const was = cardIn.value; cardView(); if (cardIn.value === was) return; const v = cardIn.value, end = () => { if (cardIn.value === v) try { cardIn.setSelectionRange(v.length, v.length); } catch (e) {} }; end(); setTimeout(end, 0); });
  cardIn.addEventListener('blur', cardView);
  cardIn.addEventListener('input', () => { S.card = maskInput(cardIn, 16, fmtCard); S.fresh = false; msg('card', ''); showBanner(''); cardView();
    if (S.card.length === 16) { if (!luhn(S.card)) msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); else if (!S.date) dateIn.focus(); } });
  cardIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); dateIn.focus(); } });

  /* ---------- date of birth ---------- */
  function dateError(d) { if (d.length < 8) return 'Wpisz pełną datę: dzień, miesiąc i rok.'; const day = +d.slice(0, 2), mon = +d.slice(2, 4), yr = +d.slice(4);
    const dt = new Date(yr, mon - 1, day); if (mon < 1 || mon > 12 || dt.getDate() !== day || yr < 1900) return 'Taki dzień nie istnieje. Sprawdź datę.';
    const now = new Date(); let age = now.getFullYear() - yr; if (now.getMonth() < mon - 1 || (now.getMonth() === mon - 1 && now.getDate() < day)) age--;
    if (age < 18) return 'Program jest dla osób od 18 lat. Sprawdź rok urodzenia.'; return ''; }
  const dateView = () => { const v = fmtDate(S.date); if (dateIn.value !== v) dateIn.value = v; };
  dateIn.addEventListener('input', () => { S.date = maskInput(dateIn, 8, fmtDate); msg('date', ''); showBanner(''); if (S.fresh) { S.fresh = false; msg('card', ''); cardView(); }
    if (S.date.length === 8) { const e = dateError(S.date); if (e) msg('date', e); else setTimeout(() => dateIn.blur(), 180); } });
  dateIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); dateIn.blur(); } });

  /* ---------- e-mail and password (fill themselves once, like the keychain; then they are yours) ---------- */
  const mailIn = F.email.inp, passIn = F.pass.inp;
  function passView() { passIn.type = S.showPass ? 'text' : 'password'; const sp = $('[data-act="showpass"]', F.pass.el); sp.hidden = !S.pass; sp.textContent = S.showPass ? 'Ukryj' : 'Pokaż'; }
  let kc = null; // the running keychain fill
  function keychain() { S.autofilled = true; const steps = [[mailIn, 'email', 'nazwa@poczta.pl', 30], [passIn, 'pass', 'haslo-demo-2026', 26]]; let si = 0, i = 0;
    const tick = () => { if (!kc) return; const [inp, f, text, ms] = steps[si];
      if (i === 0 && si === 1) { kc.moving = true; inp.focus({ preventScroll: true }); kc.moving = false; }
      i++; inp.value = text.slice(0, i); S[f] = inp.value; try { inp.setSelectionRange(i, i); } catch (e) {} msg(f, ''); if (f === 'pass') passView();
      if (i < text.length) kc.t = setTimeout(tick, ms); else if (++si < steps.length) { i = 0; kc.t = setTimeout(tick, 240); } else kc = null; };
    kc = { t: setTimeout(tick, 200), moving: false }; }
  const stopKc = () => { if (kc) { clearTimeout(kc.t); kc = null; } };
  mailIn.addEventListener('focus', () => { if (!S.autofilled && !S.email && !S.pass) keychain(); });
  ['email', 'pass', 'remail'].forEach((f) => { const inp = F[f].inp;
    inp.addEventListener('beforeinput', (e) => { if (e.isTrusted) stopKc(); });
    inp.addEventListener('blur', () => { if (kc && !kc.moving) stopKc(); });
    inp.addEventListener('input', () => { S[f] = inp.value.trim(); msg(f, ''); showBanner(''); if (f === 'pass') passView(); });
    inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault();
      if (f === 'email') passIn.focus(); else if (f === 'pass') submit.click(); else $('[data-act="sendlink"]', panes).click(); }); });
  // Pokaż / Ukryj must not take the focus away, or the keyboard would drop
  $('[data-act="showpass"]', F.pass.el).addEventListener('pointerdown', (e) => e.preventDefault());
  const mailError = (m) => (!m ? 'Wpisz adres e-mail.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? '' : 'To nie wygląda na adres e-mail. Sprawdź, czy ma @ i domenę.');

  // tapping the empty part of the screen puts the keyboard away (as on iOS)
  $('.pane__scroll', first).addEventListener('click', (e) => { if (!e.target.closest('.lg-box, .seg, button, a')) blurAll(); });

  /* ---------- buttons ---------- */
  sheet.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a || !sheet.contains(a)) return; const act = a.dataset.act;
    if (act === 'scan') openScan(); else if (act === 'reveal') { S.reveal = !S.reveal; cardView(); }
    else if (act === 'wheel') openWheel(); else if (act === 'showpass') { e.preventDefault(); S.showPass = !S.showPass; passView(); }
    else if (act === 'forgot') { blurAll(); stopKc(); S.remail = S.email; F.remail.inp.value = S.email; msg('remail', ''); go('reset'); }
    else if (act === 'sendlink') { if (current() === 'sent') return toast('Wysłaliśmy link jeszcze raz'); blurAll(); const er = mailError(S.remail); if (er) { msg('remail', er); buzz(20); return; } go('sent'); }
    else if (act === 'openmail') toast('Tu otworzy się aplikacja poczty');
    else if (act === 'tomail') { backTo(); setMode('mail'); } else if (act === 'helpline') toast('Infolinia programu: 22 000 00 00');
    else if (act === 'resend') resend(); else if (act === 'pinshow') { S.pinShow = !S.pinShow; a.textContent = S.pinShow ? 'Ukryj cyfry' : 'Pokaż cyfry'; renderPin(); }
    else if (act === 'torch') { const on = !scan.classList.contains('torch'); scan.classList.toggle('torch', on); torch(on); } else if (act === 'scanclose') closeScan(false); else if (act === 'manual') { closeScan(false); cardIn.focus(); }
    else if (act === 'biocta') bioGo(); else if (act === 'bioskip') finish(); });

  /* ---------- Karta / E-mail switch ---------- */
  function setMode(m) { S.mode = m; blurAll(); stopKc(); showBanner('');
    $$('.lg-pane', block).forEach((p) => p.setAttribute('aria-hidden', String(p.dataset.lgPane !== m)));
    const b = $(`.seg button[data-seg="${m}"]`, block); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }
  $$('.seg button', block).forEach((b) => b.addEventListener('click', () => { if (S.mode !== b.dataset.seg) setMode(b.dataset.seg); }));

  /* ---------- submit: nothing is ever greyed out ---------- */
  submit.addEventListener('click', () => { clearMsgs(); let bad = false;
    if (S.mode === 'card') {
      if (!S.card) { msg('card', 'Wpisz numer karty albo go zeskanuj.'); bad = true; } else if (S.card.length < 16) { msg('card', 'Numer karty ma 16 cyfr.'); bad = true; } else if (!luhn(S.card)) { msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); bad = true; }
      if (!S.date) { msg('date', 'Wpisz datę urodzenia.'); bad = true; } else { const e = dateError(S.date); if (e) { msg('date', e); bad = true; } }
    } else { const er = mailError(S.email); if (er) { msg('email', er); bad = true; } if (!S.pass) { msg('pass', 'Wpisz hasło.'); bad = true; } }
    if (bad) { blurAll(); buzz(20); return; }
    const k = scKey(); let out = 'code';
    if (S.mode === 'mail') out = 'bio'; else if (k === 'notin') out = 'notin'; else if (k === 'locked') { S.tries++; out = S.tries >= 2 ? 'locked' : 'mismatch'; } else if (k === 'mismatch') out = 'mismatch';
    // the code field takes the focus inside this tap, so the keyboard stays up for the next step
    if (out === 'code') { prepCode(); codeIn.focus({ preventScroll: true }); } else blurAll();
    submit.classList.add('is-busy'); $('span', submit).textContent = 'Sprawdzamy';
    setTimeout(() => { submit.classList.remove('is-busy'); $('span', submit).textContent = 'Zaloguj się';
      if (out === 'bio') return openBio();
      if (out === 'notin') return showBanner('Ta karta nie jest jeszcze w programie. Sprawdź numer albo dołącz tą kartą.', 'Dołącz tą kartą', () => toJoin());
      if (out === 'locked') return go('locked');
      if (out === 'mismatch') return showBanner('Numer karty albo data urodzenia się nie zgadzają. Sprawdź oba pola.', 'Zaloguj się e-mailem', () => setMode('mail'));
      go('code'); }, 750); });

  /* ---------- inner steps: pushed from the right, back goes one step ---------- */
  const current = () => S.stack[S.stack.length - 1] || 'main';
  const paneOf = (id) => (id === 'main' ? first : $(`[data-lg-step="${id}"]`, panes));
  const syncNav = () => { backBtn.hidden = !S.stack.length; };
  function go(id) { const a = document.activeElement; if (a && a.classList && a.classList.contains('lg-in')) a.blur();
    const from = paneOf(current()); S.stack.push(id); from.classList.remove('is-current'); from.classList.add('is-past'); const to = paneOf(id); to.classList.remove('is-past'); requestAnimationFrame(() => to.classList.add('is-current'));
    syncNav(); if (id === 'code') { countdown(); clearTimeout(S.noteT); S.noteT = setTimeout(() => showNote(), 1300); } }
  function back() { if (!S.stack.length) return false; const leaving = S.stack.pop(); const from = paneOf(leaving); from.classList.remove('is-current'); const to = paneOf(current()); to.classList.remove('is-past'); to.classList.add('is-current');
    if (leaving === 'code') { codeIn.blur(); hideNote(); clearTimeout(S.noteT); clearInterval(S.timer); } if (leaving === 'pin') pinIn.blur();
    syncNav(); return true; }
  function backTo() { while (S.stack.length) back(); }
  backBtn.addEventListener('click', (e) => { if (S.stack.length) { e.stopImmediatePropagation(); back(); } }, true);
  // the cover's edge swipe (app.js) asks this for the panes it drags
  sheet._nav = { depth: () => S.stack.length, cur: () => paneOf(current()), prev: () => paneOf(S.stack.length > 1 ? S.stack[S.stack.length - 2] : 'main'), back };

  /* ---------- e-mail code: arrives as a notification; tap it or type it ---------- */
  const codeEl = $('.lg-code', panes), codeIn = $('.lg-otp', codeEl), slots = $$('.lg-code__slot', codeEl), codeMsg = $('[data-code-msg]', panes), resendBtn = $('[data-act="resend"]', panes);
  const newCode = () => String(100000 + Math.floor(Math.random() * 900000));
  function renderCode(newIdx = -1) { const on = document.activeElement === codeIn;
    slots.forEach((s, i) => { s.innerHTML = i < S.code.length ? `<span class="${i === newIdx ? 'new' : ''}">${S.code[i]}</span>` : (i === S.code.length && on ? '' : '<span class="lg-ph">•</span>'); s.classList.toggle('is-caret', on && i === S.code.length); }); }
  function prepCode() { S.codeTarget = newCode(); S.code = ''; codeIn.value = ''; codeEl.classList.remove('is-bad', 'is-good'); codeMsg.classList.remove('is-on'); renderCode(); }
  codeIn.addEventListener('focus', () => renderCode()); codeIn.addEventListener('blur', () => renderCode());
  codeIn.addEventListener('input', () => { const d = digits(codeIn.value).slice(0, 6); if (codeIn.value !== d) codeIn.value = d; const grew = d.length > S.code.length; S.code = d;
    codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on'); renderCode(grew ? d.length - 1 : -1); if (d.length === 6) checkCode(); });
  function countdown() { let s = 28; resendBtn.classList.remove('is-ready'); resendBtn.textContent = 'Wyślij ponownie za 0:28'; clearInterval(S.timer); S.timer = setInterval(() => { s--; if (s <= 0) { clearInterval(S.timer); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij ponownie'; } else resendBtn.textContent = `Wyślij ponownie za 0:${String(s).padStart(2, '0')}`; }, 1000); }
  function resend() { if (!resendBtn.classList.contains('is-ready') && !codeMsg.classList.contains('is-on')) return; prepCode(); codeIn.focus({ preventScroll: true }); countdown(); hideNote(); clearTimeout(S.noteT); S.noteT = setTimeout(() => showNote(), 1100); }
  async function fillCode() { codeIn.focus({ preventScroll: true }); S.code = ''; codeIn.value = ''; for (const ch of S.codeTarget) { S.code += ch; codeIn.value = S.code; renderCode(S.code.length - 1); await wait(70); } checkCode(); }
  async function checkCode() { await wait(360);
    if (S.code === S.codeTarget) { codeEl.classList.add('is-good'); codeIn.blur(); hideNote(); clearInterval(S.timer); setTimeout(openBio, 520); return; }
    // wrong: the row shakes, small and dying away (lab: Code Input), then the digits leave from the right
    buzz([20, 40, 20]); codeEl.classList.add('is-bad');
    const f = [{ transform: 'translateX(0)' }]; for (let i = 0; i < 4; i++) { const a = 8 * (1 - i / 4); f.push({ transform: `translateX(${i % 2 ? a : -a}px)` }); } f.push({ transform: 'translateX(0)' });
    await codeEl.animate(f, { duration: 440, easing: 'cubic-bezier(.36,.07,.19,.97)' }).finished; await wait(260);
    for (let i = 5; i >= 0; i--) { S.code = S.code.slice(0, i); codeIn.value = S.code; renderCode(); await wait(40); }
    codeMsg.classList.add('is-on'); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij nowy kod'; clearInterval(S.timer); }

  // the notification slides in from the top; tap fills the code, a flick up puts it away
  function showNote() { if (current() !== 'code') return; $('.ios-note__msg', note).textContent = `Twój kod logowania: ${S.codeTarget.slice(0, 3)} ${S.codeTarget.slice(3)}. Nie podawaj go nikomu.`;
    note.style.removeProperty('--ny'); note.classList.add('is-on'); note.setAttribute('aria-hidden', 'false'); clearTimeout(S.noteHide); S.noteHide = setTimeout(hideNote, 9000); }
  function hideNote() { note.classList.remove('is-on'); note.setAttribute('aria-hidden', 'true'); note.style.removeProperty('--ny'); }
  { let g = null;
    note.addEventListener('pointerdown', (e) => { g = { y: e.clientY, dy: 0 }; note.classList.add('is-drag'); note.setPointerCapture(e.pointerId); });
    note.addEventListener('pointermove', (e) => { if (!g) return; g.dy = e.clientY - g.y; const dy = g.dy < 0 ? g.dy : 14 * (1 - Math.exp(-g.dy / 40)); note.style.setProperty('--ny', `${dy}px`); });
    const end = () => { if (!g) return; const dy = g.dy; g = null; note.classList.remove('is-drag'); if (dy < -24) hideNote(); else { note.style.removeProperty('--ny'); if (Math.abs(dy) < 6) { hideNote(); fillCode(); } } };
    note.addEventListener('pointerup', end); note.addEventListener('pointercancel', end); }

  /* ---------- Face ID or PIN ---------- */
  let bioChoice = 'face';
  $$('.lg-opt', bio).forEach((o) => o.addEventListener('click', () => { bioChoice = o.dataset.opt; $$('.lg-opt', bio).forEach((x) => x.setAttribute('aria-checked', String(x === o))); $('[data-act="biocta"]', bio).textContent = bioChoice === 'face' ? 'Włącz Face ID' : 'Ustaw PIN'; }));
  $('.lg-sheet__scrim', bio).addEventListener('click', () => finish());
  function openBio() { bio.classList.add('is-open'); bio.setAttribute('aria-hidden', 'false'); }
  function closeBio() { bio.classList.remove('is-open'); bio.setAttribute('aria-hidden', 'true'); }
  function bioGo() {
    if (bioChoice === 'pin') { closeBio(); S.pin = ''; S.pin1 = ''; pinIn.value = ''; pinStage(1); renderPin(); pinIn.focus({ preventScroll: true }); go('pin'); return; }
    // the system asks first (as iOS does on the first use of Face ID), then the scan runs in its own HUD
    closeBio(); setTimeout(() => { alertEl.classList.add('is-on'); alertEl.setAttribute('aria-hidden', 'false'); }, 300); }
  $$('[data-alert]', alertEl).forEach((b) => b.addEventListener('click', () => { alertEl.classList.remove('is-on'); alertEl.setAttribute('aria-hidden', 'true');
    if (b.dataset.alert === 'no') return setTimeout(() => finish('Face ID włączysz później w ustawieniach konta'), 250);
    setTimeout(runHud, 260); }));
  function runHud() { hud.classList.remove('is-run', 'is-done'); hud.classList.add('is-on'); void hud.offsetWidth; hud.classList.add('is-run');
    setTimeout(() => { hud.classList.add('is-done'); buzz(12); }, 1250);
    setTimeout(() => { hud.classList.remove('is-on'); finish(); }, 2150); }
  // PIN: type it, type it again
  const pinBox = $('.lg-pin', panes), pinIn = $('.lg-otp', pinBox), pinSlots = $$('.lg-pin span', panes), pinMsg = $('[data-pin-msg]', panes);
  function pinStage(n) { $('[data-pin-t]', panes).textContent = n === 1 ? 'Ustaw PIN aplikacji' : 'Powtórz PIN'; $('[data-pin-l]', panes).textContent = n === 1 ? 'Wpisz 4 cyfry. Będziesz ich używać zamiast karty i daty.' : 'Wpisz te same 4 cyfry jeszcze raz.'; }
  function renderPin() { pinSlots.forEach((s, i) => { s.classList.toggle('is-set', i < S.pin.length); s.classList.toggle('is-caret', document.activeElement === pinIn && i === S.pin.length); s.innerHTML = i < S.pin.length ? (S.pinShow ? S.pin[i] : '<i></i>') : ''; }); }
  pinIn.addEventListener('focus', renderPin); pinIn.addEventListener('blur', renderPin);
  pinIn.addEventListener('input', async () => { const d = digits(pinIn.value).slice(0, 4); if (pinIn.value !== d) pinIn.value = d; S.pin = d; pinMsg.classList.remove('is-on'); renderPin(); if (d.length < 4) return;
    await wait(300);
    if (!S.pin1) { S.pin1 = d; S.pin = ''; pinIn.value = ''; pinStage(2); renderPin(); return; }
    if (d === S.pin1) { pinIn.blur(); return finish('PIN ustawiony'); }
    buzz([20, 40, 20]); await pinBox.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }], { duration: 440 }).finished;
    S.pin = ''; S.pin1 = ''; pinIn.value = ''; pinStage(1); renderPin(); pinMsg.classList.add('is-on'); });

  /* ---------- after logging in: the cover closes and the dashboard becomes the new root ---------- */
  const root = sheet.parentElement;
  root.insertAdjacentHTML('beforeend', `<section class="lg-home" hidden aria-label="Pulpit"><div class="lg-home__scroll">
      <div class="lg-dash__top"><div><small>Bezcenne Chwile</small><h1 class="sheet__title">Cześć!</h1></div><button class="lg-dash__out" type="button" data-home="out">Wyloguj</button></div>
      <div class="lg-sk lg-sk--goal"><span class="sk sk--s"></span><span class="sk sk--l"></span><span class="sk sk--bar"></span></div>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk-tiles"><span class="lg-sk"></span><span class="lg-sk"></span></div></div>
    <nav class="lg-tabbar">${['Start', 'Nagrody', 'Partnerzy', 'Konto'].map((t, i) => `<span class="${i === 0 ? 'is-on' : ''}"><i></i>${t}</span>`).join('')}</nav></section>`);
  const home = root.lastElementChild;
  function finish(txt) { closeBio(); home.hidden = false; home.classList.remove('is-out'); close(); setTimeout(() => { chrome && chrome(true); if (txt) toast(txt); }, 40); }
  $('[data-home="out"]', home).addEventListener('click', () => { home.classList.add('is-out'); chrome && chrome(false); setTimeout(() => { home.hidden = true; home.classList.remove('is-out'); }, 320); });

  /* ---------- sheets follow the finger by their grabber: down moves, up stretches ---------- */
  function dragSheet(rootEl, panel, onClose) { let g = null;
    panel.addEventListener('pointerdown', (e) => { if (e.target.closest('button, input, .lg-wheel__cols')) return;
      g = { y: e.clientY, t: performance.now(), dy: 0, pb: parseFloat(getComputedStyle(panel).paddingBottom) }; rootEl.classList.add('is-drag'); panel.setPointerCapture(e.pointerId); });
    panel.addEventListener('pointermove', (e) => { if (!g) return; const dy = e.clientY - g.y; g.dy = dy;
      if (dy >= 0) { panel.style.transform = `translateY(${dy}px)`; panel.style.paddingBottom = ''; }
      else { panel.style.transform = 'translateY(0)'; panel.style.paddingBottom = `${g.pb + 110 * (1 - Math.exp(-(-dy) / 200))}px`; } });
    const end = () => { if (!g) return; const { dy, t } = g; g = null; rootEl.classList.remove('is-drag'); const v = dy / Math.max(1, performance.now() - t);
      panel.style.transform = ''; panel.style.paddingBottom = ''; if (dy > 90 || (dy > 24 && v > 0.55)) onClose(); };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end); }

  /* ---------- date wheel: a drum like iOS; the scroller is invisible, the drum is drawn beside it ---------- */
  const ROW = 36, R = 126, SL = 6;
  const YEARS = []; for (let y = 1925; y <= 2026; y++) YEARS.push(y);
  const cols = {};
  [['d', Array.from({ length: 31 }, (_, i) => String(i + 1))], ['m', MONTHS], ['y', YEARS.map(String)]].forEach(([c, items]) => {
    const el = $(`[data-c="${c}"]`, wheel), sc = $('.lg-wheel__scroll', el), drum = $('.lg-wheel__drum', el);
    $('ul', sc).innerHTML = items.map((t) => `<li>${t}</li>`).join('');
    drum.innerHTML = '<span></span>'.repeat(SL * 2 + 1);
    cols[c] = { el, sc, items, slots: [...drum.children], sel: 0, maxDay: 31 };
    sc.addEventListener('scroll', () => { cancelAnimationFrame(cols[c].raf); cols[c].raf = requestAnimationFrame(() => { paint(c); if (c !== 'd') { updateMax(); paint('d'); } settle(); }); }, { passive: true });
    sc.addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li) return; sc.scrollTo({ top: [...li.parentNode.children].indexOf(li) * ROW, behavior: 'smooth' }); }); });
  function paint(c) { const col = cols[c], f = col.sc.scrollTop / ROW, sel = Math.round(f); col.sel = Math.max(0, Math.min(col.items.length - 1, sel));
    col.slots.forEach((s, k) => { const i = sel + k - SL, th = ((i - f) * ROW) / R;
      if (i < 0 || i >= col.items.length || Math.abs(th) > 1.45) { s.style.visibility = 'hidden'; return; }
      s.style.visibility = ''; if (s._i !== i) { s.textContent = col.items[i]; s._i = i; }
      s.style.transform = `translateY(${(R * Math.sin(th)).toFixed(2)}px) rotateX(${(-th).toFixed(4)}rad)`;
      s.style.opacity = Math.max(0.1, Math.cos(th) ** 1.8).toFixed(3);
      s.classList.toggle('is-off', c === 'd' && i >= col.maxDay); }); }
  const updateMax = () => { cols.d.maxDay = new Date(YEARS[cols.y.sel], cols.m.sel + 1, 0).getDate(); };
  let settleT = 0; function settle() { clearTimeout(settleT); settleT = setTimeout(() => { if (cols.d.sel >= cols.d.maxDay) cols.d.sc.scrollTo({ top: (cols.d.maxDay - 1) * ROW, behavior: 'smooth' }); }, 180); }
  function openWheel() { blurAll(); const d = S.date.length === 8 && !dateError(S.date) ? S.date : '15061990';
    const set = { d: +d.slice(0, 2) - 1, m: +d.slice(2, 4) - 1, y: Math.max(0, YEARS.indexOf(+d.slice(4))) };
    // place and draw every column before the sheet moves, so nothing jumps while it slides in
    Object.entries(set).forEach(([k, i]) => { cols[k].sc.scrollTop = i * ROW; cols[k].sel = i; }); updateMax(); ['m', 'y', 'd'].forEach(paint);
    wheel.classList.add('is-open'); wheel.setAttribute('aria-hidden', 'false'); }
  function closeWheel() { wheel.classList.remove('is-open'); wheel.setAttribute('aria-hidden', 'true'); }
  $('.lg-wheel__done', wheel).addEventListener('click', () => { const m = cols.m.sel + 1, y = YEARS[cols.y.sel], d = Math.min(cols.d.sel + 1, new Date(y, m, 0).getDate());
    S.date = String(d).padStart(2, '0') + String(m).padStart(2, '0') + y; dateView(); closeWheel(); msg('date', ''); showBanner(''); const e = dateError(S.date); if (e) setTimeout(() => msg('date', e), 300); });
  $('.lg-wheel__scrim', wheel).addEventListener('click', closeWheel); $('.lg-wheel__cancel', wheel).addEventListener('click', closeWheel);
  dragSheet(wheel, $('.lg-wheel__sheet', wheel), closeWheel);
  dragSheet(bio, $('.lg-sheet__in', bio), () => finish());

  /* ---------- card scan: the real back camera shows the card; the number read is the test scenario's ---------- */
  const video = $('.lg-scan__video', scan); let stream = null;
  async function startCam() { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      video.srcObject = stream; await video.play().catch(() => {}); scan.classList.add('has-cam'); return true; } catch (e) { return false; } }
  function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } video.srcObject = null; scan.classList.remove('has-cam'); }
  async function torch(on) { const t = stream && stream.getVideoTracks()[0]; if (!t || !t.getCapabilities || !t.getCapabilities().torch) return false; try { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch (e) { return false; } }
  function openScan() { blurAll(); scan.classList.remove('is-found', 'torch'); $('.lg-scan__num', scan).textContent = ''; scan.classList.add('is-open'); scan.setAttribute('aria-hidden', 'false');
    clearTimeout(S.scanT); const t0 = performance.now();
    startCam().then((cam) => { const w = cam ? 2600 : 1700; S.scanT = setTimeout(() => { if (!scan.classList.contains('is-open')) return;
      $('.lg-scan__num', scan).textContent = cam ? 'Odczytano numer' : fmtCard(scenario().card); scan.classList.add('is-found'); buzz(15); S.scanT = setTimeout(() => closeScan(true), 1000); }, Math.max(0, w - (performance.now() - t0))); }); }
  function closeScan(found) { clearTimeout(S.scanT); scan.classList.remove('is-open'); scan.setAttribute('aria-hidden', 'true'); stopCam(); torch(false);
    if (found) { S.card = scenario().card; S.fresh = true; S.reveal = false; msg('card', ''); showBanner(''); cardView();
      if (!luhn(S.card)) msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); else msg('card', 'Odczytany ze skanu. Dotknij, żeby poprawić.', true); } }

  /* ---------- reset whenever the cover opens ---------- */
  const lead = $('.sheet__lead', first), leadOrig = lead.textContent;
  function syncLead() { lead.textContent = sheet.dataset.lv === 'segment' ? 'Użyj karty, która zbiera punkty, albo e-maila i hasła do konta.' : leadOrig; }
  new MutationObserver(syncLead).observe(sheet, { attributes: true, attributeFilter: ['data-lv'] });
  function reset() { syncLead(); stopKc(); Object.assign(S, { card: '', date: '', email: '', pass: '', remail: '', reveal: false, fresh: false, showPass: false, code: '', pin: '', pin1: '', pinShow: false, tries: 0, autofilled: false });
    S.stack = []; clearInterval(S.timer); clearTimeout(S.noteT); hideNote(); stopCam(); $$('.pane', panes).forEach((p) => { p.classList.remove('is-past'); p.classList.toggle('is-current', p === first); });
    $$('.lg-in, .lg-otp', sheet).forEach((i) => (i.value = '')); passIn.type = 'password';
    closeWheel(); closeBio(); scan.classList.remove('is-open'); alertEl.classList.remove('is-on'); hud.classList.remove('is-on');
    clearMsgs(); setMode('card'); cardView(); passView(); syncNav(); }
  new MutationObserver(() => { if (!sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
  return { reset };
}
