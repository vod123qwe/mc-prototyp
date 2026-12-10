// UI components of the prototype: ONE implementation used by the screens (login.js) and by ds.html.
// Change a component here and both the screens and the design system change with it.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const MARK = '<svg viewBox="-2 -2 164 104" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EB001B"/><circle cx="110" cy="50" r="50" fill="#F79E1B"/><path d="M80 10A50 50 0 0 1 80 90A50 50 0 0 1 80 10Z" fill="#FF5F00"/></svg>';
// Face ID glyph: four rounded corners, eyes, nose with a small hook, a soft smile
export const FACE = '<g class="fx-corners"><path d="M3 8.2V6.4A3.4 3.4 0 0 1 6.4 3h1.8M15.8 3h1.8A3.4 3.4 0 0 1 21 6.4v1.8M21 15.8v1.8a3.4 3.4 0 0 1-3.4 3.4h-1.8M8.2 21H6.4A3.4 3.4 0 0 1 3 17.6v-1.8"/></g><g class="fx-face"><path d="M8.6 8.9v1.5M15.4 8.9v1.5M12.2 8.9v4.3c0 .55-.45 1-1 1h-.5M9 16.1c1.7 1.35 4.3 1.35 6 0"/></g>';
export const IC = {
  torch: '<svg viewBox="0 0 24 24"><path d="M8 3h8l-1.5 5h-5zM9.5 8h5v4l-1 9h-3l-1-9z"/></svg>',
  face: `<svg viewBox="0 0 24 24">${FACE}</svg>`,
  pin: '<svg viewBox="0 0 24 24"><rect x="2.8" y="6.5" width="18.4" height="11" rx="3.6"/><path class="ic-dots" d="M7.4 12h.01M10.5 12h.01M13.6 12h.01M16.7 12h.01"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 14.5h4"/></svg>',
};
export const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- formatting with the cursor kept right after the digit you typed ---------- */
export const digits = (v) => v.replace(/\D/g, '');
export const fmtCard = (d) => d.replace(/(\d{4})(?=\d)/g, '$1 ');
export const fmtDate = (d) => (d.length > 4 ? `${d.slice(0, 2)} / ${d.slice(2, 4)} / ${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d);
function posAfter(str, n) { if (!n) return 0; let c = 0; for (let i = 0; i < str.length; i++) if (/\d/.test(str[i]) && ++c === n) return i + 1; return str.length; }
export function maskInput(inp, max, fmt) { const raw = inp.value, at = inp.selectionStart == null ? raw.length : inp.selectionStart;
  const before = digits(raw.slice(0, at)).length, d = digits(raw).slice(0, max), v = fmt(d);
  if (v !== raw) { inp.value = v; const p = posAfter(v, Math.min(before, d.length)); try { inp.setSelectionRange(p, p); } catch (e) {} }
  return d; }

/* ---------- Field: label, box with the phone's keyboard, optional chips, a message that opens space softly ---------- */
const IN = 'autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"';
const KINDS = {
  card: { attrs: 'type="text" inputmode="numeric" maxlength="19" enterkeyhint="next"', cls: 'lg-in lg-in--num', ph: '0000 0000 0000 0000', after: `<span class="lg-mark">${MARK}</span><button class="lg-chip" type="button" data-act="scan">Skanuj</button><button class="lg-chip" type="button" data-act="reveal" hidden>Pokaż</button>` },
  date: { attrs: 'type="text" inputmode="numeric" maxlength="14" enterkeyhint="done"', cls: 'lg-in lg-in--num', ph: 'DD / MM / RRRR', after: '<button class="lg-chip" type="button" data-act="wheel">Wybierz</button>' },
  email: { attrs: 'type="text" inputmode="email" enterkeyhint="next"', cls: 'lg-in', ph: 'nazwa@poczta.pl', after: '' },
  password: { attrs: 'type="password" enterkeyhint="go"', cls: 'lg-in', ph: 'Hasło', after: '<button class="lg-chip" type="button" data-act="showpass" hidden>Pokaż</button>' },
  // the first 8 digits only; the other 8 stay as grey dots so it is plain the rest is not asked for
  bin: { attrs: 'type="text" inputmode="numeric" maxlength="9" enterkeyhint="done"', cls: 'lg-in lg-in--num', ph: '0000 0000 •••• ••••', after: `<span class="lg-spin" aria-hidden="true"></span><span class="lg-visa" aria-label="Visa">VISA</span><span class="lg-mark">${MARK}</span>` },
};
export function field({ f, label, kind = 'email', name, placeholder, enter }) { const k = KINDS[kind];
  const attrs = enter ? k.attrs.replace(/enterkeyhint="\w+"/, `enterkeyhint="${enter}"`) : k.attrs;
  // a classic floating-label input: a fixed-height box; inside it one column (label over value) centred vertically.
  // With the label inside (.lg-fl), an empty unfocused field shows the label in the middle at body size;
  // with the label above, the outer label is used instead. The box never changes its height.
  return `<div class="lg-field" data-f="${f}"><span class="lg-label">${label}</span>
    <label class="lg-box"><span class="lg-fld"><span class="lg-flabel" aria-hidden="true">${label}</span><span class="lg-inwrap"><input class="${k.cls}" ${attrs} name="${name || 'bc-demo-' + f}" placeholder="${placeholder || k.ph}" ${['card', 'date', 'bin'].includes(kind) ? `data-mask="${placeholder || k.ph}"` : ''} ${kind === 'bin' ? 'data-ghost="always"' : ''} ${IN} aria-label="${label}"><span class="lg-mask" aria-hidden="true"><i></i><b></b></span></span></span>${k.after}</label>
    <div class="lg-msg"><p></p></div></div>`; }
// message under a field: error (red frame) or info
export function fieldMsg(el, text, info) { const m = $('.lg-msg', el); if (text) { $('p', m).textContent = text; m.classList.toggle('is-info', !!info); m.classList.add('is-on'); el.classList.toggle('is-error', !info); } else { m.classList.remove('is-on'); el.classList.remove('is-error'); } }
// a numeric field with a mask (card, date)
export function bindMasked(inp, max, fmt, onChange) { inp.addEventListener('input', () => onChange(maskInput(inp, max, fmt))); if (inp.dataset.mask) bindGhost(inp, inp.dataset.mask); }
// the rest of the mask shows in grey right after what is typed, so you see how much is missing (card, date)
export function bindGhost(inp, mask) { const g = inp.parentElement.querySelector('.lg-mask'); if (!g) return; const [typed, rest] = g.children;
  const always = inp.dataset.ghost === 'always';
  const paint = () => { const v = inp.value, on = (always || document.activeElement === inp) && v && !v.includes('•') && v.length < mask.length;
    typed.textContent = on ? v : ''; rest.textContent = on ? mask.slice(v.length) : ''; };
  ['input', 'focus', 'blur'].forEach((e) => inp.addEventListener(e, paint)); inp._ghost = paint; paint(); }
// Pokaż / Ukryj on a password field; the tap never takes the keyboard away
export function bindShowPass(el) { const inp = $('.lg-in', el), chip = $('[data-act="showpass"]', el); let on = false;
  const view = () => { inp.type = on ? 'text' : 'password'; chip.hidden = !inp.value; chip.textContent = on ? 'Ukryj' : 'Pokaż'; };
  chip.addEventListener('pointerdown', (e) => e.preventDefault()); chip.addEventListener('click', (e) => { e.preventDefault(); on = !on; view(); }); inp.addEventListener('input', view);
  return { view, reset: () => { on = false; view(); } }; }

/* ---------- Code and PIN: one hidden field over the slots ---------- */
export function otp({ kind = 'code', name, label }) {
  const input = `<input class="lg-otp" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="${kind === 'code' ? 6 : 4}" name="${name}" ${kind === 'code' ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} autocorrect="off" spellcheck="false" aria-label="${label}">`;
  if (kind === 'pin') return `<div class="lg-pin">${input}${'<span></span>'.repeat(4)}</div>`;
  const g = `<div class="lg-code__group">${'<span class="lg-code__slot"></span>'.repeat(3)}</div>`;
  return `<div class="lg-code">${input}${g}${g}</div>`; }
export function renderSlots(slots, value, focused, { newIdx = -1, dots = false, ph = '•' } = {}) {
  slots.forEach((s, i) => { s.classList.toggle('is-set', i < value.length); s.classList.toggle('is-caret', focused && i === value.length);
    s.innerHTML = i < value.length ? (dots ? '<i></i>' : `<span class="${i === newIdx ? 'new' : ''}">${value[i]}</span>`) : (ph && !(focused && i === value.length) ? `<span class="lg-ph">${ph}</span>` : ''); }); }
// wrong: the row shakes, small and dying away (lab: Code Input)
export function shake(el) { const f = [{ transform: 'translateX(0)' }]; for (let i = 0; i < 4; i++) { const a = 8 * (1 - i / 4); f.push({ transform: `translateX(${i % 2 ? a : -a}px)` }); } f.push({ transform: 'translateX(0)' });
  return el.animate(f, { duration: 440, easing: 'cubic-bezier(.36,.07,.19,.97)' }).finished; }

/* ---------- Karta / E-mail: one switch, four looks (chosen in the prototype panel) ---------- */
// segment: two halves in a pill · tabs: underline, as on Mastercard pages · tiles: two options with an icon · link: no control, a link under the button
export const SWITCHES = [['segment', 'Przełącznik', 'Dwie połówki w pigułce'], ['tabs', 'Zakładki', 'Podkreślenie, jak na stronach Mastercard'], ['link', 'Link pod przyciskiem', 'Karta na start, e-mail jako druga droga'], ['tiles', 'Kafelki', 'Dwie opcje z ikoną']];
export function modeSwitch(v = 'tabs') { if (v === 'link') return '';
  const b = (m, t, ic) => `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === 'card'}">${v === 'tiles' || v === 'tabs' || v === 'segment' ? `<span class="lg-switch__ic">${ic}</span>` : ''}<span>${t}</span></button>`;
  return `<div class="lg-switch lg-switch--${v}" role="tablist"><span class="lg-switch__thumb"></span>${b('card', v === 'tiles' ? 'Kartą' : 'Karta', IC.card)}${b('mail', v === 'tiles' ? 'E-mailem' : 'E-mail', IC.mail)}</div>`; }
export function syncSwitch(el, mode) { if (!el) return; el.classList.toggle('is-mail', mode === 'mail'); $$('[data-mode]', el).forEach((x) => x.setAttribute('aria-selected', String(x.dataset.mode === mode))); }

/* ---------- Banner above the fields ---------- */
// a message under the fields: 'info' (warm, an i) for things that are not the user's mistake, 'error' (red, an !) for those that are
const MSG_IC = {
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.25"/><path d="M12 11v5.5M12 7.6v.2"/></svg>',
  error: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.25"/><path d="M12 7.5V13M12 16.4v.2"/></svg>',
};
export const banner = () => '<div class="lg-banner-wrap" role="status" aria-live="polite"><div class="lg-banner"><div class="lg-banner__in"><span class="lg-banner__ic"></span><div class="lg-banner__txt"><p></p><button type="button" hidden></button></div></div></div></div>';
export function showBanner(wrap, text, action, fn, kind = 'error') { if (!text) { wrap.classList.remove('is-on'); return; } const b = $('button', wrap);
  wrap.classList.toggle('is-info', kind === 'info'); $('.lg-banner__ic', wrap).innerHTML = MSG_IC[kind] || MSG_IC.error;
  $('p', wrap).textContent = text; b.hidden = !action; b.textContent = action || ''; b.onclick = fn || null; wrap.classList.add('is-on'); nudge(wrap); }
// errors under the fields are light (icon + text, no block); the icon nudges once each time a message shows
export function nudge(wrap) { const ic = $('.lg-banner__ic', wrap); if (!ic) return; ic.classList.remove('is-nudge'); void ic.offsetWidth; ic.classList.add('is-nudge'); }

/* ---------- Notice sheet: a decision that is not the user's mistake (e.g. a card not in the programme) ---------- */
export const cardThumb = (last4 = '0000') => `<span class="lg-cardthumb" aria-hidden="true"><span class="lg-cardthumb__chip"></span><span class="lg-cardthumb__num">•••• ${last4}</span><span class="lg-cardthumb__mark">${MARK}</span></span>`;
export const noticeSheet = ({ id, visual = '', title, sub, cta, skip }) => `<div class="lg-sheet lg-notice" data-notice="${id}" aria-hidden="true" role="dialog" aria-label="${title}"><div class="lg-sheet__scrim"></div><div class="lg-sheet__in lg-dragpanel lg-handle"><div class="lg-wheel__grab"></div>
  <div class="lg-notice__visual">${visual}</div><h2>${title}</h2><p>${sub}</p>
  <button class="btn btn--dark" type="button" data-notice-act="cta">${cta}</button><button class="btn btn--secondary lg-notice__2" type="button" data-notice-act="skip">${skip}</button></div></div>`;   // a real secondary button, not a link (Jarek, 10.12)

/* ---------- Toast: confirmations ('ok', a tick) and small information ('info', an i); dark, from the bottom ---------- */
const TOAST_IC = { ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>', info: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v5.5M12 7.6v.2"/></svg>' };
// kind 'brand': the black banner with a gradient tick and the brand's dots in the corner (e.g. the programme is on)
export function showToast(el, msg, kind = 'ok', ms = 2600, sub = '') { el.classList.toggle('toast--brand', kind === 'brand');
  el.innerHTML = `<span class="toast__ic toast__ic--${kind}">${TOAST_IC[kind] || TOAST_IC.ok}</span><span class="toast__t">${sub ? `<b>${msg}</b><small>${sub}</small>` : msg}</span>${kind === 'brand' ? '<span class="toast__dots" aria-hidden="true"></span>' : ''}`;
  el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on'); clearTimeout(el._h); el._h = setTimeout(() => el.classList.remove('is-on'), ms);
  if (!el._tap) { el._tap = true; el.addEventListener('click', () => el.classList.remove('is-on')); } }

/* ---------- State art: an illustration for empty / confirmation screens, built from the brand's pill shape ----------
   'pills'   two tilted 3D pills in the brand colours, a white pill with the icon in front
   'envelope' a softly shaded envelope with an orange "1" pill
   'window'  a large pill window with a gradient rim; the icon travels along a dotted arc */
export const ARTS = [['flat', 'Płaska pigułka z ikoną'], ['dots', 'Pigułka z kropkami'], ['halo', 'Kropki rozchodzą się od ikony'], ['hero', 'Pole z kropkami, tekst do lewej'], ['plate', 'Szara pigułka i element'], ['pills', 'Pigułki 3D'], ['envelope', 'Koperta 3D'], ['window', 'Okno-pigułka']];
const ENV = `<svg class="art__env" viewBox="38 26 166 120" aria-hidden="true"><defs><linearGradient id="pEnvB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#ECE7E1"/></linearGradient>
  <linearGradient id="pEnvF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAF7F3"/><stop offset="1" stop-color="#E2DBD2"/></linearGradient></defs>
  <rect x="38" y="44" width="144" height="96" rx="14" fill="url(#pEnvB)"/><rect class="art__letter" x="56" y="30" width="108" height="64" rx="8" fill="#FFFFFF" stroke="#EDE7E0"/>
  <rect x="70" y="46" width="56" height="6" rx="3" fill="#FF5F00"/><rect x="70" y="58" width="80" height="5" rx="2.5" fill="#E7E1DA"/>
  <path d="M38 58 L110 104 L182 58 L182 126 a14 14 0 0 1 -14 14 H52 a14 14 0 0 1 -14 -14 Z" fill="url(#pEnvF)"/><path d="M40 134 L94 96 M180 134 L126 96" stroke="#D3CABF" stroke-width="1.5" stroke-linecap="round"/></svg>`;
export function stateArt(v = 'ripple', icon = IC.mail, kind = 'mail') {
  // the house style (Jarek, 09.12): a flat grey pill, an orange circle on it with a white icon
  if (v === 'flat') return `<div class="art art--flat" aria-hidden="true"><span class="art__pill"></span><span class="art__dot">${icon}</span></div>`;
  // the same pill and circle, with the brand's dots (Jarek, 09.12: three takes to compare)
  if (v === 'dots' || v === 'dots-o' || v === 'dots-k') return `<div class="art art--flat art--dots${v !== 'dots' ? ` art--${v}` : ''}" aria-hidden="true"><span class="art__pill"></span><span class="art__dot">${icon}</span></div>`;
  // a 3D object (PNG with a transparent background, assets/state/mail.png and lock.png) standing on the orange pill;
  // until the file is there, the circle with the icon shows instead
  if (v === 'asset') return `<div class="art art--flat art--dots art--dots-o art--asset" aria-hidden="true"><span class="art__pill"></span><img class="art__obj3d" src="assets/state/${kind}.png" alt="" onload="this.parentNode.classList.add('has-obj')" onerror="this.remove()"><span class="art__dot">${icon}</span></div>`;
  // layered glass cards in the brand's warm gradients, one with our dots, soft 3D shapes and the 3D object in front
  // (Jarek, 09.12: an empty state in the spirit of Pitch's illustrations)
  if (v === 'glass') return `<div class="art art--glass" aria-hidden="true"><span class="g g--back"></span><span class="g g--dots"></span><span class="g g--front"></span>
    <span class="g-sphere"></span><span class="g-half"></span><span class="g-pill"></span>${kind === 'mail' ? '<img class="g-obj" src="assets/state/mail.png" alt="">' : `<span class="g-icon">${icon}</span>`}</div>`;
  // in Mastercard's own language (Jarek, 09.12): no illustration, only geometry and colour, like their 404 page.
  // light: thin outlined circles of two sizes, a dot travelling along the big one, the orange circle with the icon;
  // dark: a full-width panel from deep brown to orange with outlined circles, the words to the left under it
  if (v === 'orbit') return `<div class="art art--orbit" aria-hidden="true"><span class="o-glow"></span><span class="o-ring o-ring--a"><i class="o-sat"></i></span><span class="o-ring o-ring--b"></span><span class="art__dot o-dot">${icon}</span></div>`;
  if (v === 'orbit-dark') return `<div class="art art--orbitd" aria-hidden="true"><span class="o-ring o-ring--c"></span><span class="o-ring o-ring--d"><i class="o-sat"></i></span><span class="o-dot o-dot--w">${icon}</span></div>`;
  // the quiet one (Jarek, 09.12): only dotted circles spreading from the icon, the orange circle with the icon in the middle;
  // the rings turn very slowly and a soft brightness passes outwards through them, the icon breathes
  // more air next to the circle, then the gaps grow a little with each ring (20, 22, 24) so the rings spread rather than stack
  if (v === 'ripple') return `<div class="art art--ripple" aria-hidden="true"><svg class="rp" viewBox="0 0 300 270">${[60, 80, 102, 126].map((r, i) => `<g class="rp-g" style="--i:${i}"><circle cx="150" cy="135" r="${r}" pathLength="${Math.round((2 * Math.PI * r) / 9)}" style="--i:${i}"/></g>`).join('')}</svg><span class="rp-dot"><span class="rp-ic">${icon.replace(/<(path|rect)/g, '<$1 pathLength="1"')}</span></span></div>`;
  if (v === 'halo') return `<div class="art art--flat art--halo" aria-hidden="true"><svg class="art__rings" viewBox="0 0 280 160">${[46, 70, 94, 118].map((r, i) => `<circle cx="140" cy="80" r="${r}" style="--i:${i}"/>`).join('')}</svg><span class="art__pill"></span><span class="art__dot">${icon}</span></div>`;
  if (v === 'hero') return `<div class="art art--hero" aria-hidden="true"><span class="art__field"></span><span class="art__pill"><span class="art__dot">${icon}</span></span></div>`;
  // a grey pill as the ground, the object standing on it (Jarek, 09.12)
  if (v === 'plate') return `<div class="art art--plate" aria-hidden="true"><span class="art__plate"></span>${kind === 'mail' ? `<span class="art__obj">${ENV}<span class="art__chip">1</span></span>` : `<span class="art__obj art__obj--tile">${icon}</span>`}</div>`;
  if (v === 'envelope' && kind === 'mail') return `<div class="art art--env" aria-hidden="true"><svg viewBox="0 0 220 170">
    <defs><linearGradient id="envB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#ECE6DF"/></linearGradient>
      <linearGradient id="envF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F3EE"/><stop offset="1" stop-color="#DDD5CB"/></linearGradient>
      <linearGradient id="envP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A3D"/><stop offset="1" stop-color="#FF5F00"/></linearGradient></defs>
    <ellipse class="art__shadow" cx="110" cy="152" rx="62" ry="7" fill="rgba(20,18,16,0.12)"/>
    <g class="art__float"><rect x="38" y="44" width="144" height="96" rx="14" fill="url(#envB)"/>
      <rect class="art__letter" x="56" y="30" width="108" height="64" rx="8" fill="#FFFFFF" stroke="#EDE7E0"/><rect x="70" y="46" width="56" height="6" rx="3" fill="#FF5F00"/><rect x="70" y="58" width="80" height="5" rx="2.5" fill="#E7E1DA"/>
      <path d="M38 58 L110 104 L182 58 L182 126 a14 14 0 0 1 -14 14 H52 a14 14 0 0 1 -14 -14 Z" fill="url(#envF)"/>
      <path d="M40 134 L94 96 M180 134 L126 96" stroke="#D3CABF" stroke-width="1.5" stroke-linecap="round"/>
      <g class="art__badge"><rect x="160" y="26" width="40" height="26" rx="13" fill="url(#envP)"/><text x="180" y="44" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="15" fill="#fff">1</text></g></g></svg></div>`;
  if (v === 'window') return `<div class="art art--win" aria-hidden="true"><span class="art__rim"><span class="art__pane"><svg class="art__arc" viewBox="0 0 200 90"><path d="M24 66 C 70 8, 130 8, 176 52" fill="none" stroke="#FFB27A" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/></svg><span class="art__flyer">${icon}</span></span></span></div>`;
  return `<div class="art art--pills" aria-hidden="true"><span class="art__p art__p1"></span><span class="art__p art__p2"></span><span class="art__card">${icon}</span><i class="art__s art__s1"></i><i class="art__s art__s2"></i><i class="art__s art__s3"></i></div>`;
}

/* ---------- iOS number pad, drawn as on the newest iOS, with the QuickType bar where the code from Mail shows up ----------
   Used where the real keyboard cannot show what we need to demonstrate (the e-mail code suggestion). */
const KB_DEL = '<svg viewBox="0 0 28 22" aria-hidden="true"><path d="M9.6 2h14.4a2.4 2.4 0 0 1 2.4 2.4v13.2a2.4 2.4 0 0 1-2.4 2.4H9.6L2 11z"/><path d="M13.5 7.2l7.6 7.6M21.1 7.2l-7.6 7.6"/></svg>';
export const iosKeypad = () => `<div class="ios-kb" role="group" aria-label="Klawiatura"><div class="ios-kb__bar" data-kb-bar></div><div class="ios-kb__grid">${
  [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']].map(([d, l]) => `<button class="ios-kb__key" type="button" data-k="${d}"><b>${d}</b><small>${l}</small></button>`).join('')
}<span class="ios-kb__key ios-kb__key--blank" aria-hidden="true"></span><button class="ios-kb__key" type="button" data-k="0"><b>0</b><small></small></button><button class="ios-kb__key ios-kb__key--del" type="button" data-k="del" aria-label="Usuń">${KB_DEL}</button></div></div>`;
export function bindIosKeypad(kb, onKey) { kb.addEventListener('pointerdown', (e) => e.stopPropagation());   // keys at the left edge must not start the back swipe
  $$('.ios-kb__key[data-k]', kb).forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('is-down'); buzz(4); onKey(b.dataset.k); setTimeout(() => b.classList.remove('is-down'), 110); }));
  return { suggest(label, value, onTap) { const bar = $('[data-kb-bar]', kb); bar.innerHTML = value ? `<button class="ios-kb__sug" type="button"><small>${label}</small><b>${value}</b></button>` : ''; if (value) $('button', bar).addEventListener('click', onTap); } }; }

/* ---------- Result of a check (e.g. the card): ok = an orange circle with a tick, error = the light red message ---------- */
const RES_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8.5"/></svg>';
const RES_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v6M12 7.2v.3"/></svg>';
// a picture for each kind of problem (Jarek and Kasper, 09.12: show what went wrong, not just that something did)
const RES_IC = {
  'card-q': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="15" height="11" rx="2.2"/><path d="M2.5 9h15"/><path d="M17.6 14.2a2.4 2.4 0 1 1 3.3 2.2c-.6.3-.9.7-.9 1.3M20 20.4v.1"/></svg>',
  bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.2L12 4.5l8.5 4.7M5.5 10v7M9.8 10v7M14.2 10v7M18.5 10v7M3.5 19.8h17"/></svg>',
  'card-off': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M4 3.5l16 17"/></svg>',
  excl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5v7M12 17.3v.2"/></svg>',
};
export const result = () => '<div class="lg-result" aria-live="polite"><div class="lg-result__clip"><div class="lg-result__in"><span class="lg-result__ic"></span><span class="lg-result__txt"><b></b><small></small></span></div></div></div>';
// a consent checkbox, with room for its message like a field
export const check = ({ name, html }) => `<div class="lg-field lg-check-wrap" data-f="${name}"><label class="lg-check"><input type="checkbox" name="${name}"><span class="lg-check__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4L18 8.5"/></svg></span><span class="lg-check__t">${html}</span></label><div class="lg-msg"><p></p></div></div>`;
export function showResult(el, kind, title, sub, icon, act) { if (!kind) { el.classList.remove('is-on'); return; }
  const old = $('.lg-result__act', el); if (old) old.remove();
  if (act) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lg-result__act'; b.textContent = act.label; b.addEventListener('click', act.fn); $('.lg-result__txt', el).append(b); }
  el.dataset.kind = kind; const ic = $('.lg-result__ic', el); ic.innerHTML = kind === 'ok' ? RES_OK : kind === 'info' ? RES_INFO : RES_IC[icon] || MSG_IC.error;
  $('b', el).textContent = title; $('small', el).textContent = sub || ''; el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on');
  if (kind === 'error') { ic.classList.remove('is-nudge'); void ic.offsetWidth; ic.classList.add('is-nudge'); } }

// a button that is waiting for the server shows a small loader instead of its label
// drag a horizontal scroller with the mouse (touch already scrolls natively); a drag does not count as a click
export function dragScroll(el) {
  let d = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; d = { x: e.clientX, left: el.scrollLeft, moved: false }; });
  addEventListener('pointermove', (e) => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) { d.moved = true; el.classList.add('is-dragging'); } if (d.moved) el.scrollLeft = d.left - dx; });
  addEventListener('pointerup', () => { if (!d) return; const moved = d.moved; d = null; el.classList.remove('is-dragging');
    if (moved) el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); });
}
export function busy(btn, on) { btn.classList.toggle('is-busy', on); btn.setAttribute('aria-busy', String(on)); }

/* ---------- Bottom sheets: date wheel and a choice sheet ---------- */
export const wheelSheet = (title = 'Data urodzenia', sub = 'Sprawdzimy ją razem z numerem karty.') => `<div class="lg-wheel" aria-hidden="true"><div class="lg-wheel__scrim"></div><div class="lg-wheel__sheet lg-dragpanel"><div class="lg-wheel__grab lg-handle"></div>
  <div class="lg-wheel__top lg-handle"><div><h2>${title}</h2><p>${sub}</p></div><button class="lg-wheel__x" type="button" data-wheel="cancel">Anuluj</button></div>
  <div class="lg-wheel__cols"><span class="lg-wheel__band"></span>${['d', 'm', 'y'].map((c) => `<div class="lg-wheel__col" data-c="${c}"><div class="lg-wheel__drum"></div><div class="lg-wheel__scroll"><ul></ul></div></div>`).join('')}</div>
  <button class="btn btn--secondary lg-wheel__ok" type="button" data-wheel="done">Gotowe</button></div></div>`;
export const choiceSheet = ({ title, sub, options, cta, skip }) => `<div class="lg-sheet" aria-hidden="true"><div class="lg-sheet__scrim"></div><div class="lg-sheet__in lg-dragpanel lg-handle"><div class="lg-wheel__grab"></div>
  <h2>${title}</h2><p>${sub}</p>
  <div class="lg-opts" role="radiogroup">${options.map((o, i) => `<button class="lg-opt" type="button" role="radio" aria-checked="${i === 0}" data-opt="${o.id}"><span class="lg-opt__ic">${o.icon}</span><span class="lg-opt__radio"></span><b>${o.title}</b><small>${o.sub}</small></button>`).join('')}</div>
  <button class="btn btn--dark" type="button" data-act="biocta">${cta}</button><button class="btn btn--secondary" type="button" data-act="bioskip">${skip}</button></div></div>`;
// choice tiles: one is picked, and its icon plays once (a soft press; the face looks around, the PIN dots blink)
export function bindChoice(root, onPick) { $$('.lg-opt', root).forEach((o) => o.addEventListener('click', () => {
  $$('.lg-opt', root).forEach((x) => x.setAttribute('aria-checked', String(x === o)));
  o.classList.remove('is-pop'); void o.offsetWidth; o.classList.add('is-pop'); clearTimeout(o._pop); o._pop = setTimeout(() => o.classList.remove('is-pop'), 800);
  buzz(6); onPick && onPick(o.dataset.opt); })); }
// sheets follow the finger: down moves them, up stretches them (rubber band), a flick or 90 px down closes
export function dragSheet(rootEl, panel, onClose, { handle } = {}) { let g = null;
  panel.addEventListener('pointerdown', (e) => { if (e.target.closest('button, input, .lg-wheel__cols') || (handle && !e.target.closest(handle))) return;
    g = { y: e.clientY, t: performance.now(), dy: 0, pb: parseFloat(getComputedStyle(panel).paddingBottom) }; rootEl.classList.add('is-drag'); panel.setPointerCapture(e.pointerId); });
  panel.addEventListener('pointermove', (e) => { if (!g) return; const dy = e.clientY - g.y; g.dy = dy;
    if (dy >= 0) { panel.style.transform = `translateY(${dy}px)`; panel.style.paddingBottom = ''; }
    else { panel.style.transform = 'translateY(0)'; panel.style.paddingBottom = `${g.pb + 110 * (1 - Math.exp(-(-dy) / 200))}px`; } });
  const end = () => { if (!g) return; const { dy, t } = g; g = null; rootEl.classList.remove('is-drag'); const v = dy / Math.max(1, performance.now() - t);
    panel.style.transform = ''; panel.style.paddingBottom = ''; if (dy > 90 || (dy > 24 && v > 0.55)) onClose(); };
  panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end); }
// date wheel: a drum like iOS; the scroller is invisible, the drum is drawn beside it (no 3D inside a scroller = no flicker)
export function createWheel(wheel, { onDone, onClose } = {}) {
  const ROW = 36, R = 126, SL = 6; const YEARS = []; for (let y = 1925; y <= 2026; y++) YEARS.push(y);
  const cols = {};
  const close = () => { wheel.classList.remove('is-open'); wheel.setAttribute('aria-hidden', 'true'); onClose && onClose(); };
  function paint(c) { const col = cols[c], f = col.sc.scrollTop / ROW, sel = Math.round(f); col.sel = Math.max(0, Math.min(col.items.length - 1, sel));
    col.slots.forEach((s, k) => { const i = sel + k - SL, th = ((i - f) * ROW) / R;
      if (i < 0 || i >= col.items.length || Math.abs(th) > 1.45) { s.style.visibility = 'hidden'; return; }
      s.style.visibility = ''; if (s._i !== i) { s.textContent = col.items[i]; s._i = i; }
      s.style.transform = `translateY(${(R * Math.sin(th)).toFixed(2)}px) rotateX(${(-th).toFixed(4)}rad)`;
      s.style.opacity = Math.max(0.1, Math.cos(th) ** 1.8).toFixed(3);
      s.classList.toggle('is-off', c === 'd' && i >= col.maxDay); }); }
  const updateMax = () => { cols.d.maxDay = new Date(YEARS[cols.y.sel], cols.m.sel + 1, 0).getDate(); };
  let settleT = 0; const settle = () => { clearTimeout(settleT); settleT = setTimeout(() => { if (cols.d.sel >= cols.d.maxDay) cols.d.sc.scrollTo({ top: (cols.d.maxDay - 1) * ROW, behavior: 'smooth' }); }, 180); };
  [['d', Array.from({ length: 31 }, (_, i) => String(i + 1))], ['m', MONTHS], ['y', YEARS.map(String)]].forEach(([c, items]) => {
    const el = $(`[data-c="${c}"]`, wheel), sc = $('.lg-wheel__scroll', el), drum = $('.lg-wheel__drum', el);
    $('ul', sc).innerHTML = items.map((t) => `<li>${t}</li>`).join(''); drum.innerHTML = '<span></span>'.repeat(SL * 2 + 1);
    cols[c] = { sc, items, slots: [...drum.children], sel: 0, maxDay: 31 };
    sc.addEventListener('scroll', () => { cancelAnimationFrame(cols[c].raf); cols[c].raf = requestAnimationFrame(() => { paint(c); if (c !== 'd') { updateMax(); paint('d'); } settle(); }); }, { passive: true });
    sc.addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li) return; sc.scrollTo({ top: [...li.parentNode.children].indexOf(li) * ROW, behavior: 'smooth' }); }); });
  // place and draw every column before the sheet moves, so nothing jumps while it slides in
  function set(d8) { const s = { d: +d8.slice(0, 2) - 1, m: +d8.slice(2, 4) - 1, y: Math.max(0, YEARS.indexOf(+d8.slice(4))) };
    Object.entries(s).forEach(([k, i]) => { cols[k].sc.scrollTop = i * ROW; cols[k].sel = i; }); updateMax(); ['m', 'y', 'd'].forEach(paint); }
  function open(d8 = '15061990') { set(d8); wheel.classList.add('is-open'); wheel.setAttribute('aria-hidden', 'false'); }
  $('[data-wheel="done"]', wheel).addEventListener('click', () => { const m = cols.m.sel + 1, y = YEARS[cols.y.sel], d = Math.min(cols.d.sel + 1, new Date(y, m, 0).getDate());
    close(); onDone && onDone(String(d).padStart(2, '0') + String(m).padStart(2, '0') + y); });
  $('.lg-wheel__scrim', wheel).addEventListener('click', close); $('[data-wheel="cancel"]', wheel).addEventListener('click', close);
  dragSheet(wheel, $('.lg-wheel__sheet', wheel), close);
  return { open, close, set }; }

/* ---------- System pieces, drawn like iOS (system font): alert, Face ID HUD, notification ---------- */
export const alertBox = ({ title, body, no, ok }) => `<div class="ios-alert" aria-hidden="true" role="alertdialog"><div class="ios-alert__box"><div class="ios-alert__txt"><b>${title}</b><p>${body}</p></div>
  <div class="ios-alert__btns"><button type="button" data-alert="no">${no}</button><button type="button" data-alert="ok">${ok}</button></div></div></div>`;
export const hud = (label = 'Face ID') => `<div class="ios-hud" aria-hidden="true"><div class="ios-hud__box"><svg class="ios-hud__g" viewBox="0 0 24 24">${FACE}<path class="fx-check" d="M7.2 12.6l3.2 3.2 6.6-7.4"/></svg><span>${label}</span></div></div>`;
export function runHud(el, done) { el.classList.remove('is-run', 'is-done'); el.classList.add('is-on'); void el.offsetWidth; el.classList.add('is-run');
  setTimeout(() => { el.classList.add('is-done'); buzz(12); }, 1250); setTimeout(() => { el.classList.remove('is-on'); done && done(); }, 2150); }
export const note = ({ app = 'POCZTA', title = 'Bezcenne Chwile' } = {}) => `<div class="ios-note" aria-hidden="true" role="status"><span class="ios-note__ic">${IC.mail}</span><span class="ios-note__body"><span class="ios-note__app">${app}<em>teraz</em></span><b>${title}</b><span class="ios-note__msg"></span></span></div>`;
// the notification: a tap acts, a flick up puts it away
export function bindNote(el, { onTap }) { let g = null;
  const hide = () => { el.classList.remove('is-on'); el.setAttribute('aria-hidden', 'true'); el.style.removeProperty('--ny'); };
  el.addEventListener('pointerdown', (e) => { g = { y: e.clientY, dy: 0 }; el.classList.add('is-drag'); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!g) return; g.dy = e.clientY - g.y; const dy = g.dy < 0 ? g.dy : 14 * (1 - Math.exp(-g.dy / 40)); el.style.setProperty('--ny', `${dy}px`); });
  const end = () => { if (!g) return; const dy = g.dy; g = null; el.classList.remove('is-drag'); if (dy < -24) hide(); else { el.style.removeProperty('--ny'); if (Math.abs(dy) < 6) { hide(); onTap && onTap(); } } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  let t = 0; const show = (msg, ms = 9000) => { $('.ios-note__msg', el).textContent = msg; el.style.removeProperty('--ny'); el.classList.add('is-on'); el.setAttribute('aria-hidden', 'false'); clearTimeout(t); if (ms) t = setTimeout(hide, ms); };
  return { show, hide }; }
