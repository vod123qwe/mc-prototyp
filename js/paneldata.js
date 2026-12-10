/* What the prototype panel knows about the app (desktop side panel and the phone's bottom sheet share it, Jarek 10.12):
   the map of screens, what can be switched on each screen, hints, and the states to play */
export const MAP = [
  { area: 'onb', title: 'Onboarding', items: [['onb-0', 'Płać kartą, zbieraj punkty'], ['onb-1', 'Ponad 150 nagród'], ['onb-2', 'Oferty specjalne']] },
  { area: 'login', title: 'Logowanie', flow: { key: 'bc-login-flow', def: 'tabs', opts: [['tabs', 'A · Zakładki'], ['pick', 'B · Wybór na start']], extra: { pick: [['login-pick', 'Wybór: karta albo e-mail']] } }, items: [['login-main', 'Karta i data urodzenia'], ['login-mail', 'E-mail i hasło'], ['login-complete', 'Uzupełnij dane konta'], ['login-code', 'Kod z poczty'], ['login-bio', 'Face ID albo PIN'], ['login-pin', 'Ustaw PIN'], ['login-reset', 'Nie pamiętasz hasła'], ['login-sent', 'Link wysłany'], ['login-locked', 'Konto zablokowane']] },
  { area: 'join', title: 'Rejestracja', items: [['join-1', 'Sprawdź swoją kartę'], ['join-2', 'Potwierdź w aplikacji banku'], ['join-data', 'Uzupełnij dane (karta z banku)'], ['join-3', 'Na co zbierasz?']] },
  { area: 'join', title: 'Rejestracja: obecna aplikacja', items: [['join-5', 'Jak zbierać punkty?'], ['join-6', 'Co Cię interesuje?'], ['join-7', 'Wybierz nagrodę']] },
  { area: 'home', title: 'Po zalogowaniu', items: [['home', 'Pulpit']] },
];
// what can be switched on each screen: [panel section id, item label] (Jarek, 09.12: the "Ekran" tab follows the chosen screen)
const ONB = [['onboarding', 'Wygląd']], ART = [['login', 'Ilustracja na ekranach stanu']];
export const PROPS = { 'onb-0': ONB, 'onb-1': ONB, 'onb-2': ONB,  'join-1': [['join', 'Bank karty']], 'join-2': [['join', 'Po aktywacji'], ['join', 'Bank karty']], 'join-3': [['join', 'Po aktywacji', 'flow']], 'join-5': [['join', 'Po aktywacji', 'flow']], 'join-6': [['join', 'Po aktywacji', 'flow']], 'join-7': [['join', 'Po aktywacji', 'flow']], 'join-data': [['join', 'Bank karty']] };
// states that follow from what you type on the screen
export const HINTS = { 'join-1': 'Wynik sprawdzenia karty zależy od pierwszej cyfry: 1 nie rozpoznajemy, 2 bank spoza programu, 3 karta Mastercard spoza programu (propozycja zamówienia innej), 4 to nie jest karta Mastercard, 6 karta już w programie z banku (uzupełnij dane), 5 i 7–9 karta bierze udział.',
  'join-data': 'Pojawia się po karcie zaczynającej się od 6: bank dodał ją do programu, brakuje konta w aplikacji.',
  'login-complete': 'Pojawia się po zalogowaniu kartą zaczynającą się od 6 (albo po wyborze „Karta z banku, bez konta”).',
  'join-3': 'Bez wybranego celu przycisk podpowiada, czego brakuje. Wybrane cele trafiają na pulpit.' };
// states to play on a screen (Jarek, 09.12): a click puts sample data in and shows the answer on the phone
export const STATES = {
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
export const screenName = (id) => { for (const g of MAP) { const f = g.items.find(([k]) => k === id); if (f) return [g.title, f[1]]; } return ['', '']; };
