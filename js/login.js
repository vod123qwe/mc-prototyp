// Login with the Karta / E-mail switch, as tested on the phone.
// Everything is typed by the user, naturally (Jarek, 09.12). Nothing is sent or stored: no <form>, no network,
// autocomplete off; the card and date use a keypad drawn here, so the phone never offers saved cards.
// The test scenario in the prototype panel only decides what the "server" answers after Zaloguj się.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MARK = '<svg viewBox="0 0 160 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
const IC = {
  torch: '<svg viewBox="0 0 24 24"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4l-1 9h-3l-1-9z"/></svg>',
  face: '<svg viewBox="0 0 24 24"><path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a4 4 0 005 0"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V8a4 4 0 018 0v2M8.5 15h.01M12 15h.01M15.5 15h.01"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
};
// Test scenarios (prototype panel): the answer after Zaloguj się. Age, impossible dates and a wrong
// e-mail code come from what is typed. The scan reads the scenario's card (it cannot read a real one).
export const SCENARIOS = {
  ok:       { label: 'Poprawne dane',         card: '5123456789010837' },
  badnum:   { label: 'Zły numer karty',       card: '5123456789010873' },
  notin:    { label: 'Karta spoza programu',  card: '5123456789014417' },
  mismatch: { label: 'Dane się nie zgadzają', card: '5123456789010837' },
  locked:   { label: 'Za dużo prób',          card: '5123456789010837' },
};
const scenario = () => SCENARIOS[localStorage.getItem('bc-login-sc')] || SCENARIOS.ok;
const scKey = () => (SCENARIOS[localStorage.getItem('bc-login-sc')] ? localStorage.getItem('bc-login-sc') : 'ok');
const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const realLuhn = (n) => { let s = 0; [...n].reverse().forEach((d, i) => { let v = +d; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; }); return s % 10 === 0; };
const luhn = (n) => (scKey() === 'badnum' ? false : n.length === 16 || realLuhn(n));
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

export function initLogin({ sheet, toJoin, toast }) {
  const block = $('.lv--segment', sheet); if (!block) return;
  const seg = $('.seg', block);
  block.innerHTML = '';
  block.appendChild(seg);
  block.insertAdjacentHTML('beforeend', `
    <div class="lg-banner-wrap"><div class="lg-banner"><div class="lg-banner__in"><span class="lg-banner__ic">!</span><p></p><button type="button" hidden></button></div></div></div>
    <div class="lg-panes">
      <div class="lg-pane" data-lg-pane="card">
        <div class="lg-field" data-f="card"><span class="lg-label">Numer karty</span>
          <div class="lg-box" role="textbox" tabindex="0" aria-label="Numer karty"><span class="lg-val"></span><span class="lg-caret"></span><span class="lg-mark">${MARK}</span><button class="lg-chip" type="button" data-act="scan">Skanuj</button><button class="lg-chip" type="button" data-act="reveal" hidden>Pokaż</button></div>
          <div class="lg-msg"><p></p></div></div>
        <div class="lg-field" data-f="date"><span class="lg-label">Data urodzenia</span>
          <div class="lg-box" role="textbox" tabindex="0" aria-label="Data urodzenia"><span class="lg-val"></span><span class="lg-caret"></span><button class="lg-chip" type="button" data-act="wheel">Wybierz</button></div>
          <div class="lg-msg"><p></p></div></div>
      </div>
      <div class="lg-pane" data-lg-pane="mail" aria-hidden="true">
        <div class="lg-field" data-f="email"><span class="lg-label">E-mail</span>
          <label class="lg-box lg-box--in"><input class="lg-in" type="email" inputmode="email" name="bc-demo-mail" placeholder="nazwa@poczta.pl" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="E-mail"></label>
          <div class="lg-msg"><p></p></div></div>
        <div class="lg-field" data-f="pass"><span class="lg-label">Hasło</span>
          <label class="lg-box lg-box--in"><input class="lg-in" type="password" name="bc-demo-pass" placeholder="Hasło" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Hasło"><button class="lg-chip" type="button" data-act="showpass" hidden>Pokaż</button></label>
          <div class="lg-msg"><p></p></div></div>
        <button class="lg-link" type="button" data-act="forgot">Nie pamiętasz hasła?</button>
      </div>
    </div>
    <button class="btn btn--dark lg-submit" type="button"><span>Zaloguj się</span></button>`);

  // inner steps (code, PIN, done, locked, reset, sent) live next to the first pane
  const panes = $('.panes', sheet), first = $('.pane', panes);
  const stepHTML = (id, body, foot = '') => `<div class="pane lg-step" data-lg-step="${id}"><div class="pane__scroll"><div class="sheet__body">${body}</div></div>${foot ? `<footer class="sheet__foot">${foot}</footer>` : ''}</div>`;
  panes.insertAdjacentHTML('beforeend',
    stepHTML('code', `<h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Wysłaliśmy 6-cyfrowy kod na adres przypisany do karty. Gdy przyjdzie, podpowiemy go nad klawiaturą.</p>
      <div class="lg-code" role="textbox" tabindex="0" aria-label="Kod z e-maila"><div class="lg-code__group">${'<span class="lg-code__slot"></span>'.repeat(3)}</div><div class="lg-code__group">${'<span class="lg-code__slot"></span>'.repeat(3)}</div></div>
      <div class="lg-msg" data-code-msg><p>Ten kod nie pasuje albo wygasł.</p></div><button class="lg-resend" type="button" data-act="resend">Wyślij ponownie za 0:28</button>`) +
    stepHTML('pin', `<h1 class="sheet__title">Ustaw PIN aplikacji</h1><p class="sheet__lead">Wpisz 4 cyfry. Będziesz ich używać zamiast karty i daty.</p>
      <div class="lg-pin">${'<span></span>'.repeat(4)}</div><button class="lg-pin__show" type="button" data-act="pinshow">Pokaż cyfry</button>`) +
    stepHTML('dash', `<div class="lg-dash__top"><div><small>Bezcenne Chwile</small><h1 class="sheet__title">Cześć!</h1></div><button class="lg-dash__out" type="button" data-act="logout">Wyloguj</button></div>
      <div class="lg-sk lg-sk--goal"><span class="sk sk--s"></span><span class="sk sk--l"></span><span class="sk sk--bar"></span></div>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk lg-sk--row"><span class="sk sk--ic"></span><span class="sk-col"><span class="sk sk--m"></span><span class="sk sk--s"></span></span></div>
      <div class="lg-sk-tiles"><span class="lg-sk"></span><span class="lg-sk"></span></div>`,
      `<nav class="lg-tabbar">${['Start', 'Nagrody', 'Partnerzy', 'Konto'].map((t, i) => `<span class="${i === 0 ? 'is-on' : ''}"><i></i>${t}</span>`).join('')}</nav>`) +
    stepHTML('locked', `<span class="lg-big-ic">${IC.lock}</span><h1 class="sheet__title">Wstrzymaliśmy logowanie kartą</h1><p class="sheet__lead">Po kilku nieudanych próbach logowanie kartą wróci za 15 minut. Tak chronimy Twoje konto.</p>`,
      `<button class="btn btn--dark" type="button" data-act="tomail">Zaloguj się e-mailem</button><button class="lg-ghost" type="button" data-act="helpline">Kontakt z infolinią</button>`) +
    stepHTML('reset', `<h1 class="sheet__title">Ustaw nowe hasło</h1><p class="sheet__lead">Wyślemy link do ustawienia hasła na adres przypisany do konta.</p>
      <div class="lg-field" data-f="remail"><span class="lg-label">E-mail</span><label class="lg-box lg-box--in"><input class="lg-in" type="email" inputmode="email" name="bc-demo-remail" placeholder="nazwa@poczta.pl" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="E-mail"></label><div class="lg-msg"><p></p></div></div>`,
      `<button class="btn btn--dark" type="button" data-act="sendlink">Wyślij link</button>`) +
    stepHTML('sent', `<span class="lg-big-ic">${IC.mail}</span><h1 class="sheet__title">Sprawdź pocztę</h1><p class="sheet__lead">Link do ustawienia hasła jest w wiadomości od Bezcennych Chwil. Jest ważny przez 30 minut.</p>`,
      `<button class="btn btn--dark" type="button" data-act="openmail">Otwórz pocztę</button><button class="lg-ghost" type="button" data-act="sendlink">Nie przyszło? Wyślij jeszcze raz</button>`));

  // overlays: keypad, date wheel, scan, Face ID / PIN choice
  sheet.insertAdjacentHTML('beforeend', `
    <div class="lg-kb" aria-hidden="true"><div class="lg-kb__bar"></div><div class="lg-kb__grid">
      ${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']].map(([d, l]) => `<button class="lg-kb__key" type="button" data-k="${d}">${d}<small>${l || '&nbsp;'}</small></button>`).join('')}
      <span class="lg-kb__key lg-kb__key--blank"></span><button class="lg-kb__key" type="button" data-k="0">0<small>&nbsp;</small></button><button class="lg-kb__key lg-kb__key--del" type="button" data-k="del" aria-label="Usuń">⌫</button></div></div>
    <div class="lg-wheel" aria-hidden="true"><div class="lg-wheel__scrim"></div><div class="lg-wheel__sheet"><div class="lg-wheel__grab"></div>
      <div class="lg-wheel__head"><b>Data urodzenia</b><button class="lg-wheel__done" type="button">Gotowe</button></div>
      <div class="lg-wheel__cols"><span class="lg-wheel__band"></span><div class="lg-wheel__col" data-c="d"><ul></ul></div><div class="lg-wheel__col" data-c="m"><ul></ul></div><div class="lg-wheel__col" data-c="y"><ul></ul></div></div></div></div>
    <div class="lg-scan" aria-hidden="true"><video class="lg-scan__video" playsinline muted autoplay></video><div class="lg-scan__top"><button type="button" data-act="scanclose" aria-label="Zamknij">×</button></div>
      <div class="lg-scan__frame"><i></i><i></i><i></i><i></i><span class="lg-scan__card"></span><span class="lg-scan__line"></span><span class="lg-scan__num"></span></div>
      <p class="lg-scan__t">Umieść kartę w ramce</p><p class="lg-scan__s">Odczytamy tylko numer. Zdjęcie nie jest zapisywane.</p>
      <div class="lg-scan__bottom"><button class="lg-scan__torch" type="button" data-act="torch" aria-label="Latarka">${IC.torch}</button><button class="lg-scan__manual" type="button" data-act="manual">Wpisz numer ręcznie</button></div></div>
    <div class="lg-sheet" aria-hidden="true"><div class="lg-sheet__scrim"></div><div class="lg-sheet__in"><div class="lg-wheel__grab"></div>
      <h2>Jak chcesz logować się następnym razem?</h2><p>Bez karty, daty i kodu z e-maila.</p>
      <button class="lg-opt" type="button" role="radio" aria-checked="true" data-opt="face"><span class="lg-opt__ic">${IC.face}</span><span><b>Face ID</b><small>Najszybciej</small></span><span class="lg-opt__radio"></span></button>
      <button class="lg-opt" type="button" role="radio" aria-checked="false" data-opt="pin"><span class="lg-opt__ic">${IC.pin}</span><span><b>PIN aplikacji</b><small>4 cyfry, gdy wolisz bez twarzy</small></span><span class="lg-opt__radio"></span></button>
      <div class="lg-faceid" hidden>${IC.face}</div>
      <button class="btn btn--dark" type="button" data-act="biocta">Włącz Face ID</button><button class="lg-ghost" type="button" data-act="bioskip">Nie teraz</button></div></div>`);

  const kb = $('.lg-kb', sheet), kbBar = $('.lg-kb__bar', kb), wheel = $('.lg-wheel', sheet), scan = $('.lg-scan', sheet), bio = $('.lg-sheet', sheet);
  // overlays must not start the sheet's edge swipe (keys 1, 4, 7 sit right at the left edge)
  [kb, wheel, scan, bio].forEach((o) => o.addEventListener('pointerdown', (e) => e.stopPropagation()));
  // focusing a field makes the browser scroll the whole sheet to it; only the pane inside may scroll
  // (nor any layer above it sideways: the steps sit next to each other)
  const lockScroll = (el, keepY) => el.addEventListener('scroll', () => { if (el.scrollLeft) el.scrollLeft = 0; if (!keepY && el.scrollTop) el.scrollTop = 0; });
  [sheet, panes, block, ...$$('.pane, .lg-panes, .lg-pane, .sheet__body', sheet)].forEach((el) => lockScroll(el, false));
  $$('.pane__scroll', sheet).forEach((el) => lockScroll(el, true));
  const F = {}; $$('.lg-field', sheet).forEach((el) => { F[el.dataset.f] = { el, val: $('.lg-val', el), inp: $('.lg-in', el), msg: $('.lg-msg', el) }; });
  const banner = $('.lg-banner-wrap', block), bannerP = $('p', banner), bannerBtn = $('button', banner);
  const submit = $('.lg-submit', block);
  const S = sheet._lg = { card: '', date: '', email: '', pass: '', focus: null, reveal: false, fresh: false, showPass: false, mode: 'card', code: '', codeTarget: '', pin: '', pinShow: false, stack: [], tries: 0, wrongCode: false };

  /* ---------- rendering ---------- */
  function renderCard(newIdx = -1) { const d = S.card, el = F.card.el; const masked = S.focus !== 'card' && d.length === 16 && !S.reveal && !S.fresh;
    if (masked) F.card.val.textContent = '•••• ' + d.slice(-4);
    else { const ph = '0000000000000000'; let html = ''; for (let i = 0; i < 16; i++) { if (i && i % 4 === 0) html += ' '; html += i < d.length ? `<span class="${i === newIdx ? 'new' : ''}">${d[i]}</span>` : (S.focus === 'card' || d.length ? `<span class="lg-ph">${ph[i]}</span>` : ''); }
      F.card.val.innerHTML = d.length || S.focus === 'card' ? html : '<span class="lg-ph">0000 0000 0000 0000</span>'; }
    el.classList.toggle('has-mark', /^[25]/.test(d));
    $('[data-act="scan"]', el).hidden = d.length > 0; const rv = $('[data-act="reveal"]', el); rv.hidden = !(d.length === 16 && S.focus !== 'card'); rv.textContent = (masked ? 'Pokaż' : 'Ukryj'); }
  function renderDate(newIdx = -1) { const d = S.date, ph = 'DDMMRRRR'; let html = '';
    for (let i = 0; i < 8; i++) { if (i === 2 || i === 4) html += '<span class="lg-ph"> / </span>'; html += i < d.length ? `<span class="${i === newIdx ? 'new' : ''}">${d[i]}</span>` : `<span class="lg-ph">${ph[i]}</span>`; }
    F.date.val.innerHTML = html; }
  function renderMail() { F.pass.inp.type = S.showPass ? 'text' : 'password'; const sp = $('[data-act="showpass"]', F.pass.el); sp.hidden = !S.pass; sp.textContent = S.showPass ? 'Ukryj' : 'Pokaż'; }
  function renderAll() { renderCard(); renderDate(); renderMail(); Object.entries(F).forEach(([k, f]) => f.el.classList.toggle('is-focus', S.focus === k)); }

  /* ---------- messages ---------- */
  function msg(f, text, info) { const m = F[f].msg; if (text) { $('p', m).textContent = text; m.classList.toggle('is-info', !!info); m.classList.add('is-on'); F[f].el.classList.toggle('is-error', !info); } else { m.classList.remove('is-on'); F[f].el.classList.remove('is-error'); } }
  function clearMsgs() { Object.keys(F).forEach((k) => msg(k, '')); showBanner(''); }
  function showBanner(text, action, fn) { if (!text) { banner.classList.remove('is-on'); return; } bannerP.textContent = text; bannerBtn.hidden = !action; bannerBtn.textContent = action || ''; bannerBtn.onclick = fn || null; banner.classList.add('is-on'); }

  /* ---------- keypad ---------- */
  function openKb(bar) { kbBar.innerHTML = bar || ''; kb.classList.add('is-open'); kb.setAttribute('aria-hidden', 'false'); sheet.classList.add('kb-on'); }
  function closeKb() { kb.classList.remove('is-open'); kb.setAttribute('aria-hidden', 'true'); sheet.classList.remove('kb-on'); }
  function focusField(f) {
    S.focus = f; renderAll();
    if (f === 'card' || f === 'date') { openKb(); const box = $('.lg-box', F[f].el); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    else closeKb();
  }
  function blurAll() { const a = document.activeElement; if (a && a.classList && a.classList.contains('lg-in')) a.blur(); S.focus = null; closeKb(); renderAll(); }
  function typeKey(k) {
    buzz();
    const step = current();
    if (step === 'code') return typeCode(k);
    if (step === 'pin') return typePin(k);
    if (S.focus === 'card') { msg('card', ''); showBanner('');
      if (k === 'del') { S.card = S.card.slice(0, -1); renderCard(); return; }
      if (S.card.length >= 16) return; S.card += k; renderCard(S.card.length - 1);
      if (S.card.length === 16) { if (!luhn(S.card)) msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); else setTimeout(() => { if (S.focus === 'card' && !S.date) focusField('date'); }, 260); } }
    else if (S.focus === 'date') { msg('date', ''); showBanner(''); if (S.fresh) { S.fresh = false; msg('card', ''); renderCard(); }
      if (k === 'del') { S.date = S.date.slice(0, -1); renderDate(); return; }
      if (S.date.length >= 8) return; S.date += k; renderDate(S.date.length - 1);
      if (S.date.length === 8) { const e = dateError(S.date); if (e) msg('date', e); else setTimeout(blurAll, 260); } }
  }
  $$('.lg-kb__key[data-k]', kb).forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('is-down'); typeKey(b.dataset.k); setTimeout(() => b.classList.remove('is-down'), 90); }));

  function dateError(d) { if (d.length < 8) return 'Wpisz pełną datę: dzień, miesiąc i rok.'; const day = +d.slice(0, 2), mon = +d.slice(2, 4), yr = +d.slice(4);
    const dt = new Date(yr, mon - 1, day); if (mon < 1 || mon > 12 || dt.getDate() !== day || yr < 1900) return 'Taki dzień nie istnieje. Sprawdź datę.';
    const now = new Date(); let age = now.getFullYear() - yr; if (now.getMonth() < mon - 1 || (now.getMonth() === mon - 1 && now.getDate() < day)) age--;
    if (age < 18) return 'Program jest dla osób od 18 lat. Sprawdź rok urodzenia.'; return ''; }

  /* ---------- fields: tap ---------- */
  $$('.lg-box', block).forEach((box) => box.addEventListener('click', (e) => { if (e.target.closest('.lg-chip')) return; e.stopPropagation(); const f = box.closest('.lg-field').dataset.f;
    if (F[f].inp) return; focusField(f); }));
  // tapping the empty part of the screen closes the keypad
  $('.pane__scroll', first).addEventListener('click', (e) => { if (!e.target.closest('.lg-box, .lg-chip, .seg, button')) blurAll(); });
  ['email', 'pass', 'remail'].forEach((f) => { const inp = F[f].inp;
    inp.addEventListener('focus', () => { S.focus = f; closeKb(); Object.entries(F).forEach(([k, x]) => x.el.classList.toggle('is-focus', k === f)); });
    inp.addEventListener('blur', () => { if (S.focus === f) S.focus = null; F[f].el.classList.remove('is-focus'); });
    inp.addEventListener('input', () => { S[f] = inp.value.trim(); msg(f, ''); showBanner(''); if (f === 'pass') renderMail(); });
    inp.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault();
      if (f === 'email') F.pass.inp.focus(); else if (f === 'pass') submit.click(); else $('[data-act="sendlink"]', panes).click(); }); });
  // Pokaż / Ukryj must not take the focus away, or the keyboard would drop
  $('[data-act="showpass"]', F.pass.el).addEventListener('pointerdown', (e) => e.preventDefault());
  const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m);
  const mailError = (m) => (!m ? 'Wpisz adres e-mail.' : mailOk(m) ? '' : 'To nie wygląda na adres e-mail. Sprawdź, czy ma @ i domenę.');

  /* ---------- chips ---------- */
  sheet.addEventListener('click', (e) => { const a = e.target.closest('[data-act]'); if (!a || !sheet.contains(a)) return; const act = a.dataset.act;
    if (act === 'scan') openScan(); else if (act === 'reveal') { S.reveal = !S.reveal; renderCard(); }
    else if (act === 'wheel') openWheel(); else if (act === 'showpass') { e.preventDefault(); S.showPass = !S.showPass; renderMail(); }
    else if (act === 'forgot') { blurAll(); S.remail = S.email; F.remail.inp.value = S.email; msg('remail', ''); go('reset'); }
    else if (act === 'sendlink') { if (current() === 'sent') return toast('Wysłaliśmy link jeszcze raz'); blurAll(); const er = mailError(S.remail); if (er) { msg('remail', er); buzz(20); return; } go('sent'); } else if (act === 'openmail') toast('Tu otworzy się aplikacja poczty');
    else if (act === 'logout') { $('[data-close]', sheet).click(); }
    else if (act === 'tomail') { backTo(); setMode('mail'); } else if (act === 'helpline') toast('Infolinia programu: 22 000 00 00');
    else if (act === 'resend') resend(); else if (act === 'pinshow') { S.pinShow = !S.pinShow; a.textContent = S.pinShow ? 'Ukryj cyfry' : 'Pokaż cyfry'; renderPin(); }
    else if (act === 'torch') { const on = !scan.classList.contains('torch'); scan.classList.toggle('torch', on); torch(on); } else if (act === 'scanclose') closeScan(false); else if (act === 'manual') { closeScan(false); setTimeout(() => focusField('card'), 300); }
    else if (act === 'biocta') bioGo(); else if (act === 'bioskip') { closeBio(); go('dash'); } });

  /* ---------- Karta / E-mail switch ---------- */
  function setMode(m) { S.mode = m; blurAll(); showBanner('');
    $$('.lg-pane', block).forEach((p) => p.setAttribute('aria-hidden', String(p.dataset.lgPane !== m)));
    const b = $(`.seg button[data-seg="${m}"]`, block); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }
  $$('.seg button', block).forEach((b) => b.addEventListener('click', () => { if (S.mode !== b.dataset.seg) setMode(b.dataset.seg); }));

  /* ---------- submit: errors open space softly; nothing is ever greyed out ---------- */
  submit.addEventListener('click', () => { blurAll(); clearMsgs(); let bad = false;
    if (S.mode === 'card') {
      if (!S.card) { msg('card', 'Wpisz numer karty albo go zeskanuj.'); bad = true; } else if (S.card.length < 16) { msg('card', 'Numer karty ma 16 cyfr.'); bad = true; } else if (!luhn(S.card)) { msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); bad = true; }
      if (!S.date) { msg('date', 'Wpisz datę urodzenia.'); bad = true; } else { const e = dateError(S.date); if (e) { msg('date', e); bad = true; } }
    } else { const er = mailError(S.email); if (er) { msg('email', er); bad = true; } if (!S.pass) { msg('pass', 'Wpisz hasło.'); bad = true; } }
    if (bad) { buzz(20); return; }
    submit.classList.add('is-busy'); $('span', submit).textContent = 'Sprawdzamy';
    setTimeout(() => { submit.classList.remove('is-busy'); $('span', submit).textContent = 'Zaloguj się';
      if (S.mode === 'mail') return openBio();
      const k = scKey();
      if (k === 'notin') return showBanner('Ta karta nie jest jeszcze w programie. Sprawdź numer albo dołącz tą kartą.', 'Dołącz tą kartą', () => toJoin());
      if (k === 'locked') { S.tries++; if (S.tries >= 2) return go('locked'); }
      if (k === 'mismatch' || k === 'locked') return showBanner('Numer karty albo data urodzenia się nie zgadzają. Sprawdź oba pola.', 'Zaloguj się e-mailem', () => setMode('mail'));
      startCode(); }, 750); });

  /* ---------- inner steps ---------- */
  const current = () => S.stack[S.stack.length - 1] || 'main';
  function paneOf(id) { return id === 'main' ? first : $(`[data-lg-step="${id}"]`, panes); }
  function go(id) { closeKb(); sheet.classList.toggle('lg-on-dash', id === 'dash'); const from = paneOf(current()); S.stack.push(id); from.classList.remove('is-current'); from.classList.add('is-past'); const to = paneOf(id); to.classList.remove('is-past'); requestAnimationFrame(() => to.classList.add('is-current'));
    if (id === 'code') openKb(sugBar()); if (id === 'pin') openKb(); }
  function back() { if (!S.stack.length) return false; sheet.classList.remove('lg-on-dash'); const from = paneOf(S.stack.pop()); from.classList.remove('is-current'); const to = paneOf(current()); to.classList.remove('is-past'); to.classList.add('is-current'); closeKb(); clearInterval(S.timer); if (current() === 'code') openKb(sugBar()); return true; }
  function backTo() { while (S.stack.length) back(); }
  $('[data-step-back]', sheet).addEventListener('click', (e) => { if (S.stack.length && current() !== 'dash') { e.stopImmediatePropagation(); back(); } }, true);

  /* ---------- e-mail code ---------- */
  const codeEl = $('.lg-code', panes), slots = $$('.lg-code__slot', codeEl), codeMsg = $('[data-code-msg]', panes), resendBtn = $('[data-act="resend"]', panes);
  const sugBar = () => `<button class="lg-kb__sug" type="button" data-sug><small>Z Poczty</small>${S.codeTarget.slice(0, 3)} ${S.codeTarget.slice(3)}</button>`;
  const newCode = () => String(100000 + Math.floor(Math.random() * 900000));
  kbBar.addEventListener('click', (e) => { if (!e.target.closest('[data-sug]')) return; S.code = ''; renderCode(); [...S.codeTarget].forEach((d, i) => setTimeout(() => { S.code += d; renderCode(i); if (S.code.length === 6) checkCode(); }, 60 * i)); });
  function renderCode(newIdx = -1) { slots.forEach((s, i) => { s.innerHTML = i < S.code.length ? `<span class="${i === newIdx ? 'new' : ''}">${S.code[i]}</span>` : (i === S.code.length ? '' : '<span class="lg-ph">*</span>'); s.classList.toggle('is-caret', i === S.code.length && current() === 'code'); }); }
  function startCode() { S.codeTarget = newCode(); S.code = ''; codeEl.classList.remove('is-bad', 'is-good'); codeMsg.classList.remove('is-on'); renderCode(); go('code'); countdown(); }
  function countdown() { let s = 28; resendBtn.classList.remove('is-ready'); resendBtn.textContent = 'Wyślij ponownie za 0:28'; clearInterval(S.timer); S.timer = setInterval(() => { s--; if (s <= 0) { clearInterval(S.timer); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij ponownie'; } else resendBtn.textContent = `Wyślij ponownie za 0:${String(s).padStart(2, '0')}`; }, 1000); }
  function resend() { if (!resendBtn.classList.contains('is-ready') && !codeMsg.classList.contains('is-on')) return; S.codeTarget = newCode(); S.code = ''; codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on'); renderCode(); openKb(sugBar()); countdown(); toast('Wysłaliśmy nowy kod'); }
  function typeCode(k) { if (k === 'del') { S.code = S.code.slice(0, -1); codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on'); renderCode(); return; } if (S.code.length >= 6) return; codeEl.classList.remove('is-bad'); codeMsg.classList.remove('is-on'); S.code += k; renderCode(S.code.length - 1); if (S.code.length === 6) checkCode(); }
  async function checkCode() { await new Promise((r) => setTimeout(r, 380));
    if (S.code === S.codeTarget) { codeEl.classList.add('is-good'); closeKb(); clearInterval(S.timer); setTimeout(openBio, 520); return; }
    // wrong: the row shakes, small and dying away (lab: Code Input), then the digits leave from the right
    buzz([20, 40, 20]); codeEl.classList.add('is-bad');
    const f = [{ transform: 'translateX(0)' }]; for (let i = 0; i < 4; i++) { const a = 8 * (1 - i / 4); f.push({ transform: `translateX(${i % 2 ? a : -a}px)` }); } f.push({ transform: 'translateX(0)' });
    await codeEl.animate(f, { duration: 440, easing: 'cubic-bezier(.36,.07,.19,.97)' }).finished; await new Promise((r) => setTimeout(r, 260));
    for (let i = 5; i >= 0; i--) { S.code = S.code.slice(0, i); renderCode(); await new Promise((r) => setTimeout(r, 40)); }
    codeMsg.classList.add('is-on'); resendBtn.classList.add('is-ready'); resendBtn.textContent = 'Wyślij nowy kod'; clearInterval(S.timer); }

  /* ---------- Face ID or PIN ---------- */
  let bioChoice = 'face';
  $$('.lg-opt', bio).forEach((o) => o.addEventListener('click', () => { bioChoice = o.dataset.opt; $$('.lg-opt', bio).forEach((x) => x.setAttribute('aria-checked', String(x === o))); $('[data-act="biocta"]', bio).textContent = bioChoice === 'face' ? 'Włącz Face ID' : 'Ustaw PIN'; }));
  $('.lg-sheet__scrim', bio).addEventListener('click', () => { closeBio(); go('dash'); });
  function openBio() { $('.lg-faceid', bio).hidden = true; $$('.lg-opt', bio).forEach((o) => (o.hidden = false)); bio.classList.add('is-open'); bio.setAttribute('aria-hidden', 'false'); }
  function closeBio() { bio.classList.remove('is-open'); bio.setAttribute('aria-hidden', 'true'); }
  function bioGo() { if (bioChoice === 'pin') { closeBio(); S.pin = ''; renderPin(); go('pin'); return; }
    const fi = $('.lg-faceid', bio); $$('.lg-opt', bio).forEach((o) => (o.hidden = true)); fi.hidden = false; fi.classList.remove('is-run'); void fi.offsetWidth; fi.classList.add('is-run');
    setTimeout(() => { closeBio(); go('dash'); }, 1200); }
  const pinSlots = $$('.lg-pin span', panes);
  function renderPin() { pinSlots.forEach((s, i) => { s.classList.toggle('is-set', i < S.pin.length); s.innerHTML = i < S.pin.length ? (S.pinShow ? S.pin[i] : '<i></i>') : ''; }); }
  function typePin(k) { if (k === 'del') { S.pin = S.pin.slice(0, -1); renderPin(); return; } if (S.pin.length >= 4) return; S.pin += k; renderPin(); if (S.pin.length === 4) setTimeout(() => go('dash'), 420); }

  /* ---------- date wheel ---------- */
  const cols = { d: $('[data-c="d"]', wheel), m: $('[data-c="m"]', wheel), y: $('[data-c="y"]', wheel) };
  const YEARS = []; for (let y = 2026; y >= 1925; y--) YEARS.push(y);
  cols.d.firstElementChild.innerHTML = Array.from({ length: 31 }, (_, i) => `<li>${i + 1}</li>`).join('');
  cols.m.firstElementChild.innerHTML = MONTHS.map((m) => `<li>${m}</li>`).join('');
  cols.y.firstElementChild.innerHTML = YEARS.map((y) => `<li>${y}</li>`).join('');
  const ROW = 40;
  function paint(col) { const top = col.scrollTop, items = col.firstElementChild.children; const sel = Math.round(top / ROW);
    for (let i = 0; i < items.length; i++) { const off = (i * ROW - top) / ROW; if (Math.abs(off) > 4) { items[i].style.transform = ''; items[i].style.opacity = '0'; continue; }
      items[i].style.transform = `rotateX(${(-off * 20).toFixed(2)}deg)`; items[i].style.opacity = String(Math.max(0.15, 1 - Math.abs(off) * 0.28)); items[i].classList.toggle('is-sel', i === sel); }
    if (col._sel !== sel) { col._sel = sel; buzz(4); } }
  Object.values(cols).forEach((c) => c.addEventListener('scroll', () => { cancelAnimationFrame(c._raf); c._raf = requestAnimationFrame(() => { paint(c); clampDay(); }); }, { passive: true }));
  Object.values(cols).forEach((c) => c.addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li) return; const i = [...li.parentNode.children].indexOf(li); c.scrollTo({ top: i * ROW, behavior: 'smooth' }); }));
  const idx = (c) => Math.round(c.scrollTop / ROW);
  function clampDay() { const m = idx(cols.m) + 1, y = YEARS[idx(cols.y)]; const max = new Date(y, m, 0).getDate();
    [...cols.d.firstElementChild.children].forEach((li, i) => (li.style.color = i >= max ? 'var(--l-line-strong)' : ''));
    clearTimeout(cols.d._clamp); cols.d._clamp = setTimeout(() => { if (idx(cols.d) >= max) cols.d.scrollTo({ top: (max - 1) * ROW, behavior: 'smooth' }); }, 160); }
  function openWheel() { blurAll(); const d = S.date.length === 8 && !dateError(S.date) ? S.date : '15061990';
    const set = { d: +d.slice(0, 2) - 1, m: +d.slice(2, 4) - 1, y: YEARS.indexOf(+d.slice(4)) }; if (set.y < 0) set.y = YEARS.indexOf(1990);
    wheel.classList.add('is-open'); wheel.setAttribute('aria-hidden', 'false'); wheel.style.removeProperty('--wd');
    Object.entries(set).forEach(([k, i]) => { cols[k].scrollTop = i * ROW; paint(cols[k]); }); }
  function closeWheel() { wheel.classList.remove('is-open'); wheel.setAttribute('aria-hidden', 'true'); }
  $('.lg-wheel__done', wheel).addEventListener('click', () => { const m = idx(cols.m) + 1, y = YEARS[idx(cols.y)], max = new Date(y, m, 0).getDate(), d = Math.min(idx(cols.d) + 1, max);
    S.date = String(d).padStart(2, '0') + String(m).padStart(2, '0') + y; renderDate(); closeWheel(); msg('date', ''); const e = dateError(S.date); if (e) setTimeout(() => msg('date', e), 300); });
  $('.lg-wheel__scrim', wheel).addEventListener('click', closeWheel);
  // drag the sheet down to dismiss
  const head = $('.lg-wheel__head', wheel), grab = $('.lg-wheel__grab', wheel); let wd = null;
  [head, grab].forEach((h) => h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; wd = { y: e.clientY }; wheel.classList.add('is-drag'); h.setPointerCapture(e.pointerId); }));
  [head, grab].forEach((h) => h.addEventListener('pointermove', (e) => { if (!wd) return; wheel.style.setProperty('--wd', `${Math.max(0, e.clientY - wd.y)}px`); }));
  [head, grab].forEach((h) => h.addEventListener('pointerup', (e) => { if (!wd) return; const dy = e.clientY - wd.y; wd = null; wheel.classList.remove('is-drag'); wheel.style.removeProperty('--wd'); if (dy > 80) closeWheel(); }));

  /* ---------- card scan: the real back camera shows the card; the number read is the test scenario's (see the header note) ---------- */
  const video = $('.lg-scan__video', scan); let stream = null;
  async function startCam() { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      video.srcObject = stream; await video.play().catch(() => {}); scan.classList.add('has-cam'); return true; } catch (e) { return false; } }
  function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } video.srcObject = null; scan.classList.remove('has-cam'); }
  async function torch(on) { const t = stream && stream.getVideoTracks()[0]; if (!t || !t.getCapabilities || !t.getCapabilities().torch) return false; try { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch (e) { return false; } }
  function openScan() { blurAll(); scan.classList.remove('is-found', 'torch'); $('.lg-scan__num', scan).textContent = ''; scan.classList.add('is-open'); scan.setAttribute('aria-hidden', 'false');
    clearTimeout(S.scanT); const t0 = performance.now();
    startCam().then((cam) => { const wait = cam ? 2600 : 1700; S.scanT = setTimeout(() => { if (!scan.classList.contains('is-open')) return;
      $('.lg-scan__num', scan).textContent = cam ? 'Odczytano numer' : scenario().card.replace(/(\d{4})(?=\d)/g, '$1 '); scan.classList.add('is-found'); buzz(15); S.scanT = setTimeout(() => closeScan(true), 1000); }, Math.max(0, wait - (performance.now() - t0))); }); }
  function closeScan(found) { clearTimeout(S.scanT); scan.classList.remove('is-open'); scan.setAttribute('aria-hidden', 'true'); stopCam(); torch(false);
    if (found) { S.card = scenario().card; S.fresh = true; S.reveal = false; msg('card', ''); renderCard();
      if (!luhn(S.card)) msg('card', 'To nie wygląda na numer karty. Sprawdź cyfry albo zeskanuj kartę.'); else { msg('card', 'Odczytany ze skanu. Dotknij, żeby poprawić.', true); setTimeout(() => focusField('date'), 400); } } }

  /* ---------- reset whenever the screen opens ---------- */
  // the switch variant says which way to choose; the other variants keep their own line
  const lead = $('.sheet__lead', first), leadOrig = lead.textContent;
  function syncLead() { lead.textContent = sheet.dataset.lv === 'segment' ? 'Użyj karty, która zbiera punkty, albo e-maila i hasła do konta.' : leadOrig; }
  new MutationObserver(syncLead).observe(sheet, { attributes: true, attributeFilter: ['data-lv'] });
  function reset() { syncLead(); Object.assign(S, { card: '', date: '', email: '', pass: '', focus: null, reveal: false, fresh: false, showPass: false, code: '', pin: '', pinShow: false, tries: 0 });
    S.stack = []; clearInterval(S.timer); sheet.classList.remove('lg-on-dash'); stopCam(); $$('.pane', panes).forEach((p) => { p.classList.remove('is-past'); p.classList.toggle('is-current', p === first); });
    ['email', 'pass', 'remail'].forEach((f) => (F[f].inp.value = '')); S.remail = '';
    closeKb(); closeWheel(); closeBio(); scan.classList.remove('is-open'); clearMsgs(); setMode('card'); renderAll(); }
  new MutationObserver(() => { if (!sheet.hidden) reset(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  reset();
  return { reset };
}
