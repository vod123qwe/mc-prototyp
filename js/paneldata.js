/* What the prototype panel knows about the app (desktop side panel and the phone's bottom sheet share it, Jarek 10.12):
   the map of screens, what can be switched on each screen, hints, and the states to play */
export const MAP = [
  { area: 'onb', title: 'Onboarding', items: [['onb-intro', 'Splash: logo Mastercard'], ['onb-0', 'Płać kartą, zbieraj punkty'], ['onb-1', 'Ponad 150 nagród'], ['onb-2', 'Oferty specjalne']] },
  { area: 'login', title: 'Logowanie', flow: { vid: 'login-flow', key: 'bc-login-flow', def: 'tabs', opts: [['tabs', 'A · Zakładki'], ['pick', 'B · Wybór na start']], extra: { pick: [['login-pick', 'Wybór: karta albo e-mail']] } }, items: [['login-main', 'Karta i data urodzenia'], ['login-mail', 'E-mail i hasło'], ['login-complete', 'Uzupełnij dane konta'], ['login-code', 'Kod z poczty'], ['login-bio', 'Face ID albo PIN'], ['login-pin', 'Ustaw PIN'], ['login-reset', 'Nie pamiętasz hasła'], ['login-sent', 'Link wysłany'], ['login-locked', 'Konto zablokowane']] },
  { area: 'join', title: 'Rejestracja', flow: { vid: 'join-flow', key: 'bc-join-flow', def: 'ours', opts: [['ours', 'Nasza'], ['theirs', 'Obecna']], swap: { theirs: [['join-3', [['join-5', 'Jak zbierać punkty?'], ['join-6', 'Co Cię interesuje?'], ['join-7', 'Wybierz nagrodę']]]] } },
    items: [['join-1', 'Sprawdź swoją kartę'], ['join-2', 'Potwierdź w aplikacji banku'], ['join-data', 'Uzupełnij dane (karta z banku)'], ['join-3', 'Na co zbierasz?']] },
  { area: 'home', title: 'Po zalogowaniu', items: [['home', 'Pulpit']] },
];
// states that follow from what you type on the screen
export const HINTS = { 'home': 'Punkty to jedno saldo: procent przy celu mówi, ile nagrody saldo już pokrywa. Plus przy nagrodzie dodaje ją do celów.', 'join-1': 'Wynik sprawdzenia karty zależy od pierwszej cyfry: 1 nie rozpoznajemy, 2 bank spoza programu, 3 karta Mastercard spoza programu (propozycja zamówienia innej), 4 to nie jest karta Mastercard, 6 karta już w programie z banku (uzupełnij dane), 5 i 7–9 karta bierze udział.',
  'join-data': 'Pojawia się po karcie zaczynającej się od 6: bank dodał ją do programu, brakuje konta w aplikacji.',
  'login-complete': 'Pojawia się po zalogowaniu kartą zaczynającą się od 6 (albo po wyborze „Karta z banku, bez konta”).',
  'join-3': 'Bez wybranego celu przycisk podpowiada, czego brakuje. Wybrane cele trafiają na pulpit.' };
// states to play on a screen (Jarek, 09.12): a click puts sample data in and shows the answer on the phone
export const STATES = {
  'home': [['points', 'Z punktami, trzy cele'], ['fresh', 'Nowa osoba, 0 pkt'], ['reached', 'Cel osiągnięty']],
  'login-main': [['card-ok', 'Poprawne dane'], ['card-badnum', 'Zły numer karty'], ['card-mismatch', 'Dane się nie zgadzają'], ['card-notin', 'Karta spoza programu'],
    ['card-factory', 'Karta z banku, bez konta'], ['card-locked', 'Za dużo prób'], ['card-empty', 'Puste pola']],
  'login-mail': [['mail-ok', 'Poprawne dane'], ['mail-bad', 'Zły adres e-mail'], ['mail-empty', 'Puste pola']],
  'login-complete': [['complete-ok', 'Poprawne dane'], ['complete-empty', 'Puste pola']],
  'login-code': [['code-ok', 'Kod z poczty'], ['code-bad', 'Zły kod']],
  'login-pin': [['pin-ok', 'PIN ustawiony'], ['pin-weak', 'Za prosty PIN'], ['pin-mismatch', 'PIN-y się różnią']],
  'login-reset': [['reset-ok', 'Link wysłany'], ['reset-bad', 'Zły adres e-mail']],
  'join-1': [['ok', 'Karta bierze udział'], ['factory', 'Karta już w programie (z banku)'], ['type', 'Karta Mastercard spoza programu'], ['bank', 'Bank nie bierze udziału'],
    ['notmc', 'To nie jest karta Mastercard'], ['unknown', 'Nie rozpoznajemy karty'], ['short', 'Za mało cyfr'], ['empty', 'Puste pole']],
  'join-data': [['bad', 'Zły e-mail i data'], ['empty', 'Puste pola']],
  'join-3': [['some', 'Dwa cele wybrane'], ['none', 'Bez wybranego celu'], ['filter', 'Sortuj i filtruj']],
};
// every screen a section can show, in any of its path variants
const allItems = (g) => { const out = [...g.items]; if (g.flow) { Object.values(g.flow.extra || {}).forEach((l) => out.push(...l)); Object.values(g.flow.swap || {}).forEach((sw) => sw.forEach(([, l]) => out.push(...l))); } return out; };
export const screenName = (id) => { for (const g of MAP) { const f = allItems(g).find(([k]) => k === id); if (f) return [g.title, f[1]]; } return ['', '']; };
// the list of screens a section shows in its chosen path variant: extra screens go on top, swapped ones replace a screen
export const flowItems = (g, val) => { if (!g.flow) return g.items; let items = [...((g.flow.extra || {})[val] || []), ...g.items];
  ((g.flow.swap || {})[val] || []).forEach(([id, rep]) => { const i = items.findIndex((x) => x[0] === id); if (i >= 0) items.splice(i, 1, ...rep); }); return items; };

/* ---------- the register of variants (Jarek, 10.12): one place that says what can vary, where, and in one sentence how.
   kind: 'path' a different path (other screens), 'visual' the same screen drawn differently, 'content' data to test with.
   via: the app's own setting (its section and label), so the app keeps doing what it does on a change; otherwise a stored key */
export const KINDS = [['path', 'Ścieżka'], ['visual', 'Warianty wizualne'], ['content', 'Dane do testu']];
export const VARIANTS = [
  { id: 'onb-look', shot: () => 'onb-0', kind: 'visual', area: 'onb', title: 'Wygląd onboardingu', screens: ['onb-0', 'onb-1', 'onb-2'], key: 'bc-preset-v2', def: 'zdjecie', via: ['onboarding', 'Wygląd'],
    // every variant starts with a letter, A is always the default (Jarek, 10.12: easier to talk about)
    opts: [['zdjecie', 'A · Ciemny ze zdjęciem', 'U góry przyciemnione zdjęcie miejsca: kawiarnia, kino, podróż.'],
      ['poswiata', 'B · Ciemny bez zdjęcia', 'Ciemne tło z kropkami w kolorach marki; nic nie odciąga od terminala i karty.'],
      ['jasny', 'C · Jasny', 'Kremowe tło, jasny terminal i białe pigułki z punktami.'],
      ['marka-wideo', 'D · Jasny z wideo', 'Białe tło marki i wideo w pigułce; przy przesuwaniu scena zmienia kształt.']] },
  { id: 'login-flow', shot: (val) => (val === 'pick' ? 'login-pick' : 'login-main'), kind: 'path', area: 'login', title: 'Ścieżka logowania', key: 'bc-login-flow', def: 'tabs',
    opts: [['tabs', 'A · Zakładki', 'Karta i e-mail na jednym ekranie, przełączane zakładkami.'],
      ['pick', 'B · Wybór na start', 'Najpierw dwa kafelki, kartą albo e-mailem, a dopiero potem pola.']],
    after: (val, where, api) => api.go(val === 'pick' ? 'login-pick' : 'login-main') },
  { id: 'login-sw', shot: () => 'login-main', kind: 'visual', area: 'login', title: 'Przełącznik karta / e-mail', screens: ['login-main', 'login-mail'], when: ['bc-login-flow', 'tabs', 'tabs'], key: 'bc-login-sw', def: 'segment', event: 'bc-login-sw',
    opts: [['segment', 'A · Przełącznik segmentowy', 'Dwa przyciski w szarej ramce o lekko zaokrąglonych rogach; wybrany na białym tle.'],
      ['tabs', 'B · Zakładki', 'Podkreślenie pod wybraną zakładką i ikona w kolorze marki.'],
      ['tiles', 'C · Kafelki', 'Dwa małe kafelki z ikoną; wybrany w pomarańczowej ramce.']] },
  { id: 'join-flow', shot: (val) => (val === 'theirs' ? 'join-5' : 'join-3'), kind: 'path', area: 'join', title: 'Po aktywacji', screens: ['join-2', 'join-3', 'join-5', 'join-6', 'join-7'], key: 'bc-join-flow', def: 'ours', via: ['join', 'Po aktywacji'],
    opts: [['ours', 'A · Od razu cele', 'Po aktywacji od razu wybór celów, z filtrami i sortowaniem.'],
      ['theirs', 'B · Obecna: powitanie', 'Jak w obecnej aplikacji: powitanie, zainteresowania, potem katalog i jedna nagroda.']],
    after: (val, where, api) => { if (/^join-[3567]$/.test(where)) api.go(val === 'theirs' ? (where === 'join-3' ? 'join-7' : where) : 'join-3'); } },
  { id: 'home-top', shot: () => 'home', kind: 'visual', area: 'home', title: 'Góra pulpitu', screens: ['home'], key: 'bc-home-top', def: 'i', event: 'bc-home-top',
    // trimmed by Jarek (10.12): out went the goals in a box (d), the band the drawer covers (b), the big circle (e) and the circle from the corner (f, replaced by the wheel)
    opts: [['i', 'A · Koło celów', 'Okrągłe zdjęcia celów na łuku dużego koła: przesuwasz, koło się obraca, a miękka sprężyna dociąga najbliższy cel.'],
      ['g', 'B · Karuzela kart', 'Saldo u góry, pod nim duże karty-pigułki ze zdjęciem celu; przesuwasz palcem, karta dociąga się do środka, tekst pod nią się podmienia.'],
      ['h', 'C · Talia pigułek w ciemnej karcie', 'Jasna góra; cele jako pigułki ułożone w talię w ciemnej karcie: przednia jedzie za palcem, następna wysuwa się zza niej.'],
      ['a', 'D · Ciemne pasmo, karty na szufladzie', 'Saldo na grafitowym paśmie z kropkami marki; karty celów nachodzą na białą szufladę.'],
      ['c', 'E · Jasny', 'Biel i przestrzeń, karty celów na szarym tle, pomarańcz tylko przy punktach i postępie.']] },
  { id: 'home-bal', shot: () => 'home', kind: 'visual', area: 'home', title: 'Saldo', screens: ['home'], key: 'bc-home-bal', def: 'a', event: 'bc-home-bal',
    opts: [['a', 'A · Z przyciskiem Historia', 'Duże saldo, pod nim data wygaśnięcia i osobny przycisk Historia.'],
      ['b', 'B · W jednej linii', 'Saldo po lewej, po prawej data wygaśnięcia ze strzałką do historii; bez osobnego przycisku.'],
      ['c', 'C · Na pomarańczowym banerze', 'Saldo w jednej linii na karcie w gradiencie marki, z kołami sygnetu w tle.']] },
  { id: 'home-deck', shot: () => 'home', kind: 'visual', area: 'home', title: 'Ruch kart w ciemnej karcie', screens: ['home'], key: 'bc-home-deck', def: 'a', event: 'bc-home-deck', when: ['bc-home-top', 'h', 'i'],
    opts: [['a', 'A · Talia', 'Przednia pigułka odlatuje w bok i chowa się za talię, następna wysuwa się z miękkim dobiciem, znacznik wskakuje po osiadnięciu.'],
      ['b', 'B · Pasek w karcie', 'Pigułki przewijają się w karcie i dociągają do środka; boczne mniejsze i przygaszone.'],
      ['c', 'C · Okno z paralaksą', 'Pigułka stoi jak okno, przewijają się w niej zdjęcia: nowe wjeżdża, stare odjeżdża wolniej i ciemnieje.']] },
  { id: 'home-mark', shot: () => 'home', kind: 'visual', area: 'home', title: 'Oznaczenie postępu (karty)', screens: ['home'], key: 'bc-home-mark', def: 'a', event: 'bc-home-mark', when: ['bc-home-top', ['g', 'h', 'i'], 'i'],
    opts: [['a', 'A · Pigułka z wypełnieniem', 'Szklana pigułka na zdjęciu wypełnia się pomarańczem do poziomu postępu; przy celu pomarańczowa z fajką i „Gotowe”.'],
      ['b', 'B · Mini pierścień', 'Biała pigułka z małym pierścieniem postępu i procentem; przy celu fajka w kółku i „Gotowe”.'],
      ['c', 'C · Pomarańczowa pigułka', 'Sam procent na pomarańczowej pigułce, jak w szkicu.'],
      ['d', 'D · Procent i punkty', 'Pomarańczowa pigułka z procentem albo „Gotowe”, a pod nią biała z punktami, np. 800 / 800 pkt.']] },
  { id: 'home-fast', shot: () => 'home', kind: 'visual', area: 'home', title: 'Zbieraj szybciej', screens: ['home'], key: 'bc-home-fast', def: 'd', event: 'bc-home-fast',
    opts: [['d', 'A · Białe boksy na szarości', 'Trzy białe boksy ze zdjęciem na delikatnie szarym, zaokrąglonym tle, jak na stronie programu.'],
      ['a', 'B · Wiersze ze zdjęciem', 'Dwa białe wiersze z cienką ramką i zdjęciem.'],
      ['b', 'C · Karuzela kart', 'Karty ze zdjęciem i dużym znacznikiem (+2 pkt, ×2), przesuwane palcem.'],
      ['c', 'D · Lekka lista', 'Bez ramek: pomarańczowy znacznik, nazwa i warunek, linie między wierszami.']] },
  { id: 'home-drawer', shot: () => 'home', kind: 'visual', area: 'home', title: 'Szuflada', screens: ['home'], key: 'bc-home-drawer', def: 'a', event: 'bc-home-drawer',
    opts: [['a', 'A · Biała z liniami', 'Biała szuflada, sekcje rozdzielone cienkimi liniami.'],
      ['b', 'B · Kremowa z białymi boksami', 'Kremowe tło, każda sekcja w białym zaokrąglonym kontenerze, jak w aplikacjach bankowych.']] },
  { id: 'home-promo', shot: () => 'home', kind: 'visual', area: 'home', title: 'Baner promocji', screens: ['home'], key: 'bc-home-promo', def: 'a', event: 'bc-home-promo',
    opts: [['a', 'A · Koła sygnetu', 'Zdjęcie w jednym kole, drugie koło w czerwieni i pomarańczu za nim, ucięte krawędzią karty.'],
      ['b', 'B · Zdjęcie w pigułce', 'Pozioma pigułka ze zdjęciem wchodzi z prawej na 70% wysokości, ucięta krawędzią.']] },
  { id: 'home-partners', shot: () => 'home', kind: 'visual', area: 'home', title: 'Partnerzy', screens: ['home'], key: 'bc-home-partners', def: 'c', event: 'bc-home-partners',
    opts: [['c', 'A · Lista', 'Wiersze: logo, nazwa i branża, po prawej pomarańczowy znacznik +2 pkt za każde 5 zł.'],
      ['a', 'B · Karty z kursem', 'Karuzela kart: logo, nazwa i kurs narysowany jako wymiana 5 zł na +2 pkt.'],
      ['b', 'C · Ściana logotypów', 'Białe kafle z samym logo i krótkim kursem pod spodem; ostatni kafel prowadzi do wszystkich.']] },
  { id: 'home-how', shot: () => 'home', kind: 'visual', area: 'home', title: 'Jak działa program', screens: ['home'], key: 'bc-home-how', def: 'c', event: 'bc-home-how',
    opts: [['c', 'A · Pasek kroków', 'Poziomy pasek: trzy kółka połączone linią, opisy pod spodem.'],
      ['a', 'B · Kroki na linii', 'Trzy numerowane kroki jeden pod drugim, połączone kropkowaną linią.'],
      ['b', 'C · Trzy kafle', 'Trzy kafle obok siebie: ikona, krok i jedno zdanie.']] },
  { id: 'join-bank', shot: () => 'join-2', kind: 'content', area: 'join', title: 'Bank karty', screens: ['join-1', 'join-2', 'join-data'], key: 'bc-join-bank', def: 'velo', via: ['join', 'Bank karty'],
    opts: [['velo', 'VeloBank', 'Instrukcja z logo VeloBanku i jego trzema krokami.'],
      ['generic', 'Inny bank', 'Ogólna instrukcja, bez logo banku.']] },
];
export const variantById = (id) => VARIANTS.find((v) => v.id === id);
// env: { api: the app's window.__bc, store: its localStorage, win: its window }
const viaItem = (v, api) => { if (!v.via || !api) return null; const sec = api.sections().find((x) => x.id === v.via[0]); return sec ? sec.items.find((x) => x.label === v.via[1]) : null; };
export function variantValue(v, env) { const it = viaItem(v, env.api); if (it) return String(it.get()); return (env.store && env.store.getItem(v.key)) || v.def; }
export function variantTitle(v, val) { const o = v.opts.find((x) => x[0] === val); return o ? o[1] : ''; }
export function variantsAt(where, env) {
  return VARIANTS.filter((v) => (v.screens ? v.screens.includes(where) : (where || '').startsWith(v.area + '-'))
    && (!v.when || [].concat(v.when[1]).includes((env.store && env.store.getItem(v.when[0])) || v.when[2])));
}
export function applyVariant(v, val, env, where) {
  const it = viaItem(v, env.api);
  if (it) it.set(val); else { env.store.setItem(v.key, val); if (v.event && env.win) env.win.dispatchEvent(new Event(v.event)); }
  if (v.after && env.api) v.after(val, where, env.api);
}
// the chooser's cards: the same in the desktop overlay and the phone's sheet
const KIND_OF = { path: 'Wariant ścieżki', visual: 'Wariant wizualny', content: 'Dane do testu' };
export const chooserHTML = (v, cur, cls) => `<small class="${cls}__kind">${KIND_OF[v.kind]}</small><b class="${cls}__title">${v.title}</b>
  <div class="${cls}__opts" role="radiogroup">${v.opts.map(([val, t, d]) => `<button type="button" role="radio" aria-checked="${val === cur}" class="${cls}__o${val === cur ? ' is-on' : ''}" data-val="${val}"><i></i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>`;
