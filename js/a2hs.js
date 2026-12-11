// "Add to Home Screen" (Jarek, 11.12): the first time someone opens the prototype in a phone's browser (e.g. from the QR code),
// a sheet explains how to keep it on the home screen, where it runs full screen like an app. iPhone and Android get their own steps;
// on Android, when the browser offers it, one button adds the shortcut. Nothing shows when the prototype already runs from the
// shortcut, inside the desktop panel (iframes, ?app=1), on a computer, or after "Pomiń".
(function () {
  var KEY = 'bc-a2hs';
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var framed = window.top !== window || /[?&]app=1\b/.test(location.search);
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var phone = ios || android || (window.matchMedia && matchMedia('(pointer: coarse)').matches && innerWidth < 820);
  var seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) {}
  if (standalone || framed || !phone || seen) return;

  var deferred = null;   // Android's own install prompt, when the browser offers it
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; syncAndroid(); });
  window.addEventListener('appinstalled', function () { remember('installed'); close(); });

  var I = function (d, cls) { return '<svg class="a2hs__i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var SHARE = I('<path d="M12 3.5v11M8 7.2l4-3.7 4 3.7"/><path d="M8.5 10.5H6.8a1.8 1.8 0 0 0-1.8 1.8v6.4a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8v-6.4a1.8 1.8 0 0 0-1.8-1.8h-1.7"/>');
  var PLUSBOX = I('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>');
  var DOTS = I('<circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/>', 'is-fill');
  var HOME = I('<path d="M4.5 11L12 4.8l7.5 6.2V19a1 1 0 0 1-1 1H14v-5h-4v5H5.5a1 1 0 0 1-1-1z"/>');
  var step = function (n, ic, html) { return '<li><span class="a2hs__n">' + n + '</span><span class="a2hs__t">' + html + '</span>' + ic + '</li>'; };
  var stepsIOS = step(1, SHARE, 'Dotknij <b>Udostępnij</b> w pasku Safari (czasem pod <b>•••</b>)') + step(2, PLUSBOX, 'Wybierz <b>Do ekranu początkowego</b>') + step(3, HOME, 'Dotknij <b>Dodaj</b> i otwórz ikonę z ekranu');
  var stepsAndroid = step(1, DOTS, 'Otwórz menu przeglądarki <b>⋮</b>') + step(2, PLUSBOX, 'Wybierz <b>Dodaj do ekranu głównego</b> albo <b>Zainstaluj aplikację</b>') + step(3, HOME, 'Potwierdź i otwórz ikonę z ekranu');

  var el = document.createElement('div');
  el.className = 'a2hs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'a2hs-t');
  el.innerHTML = '<div class="a2hs__scrim"></div><div class="a2hs__sheet"><span class="a2hs__grab" aria-hidden="true"></span>'
    + '<div class="a2hs__art" aria-hidden="true"><img src="icons/icon-192.png" alt=""><span class="a2hs__plus">' + I('<path d="M12 6v12M6 12h12"/>') + '</span></div>'
    + '<h2 id="a2hs-t">Dodaj prototyp do ekranu początkowego</h2>'
    + '<p class="a2hs__lead">Otworzy się na pełnym ekranie, bez paska przeglądarki, tak jak prawdziwa aplikacja.</p>'
    + '<ol class="a2hs__steps">' + (android ? stepsAndroid : stepsIOS) + '</ol>'
    // the shortcut keeps its own storage, so behind the password (Netlify) it asks for it once more
    + (/netlify\.app$/.test(location.hostname) ? '<p class="a2hs__note">Przy pierwszym uruchomieniu ze skrótu wpisz hasło jeszcze raz.</p>' : '<span class="a2hs__gap"></span>')
    + '<button class="a2hs__btn a2hs__btn--main" type="button" data-a2hs="install" hidden>Dodaj do ekranu</button>'
    + '<button class="a2hs__btn" type="button" data-a2hs="ok">Rozumiem</button>'
    + '<button class="a2hs__link" type="button" data-a2hs="skip">Pomiń, przejdź do prototypu</button></div>';

  function remember(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function syncAndroid() { var b = el.querySelector('[data-a2hs="install"]'); if (!b) return; b.hidden = !deferred; el.querySelector('[data-a2hs="ok"]').classList.toggle('a2hs__btn--main', !deferred); }
  function close() { el.classList.remove('is-on'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 420); }
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a2hs]'); if (!b && !e.target.classList.contains('a2hs__scrim')) return;
    var act = b ? b.getAttribute('data-a2hs') : 'skip';
    if (act === 'install' && deferred) { deferred.prompt(); deferred.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { remember('installed'); close(); } }); deferred = null; syncAndroid(); return; }
    remember(act === 'ok' ? 'seen' : 'skipped'); close();
  });
  function show() { document.body.appendChild(el); syncAndroid(); requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-on'); }); }); }
  // a moment after the start, so the first screen is there behind it
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(show, 900); }); else setTimeout(show, 900);
})();
