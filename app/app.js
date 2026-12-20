// Ekrany aplikacji, każdy z własnym adresem po #:
// #start, #terminy, #szczegoly?id=3, #zapis?id=3, #moje, #logowanie, #prowadzacy, #dodaj
const SCREENS = {
  start: {title: 'Start', nav: 'start', render: renderStart},
  terminy: {title: 'Wolne terminy', nav: 'terminy', render: renderTerminy},
  szczegoly: {title: 'Szczegóły terminu', nav: 'terminy', render: renderSzczegoly},
  zapis: {title: 'Zapis na konsultacje', nav: 'terminy', render: renderZapis},
  moje: {title: 'Moje zapisy', nav: 'moje', render: renderMoje},
  prowadzacy: {title: 'Terminy prowadzącego', nav: 'prowadzacy', render: renderProwadzacy},
  dodaj: {title: 'Dodaj termin', nav: 'prowadzacy', render: renderDodaj},
  logowanie: {title: 'Logowanie', nav: 'logowanie', render: renderLogowanie}
};
const main = document.getElementById('main');
let baza = [];        // terminy z pliku dane/terminy.json
let terminy = [];     // terminy z pliku + terminy dodane przez prowadzących
let prowadzacy = [];  // konta prowadzących z pliku dane/prowadzacy.json (imię i kod dostępu)

// Dane trzymamy w localStorage (brak serwera):
//   konsultacje_user    - zalogowane konto: {rola: 'student', imie, album} albo {rola: 'prowadzacy', imie}
//   konsultacje_zapisy  - zapisy studentów na terminy
//   konsultacje_terminy - terminy dodane przez prowadzących
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const user = () => { const u = load('konsultacje_user', null); return u && !u.rola ? {...u, rola: 'student'} : u; };
const jestStudent = () => user()?.rola === 'student';
const jestProwadzacy = () => user()?.rola === 'prowadzacy';
const zapisy = () => load('konsultacje_zapisy', []);
const dodane = () => load('konsultacje_terminy', []);
const odwolane = () => load('konsultacje_odwolane', []);   // id terminów z pliku, które prowadzący usunął
const mojeZapisy = () => { const u = user(); return u && u.rola === 'student' ? zapisy().filter(z => z.album === u.album) : []; };
const zapisaniNa = t => zapisy().filter(z => z.terminId === t.id);
const zajete = t => t.zapisani + zapisaniNa(t).length;
const wolne = t => Math.max(0, t.limit - zajete(t));
const FORMA = {stacjonarnie: 'Stacjonarnie', online: 'Online (link)'};

// Daty: porównujemy teksty RRRR-MM-DD, dzisiejsza data liczona w czasie lokalnym.
const dzis = () => new Date().toLocaleDateString('sv-SE');
const minal = t => t.data < dzis();
const poDacie = (a, b) => (a.data + a.godzina).localeCompare(b.data + b.godzina);
const fmt = d => new Date(d + 'T12:00').toLocaleDateString('pl-PL', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});

// Odmiana po polsku: 1 wolne miejsce, 2-4 wolne miejsca, 5+ wolnych miejsc (ale 12-14 wolnych miejsc).
function miejsca(n) {
  if (n === 1) return '1 wolne miejsce';
  const d = n % 10, s = n % 100;
  return d >= 2 && d <= 4 && (s < 12 || s > 14) ? n + ' wolne miejsca' : n + ' wolnych miejsc';
}

const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'};
const h = s => String(s).replace(/[&<>"]/g, c => ESC[c]);
const crumbs = (...p) => '<p class="crumbs"><a href="#start">Start</a>' + p.map(x => ' / ' + x).join('') + '</p>';
const link = (key, id) => '#' + key + (id ? '?id=' + id : '');
const znajdz = id => terminy.find(t => String(t.id) === String(id));
const listaProwadzacych = () => [...new Set(terminy.map(t => t.prowadzacy))].sort((a, b) => a.localeCompare(b, 'pl'));
// Zdjęcie sali dla nowego terminu: bierzemy je z terminu z pliku, który odbywa się w tej samej sali.
const zdjecieSali = sala => (baza.find(t => t.zdjecie && t.sala.toLowerCase() === String(sala).trim().toLowerCase()) || {}).zdjecie || null;
const zdjecie = t => (t.zdjecie || (t.dodany && zdjecieSali(t.sala)))     // terminy dodane wcześniej też dostają zdjęcie
  ? `<img class="photo" src="${h(t.zdjecie || zdjecieSali(t.sala))}" alt="Zdjęcie: ${h(t.sala)}">`
  : '<div class="photo none" role="img" aria-label="Brak zdjęcia">Brak zdjęcia</div>';

function renderStart() {
  return `<h1>Czego potrzebujesz?</h1>
  <div class="tiles">
    <a class="tile primary" href="#terminy"><strong>Znajdź termin</strong>Przeglądaj wolne konsultacje i zapisz się.</a>
    <a class="tile" href="#moje"><strong>Moje zapisy</strong>Sprawdź swoje wizyty lub zrezygnuj.</a>
    <a class="tile" href="#prowadzacy"><strong>Terminy prowadzącego</strong>Dla prowadzących: dodaj termin i zobacz zapisanych.</a>
  </div>`;
}

function brakTerminu() {
  return `${crumbs('Wolne terminy')}<h1>Nie znaleziono terminu</h1><div class="panel"><p class="note">Termin o takim numerze nie istnieje.</p><a class="btn" href="#terminy">Wróć do listy</a></div>`;
}

function detailHtml(t) {
  return `${zdjecie(t)}<h2>${h(t.tytul)}</h2><dl><dt>Prowadzący</dt><dd>${h(t.prowadzacy)}</dd>
  <dt>Data</dt><dd>${fmt(t.data)}</dd><dt>Godzina</dt><dd>${h(t.godzina)}</dd>
  <dt>Miejsce</dt><dd>${h(t.sala)}</dd>
  <dt>Wolne miejsca</dt><dd>${wolne(t)} z ${t.limit}</dd>
  <dt>Zapisani</dt><dd>${zajete(t)}</dd></dl>${t.opis ? `<p>${h(t.opis)}</p>` : ''}`;
}

// ---------- Lista terminów z filtrami ----------
function filtrowane(p) {
  const q = (p.get('q') || '').trim().toLowerCase(), prow = p.get('prow') || '', od = p.get('od') || '';
  return terminy.filter(t => !minal(t)
    && (!q || (t.tytul + ' ' + t.prowadzacy).toLowerCase().includes(q))
    && (!prow || t.prowadzacy === prow) && (!od || t.data >= od) && (!p.get('wolne') || wolne(t) > 0)).sort(poDacie);
}

function listaHtml(p) {
  const w = filtrowane(p);
  const aktualne = terminy.filter(t => !minal(t)).length;
  if (!w.length) return '<p class="note">Brak terminów spełniających wybrane filtry.</p>';
  return `<p class="note">Liczba terminów: ${w.length} z ${aktualne}</p><ul class="list" aria-label="Lista terminów">` + w.map(t => `<li><a class="item" href="${link('szczegoly', t.id)}">
    <strong class="ttl">${h(t.tytul)}</strong>${h(t.prowadzacy)}<br>${fmt(t.data)}, ${h(t.godzina)}<br>
    ${wolne(t) > 0 ? miejsca(wolne(t)) : 'Brak wolnych miejsc'}</a></li>`).join('') + '</ul>';
}

function renderTerminy(id, p) {
  const opcje = listaProwadzacych().map(x => `<option value="${h(x)}"${p.get('prow') === x ? ' selected' : ''}>${h(x)}</option>`).join('');
  return `${crumbs('Wolne terminy')}<h1>Wolne terminy</h1>
  <form id="filtry" class="panel filters" role="search" aria-label="Filtry terminów">
    <div><label for="q">Szukaj (temat lub prowadzący)</label><input id="q" name="q" type="text" value="${h(p.get('q') || '')}"></div>
    <div><label for="prow">Prowadzący</label><select id="prow" name="prow"><option value="">Wszyscy</option>${opcje}</select></div>
    <div><label for="od">Od daty</label><input id="od" name="od" type="date" value="${h(p.get('od') || '')}"></div>
    <div><label class="chk"><input type="checkbox" name="wolne" value="1"${p.get('wolne') ? ' checked' : ''}> Tylko z wolnymi miejscami</label>
    <a class="btn sec" href="#terminy">Wyczyść filtry</a></div>
  </form>
  <div id="wyniki" aria-live="polite">${listaHtml(p)}</div>`;
}

// ---------- Szczegóły i zapis ----------
function akcjaZapisu(t) {
  if (jestProwadzacy()) return '<p class="note">Zapisywać się mogą tylko studenci.</p>';
  if (mojeZapisy().some(z => z.terminId === t.id))
    return '<p class="ok" role="status">Jesteś już zapisany na ten termin.</p><a class="btn" href="#moje">Moje zapisy</a>';
  if (minal(t)) return '<p class="err">Ten termin już minął.</p>';
  if (wolne(t) <= 0) return '<p class="err">Brak wolnych miejsc.</p>';
  return `<a class="btn" href="${link('zapis', t.id)}">Zapisz się →</a>`;
}

function renderSzczegoly(id) {
  const t = znajdz(id);
  if (!t) return brakTerminu();
  return `${crumbs('<a href="#terminy">Wolne terminy</a>', 'Szczegóły')}<div class="panel">${detailHtml(t)}
  <div class="row">${akcjaZapisu(t)}<a class="btn sec" href="#terminy">← Wróć do listy</a></div></div>`;
}

function renderZapis(id) {
  const t = znajdz(id);
  if (!t) return brakTerminu();
  const u = user();
  return `${crumbs('<a href="#terminy">Wolne terminy</a>', `<a href="${link('szczegoly', t.id)}">Szczegóły</a>`, 'Zapis')}<h1>Zapis na konsultacje</h1>
  <form id="zapis" class="panel" novalidate><p class="note">Zalogowany: ${h(u.imie)} (nr albumu ${h(u.album)}). * pola obowiązkowe</p>
  <label for="termin">Termin *</label><input id="termin" type="text" readonly value="${h(fmt(t.data))}, ${h(t.godzina)}, ${h(t.prowadzacy)}">
  <label for="temat">Temat konsultacji *</label><input id="temat" name="temat" type="text" maxlength="200" aria-describedby="temat-err">
  <p class="err" id="temat-err" role="alert"></p>
  <fieldset><legend>Forma konsultacji *</legend>
  <label><input type="radio" name="forma" value="stacjonarnie" checked> Stacjonarnie (${h(t.sala)})</label>
  <label><input type="radio" name="forma" value="online"> Online (link)</label></fieldset>
  <p class="err" id="zapis-err" role="alert"></p>
  <div class="row"><button class="btn" type="submit">Potwierdź zapis</button><a class="btn sec" href="${link('szczegoly', t.id)}">Anuluj</a></div></form>`;
}

// ---------- Konto studenta ----------
function renderLogowanie(id, p) {
  const u = user();
  if (u && u.rola === 'prowadzacy') return `${crumbs('Konto')}<h1>Konto prowadzącego</h1><div class="panel"><p>Zalogowany prowadzący: <strong>${h(u.imie)}</strong>.</p>
  <div class="row"><a class="btn" href="#prowadzacy">Moje terminy</a><button class="btn sec" type="button" id="wyloguj">Wyloguj</button></div></div>`;
  if (u) return `${crumbs('Konto')}<h1>Konto studenta</h1><div class="panel"><p>Zalogowany student: <strong>${h(u.imie)}</strong> (nr albumu ${h(u.album)}).</p>
  <div class="row"><a class="btn" href="#terminy">Znajdź termin</a><button class="btn sec" type="button" id="wyloguj">Wyloguj</button></div></div>`;
  const opcje = prowadzacy.map(x => `<option value="${x.id}">${h(x.imie)}</option>`).join('');
  return `${crumbs('Logowanie')}<h1>Logowanie</h1>
  <div class="cols2">
  <form id="login" class="panel" novalidate><h2>Student</h2><p class="note">Zaloguj się, aby zapisać się na konsultacje. * pola obowiązkowe</p>
  <label for="imie">Imię i nazwisko *</label><input id="imie" name="imie" type="text" autocomplete="name" maxlength="80" aria-describedby="imie-err">
  <p class="err" id="imie-err" role="alert"></p>
  <label for="album">Numer albumu (6 cyfr) *</label><input id="album" name="album" type="text" inputmode="numeric" maxlength="6" aria-describedby="album-err">
  <p class="err" id="album-err" role="alert"></p>
  <div class="row"><button class="btn" type="submit">Zaloguj jako student</button><a class="btn sec" href="#start">Anuluj</a></div></form>
  <form id="loginp" class="panel" novalidate><h2>Prowadzący</h2><p class="note">Dodawanie terminów jest dostępne tylko dla prowadzących. * pola obowiązkowe</p>
  <label for="pid">Prowadzący *</label><select id="pid" name="pid" aria-describedby="pid-err"><option value="">— wybierz —</option>${opcje}</select>
  <p class="err" id="pid-err" role="alert"></p>
  <label for="kod">Kod dostępu *</label><input id="kod" name="kod" type="password" autocomplete="current-password" aria-describedby="kod-err">
  <p class="err" id="kod-err" role="alert"></p>
  <div class="row"><button class="btn" type="submit">Zaloguj jako prowadzący</button></div></form>
  </div>`;
}

function brakDostepu(tekst) {
  return `${crumbs('Brak dostępu')}<h1>Brak dostępu</h1><div class="panel"><p>${tekst}</p>
  <div class="row"><a class="btn" href="#start">Wróć na start</a><button class="btn sec" type="button" id="wyloguj">Wyloguj i zmień konto</button></div></div>`;
}

function renderMoje(id, p) {
  const lista = mojeZapisy().map(z => ({z, t: znajdz(z.terminId)})).filter(x => x.t).sort((a, b) => poDacie(a.t, b.t)).map(({z, t}) => {
    const przyciski = minal(t)
      ? '<p class="note">Konsultacja już się odbyła.</p>'
      : `<button class="btn sec" type="button" data-rezygnuj="${z.id}">Zrezygnuj</button>`;
    return `<li class="panel"><strong class="ttl">${h(t.tytul)}</strong>${h(t.prowadzacy)}<br>${fmt(t.data)}, ${h(t.godzina)}<br>
    ${h(FORMA[z.forma] || z.forma)}${z.forma === 'stacjonarnie' ? ', ' + h(t.sala) : ''}<br>Temat: ${h(z.temat)}
    <div class="row"><a class="btn sec" href="${link('szczegoly', t.id)}">Szczegóły</a>${przyciski}</div></li>`;
  }).join('');
  const ok = p.get('ok') ? '<p class="ok" role="status">Zapisano na konsultacje.</p>' : '';
  return `${crumbs('Moje zapisy')}<h1>Moje zapisy</h1>${ok}` + (lista
    ? `<ul class="list" aria-label="Moje zapisy">${lista}</ul>`
    : '<div class="panel"><p class="note">Nie masz jeszcze zapisów.</p><a class="btn" href="#terminy">Znajdź termin</a></div>');
}

// ---------- Widok prowadzącego ----------
// Ekran tylko dla zalogowanego prowadzącego: widzi wyłącznie swoje terminy (sprawdza to route()).
function renderProwadzacy(id, p) {
  const kto = user().imie;
  const moje = terminy.filter(t => t.prowadzacy === kto).sort(poDacie);
  const wpisy = moje.map(t => {
    const studenci = zapisaniNa(t);
    const lista = studenci.length
      ? '<ul class="studenci">' + studenci.map(z => `<li>${h(z.imie)} (${h(z.album)}): ${h(z.temat)}, ${h(FORMA[z.forma] || z.forma)}</li>`).join('') + '</ul>'
      : '<p class="note">Brak zapisów przez aplikację.</p>';
    const usun = `<button class="btn sec" type="button" data-usun="${t.id}">Usuń termin</button>`;
    return `<li class="panel"><strong class="ttl">${h(t.tytul)}</strong>${fmt(t.data)}, ${h(t.godzina)}, ${h(t.sala)}${minal(t) ? ' <span class="tag">minął</span>' : ''}<br>
    Zajęte miejsca: ${zajete(t)} z ${t.limit}${t.zapisani ? ` (w tym ${t.zapisani} zapisanych wcześniej)` : ''}
    <h3>Zapisani przez aplikację (${studenci.length})</h3>${lista}
    <div class="row"><a class="btn sec" href="${link('szczegoly', t.id)}">Szczegóły</a>${usun}</div></li>`;
  }).join('');
  const ok = p.get('ok') ? '<p class="ok" role="status">Dodano termin.</p>' : '';
  return `${crumbs('Terminy prowadzącego')}<h1>Moje terminy</h1><p class="note">Zalogowany prowadzący: ${h(kto)}</p>${ok}
  <div class="row"><a class="btn" href="#dodaj">+ Dodaj termin</a></div>
  <h2>Terminy (${moje.length})</h2>
  ${moje.length ? `<ul class="list" aria-label="Terminy prowadzącego">${wpisy}</ul>` : '<p class="note">Brak terminów.</p>'}`;
}

function renderDodaj(id, p) {
  const kto = user().imie;
  const wstecz = '#prowadzacy';
  const pole = (idp, etykieta, typ, extra = '') => `<label for="${idp}">${etykieta}</label>
  <input id="${idp}" name="${idp}" type="${typ}" aria-describedby="${idp}-err" ${extra}><p class="err" id="${idp}-err" role="alert"></p>`;
  return `${crumbs(`<a href="${wstecz}">Terminy prowadzącego</a>`, 'Dodaj termin')}<h1>Dodaj termin konsultacji</h1>
  <form id="dodaj" class="panel" novalidate><p class="note">* pola obowiązkowe</p>
  <label for="prowadzacy">Prowadzący</label><input id="prowadzacy" type="text" readonly value="${h(kto)}">
  <p class="note">Termin zostanie dodany na Twoje konto.</p>
  ${pole('tytul', 'Temat terminu *', 'text', 'maxlength="200"')}
  <div class="cols">
    <div>${pole('data', 'Data *', 'date', `min="${dzis()}"`)}</div>
    <div>${pole('od', 'Godzina od *', 'time')}</div>
    <div>${pole('do', 'Godzina do *', 'time')}</div>
  </div>
  <div class="cols">
    <div>${pole('sala', 'Sala lub „online” *', 'text', 'maxlength="40" placeholder="np. sala 214" list="sale"')}
    <datalist id="sale">${[...new Set(baza.map(t => t.sala))].sort().map(x => `<option value="${h(x)}">`).join('')}</datalist></div>
    <div>${pole('limit', 'Limit miejsc (1–30) *', 'number', 'min="1" max="30" value="5"')}</div>
  </div>
  <label for="opis">Opis (opcjonalnie)</label><textarea id="opis" name="opis" rows="3" maxlength="500"></textarea>
  <div class="row"><button class="btn" type="submit">Zapisz termin</button><a class="btn sec" href="${wstecz}">Anuluj</a></div></form>`;
}

// ---------- Obsługa formularzy ----------
const blad = (idp, txt) => { document.getElementById(idp + '-err').textContent = txt; return txt; };

const FORMS = {
  filtry() {},
  login(f, p) {
    const imie = f.imie.value.trim(), album = f.album.value.trim();
    const e1 = blad('imie', imie.length < 3 ? 'Wpisz imię i nazwisko (co najmniej 3 znaki).' : '');
    const e2 = blad('album', /^\d{6}$/.test(album) ? '' : 'Numer albumu to dokładnie 6 cyfr.');
    if (e1 || e2) return fokusNaBlad(f);
    if (!save('konsultacje_user', {rola: 'student', imie, album})) {
      blad('album', 'Przeglądarka blokuje zapis danych (localStorage). Wyłącz tryb prywatny lub zezwól na dane witryny.');
      return;
    }
    przekieruj(p, '#terminy', ['zapis', 'moje']);
  },
  loginp(f, p) {
    const konto = prowadzacy.find(x => String(x.id) === f.pid.value);
    const e1 = blad('pid', konto ? '' : 'Wybierz prowadzącego z listy.');
    const e2 = blad('kod', !f.kod.value ? 'Wpisz kod dostępu.' : konto && f.kod.value !== konto.kod ? 'Nieprawidłowy kod dostępu.' : '');
    if (e1 || e2) return fokusNaBlad(f);
    if (!save('konsultacje_user', {rola: 'prowadzacy', imie: konto.imie})) {
      blad('kod', 'Przeglądarka blokuje zapis danych (localStorage). Wyłącz tryb prywatny lub zezwól na dane witryny.');
      return;
    }
    przekieruj(p, '#prowadzacy', ['prowadzacy', 'dodaj']);
  },
  zapis(f, p) {
    if (!jestStudent()) return;                          // zapisać się może tylko zalogowany student
    const t = znajdz(p.get('id')), u = user();
    const temat = f.temat.value.trim();
    const err = document.getElementById('zapis-err');
    err.textContent = '';
    if (blad('temat', temat.length < 5 ? 'Wpisz temat konsultacji (co najmniej 5 znaków).' : '')) return fokusNaBlad(f);
    if (minal(t)) { err.textContent = 'Ten termin już minął.'; return; }
    if (wolne(t) <= 0) { err.textContent = 'Brak wolnych miejsc w tym terminie.'; return; }
    if (mojeZapisy().some(z => z.terminId === t.id)) { err.textContent = 'Jesteś już zapisany na ten termin.'; return; }
    const lista = zapisy();
    lista.push({id: Date.now(), terminId: t.id, album: u.album, imie: u.imie, temat, forma: f.forma.value, czas: new Date().toISOString()});
    if (!save('konsultacje_zapisy', lista)) { err.textContent = 'Nie udało się zapisać (przeglądarka blokuje pamięć).'; return; }
    location.hash = '#moje?ok=1';
  },
  dodaj(f, p) {
    if (!jestProwadzacy()) return;                       // termin może dodać tylko zalogowany prowadzący
    const kto = user().imie;
    const v = n => f[n].value.trim();
    const limit = Number(v('limit'));
    const bledy = [
      blad('tytul', v('tytul').length < 5 ? 'Wpisz temat terminu (co najmniej 5 znaków).' : ''),
      blad('data', !v('data') ? 'Wybierz datę.' : v('data') < dzis() ? 'Data nie może być w przeszłości.' : ''),
      blad('od', !v('od') ? 'Wpisz godzinę rozpoczęcia.' : ''),
      blad('do', !v('do') ? 'Wpisz godzinę zakończenia.' : v('od') && v('do') <= v('od') ? 'Koniec musi być później niż początek.' : ''),
      blad('sala', !v('sala') ? 'Wpisz salę albo „online”.' : ''),
      blad('limit', !Number.isInteger(limit) || limit < 1 || limit > 30 ? 'Limit to liczba całkowita od 1 do 30.' : '')
    ];
    if (bledy.some(Boolean)) return fokusNaBlad(f);
    const lista = dodane();
    const id = Math.max(0, ...baza.map(t => t.id), ...lista.map(t => t.id)) + 1;   // także odwołane id nie wracają
    const sala = /^\d+$/.test(v('sala')) ? 'sala ' + v('sala') : v('sala');       // „214” zapisujemy jako „sala 214”
    lista.push({id, tytul: v('tytul'), prowadzacy: kto, data: v('data'), godzina: v('od') + '–' + v('do'),
      sala, limit, zapisani: 0, zdjecie: zdjecieSali(sala), opis: v('opis'), dodany: true});
    if (!save('konsultacje_terminy', lista)) { blad('limit', 'Nie udało się zapisać (przeglądarka blokuje pamięć).'); return; }
    location.hash = '#prowadzacy?ok=1';
  }
};

// Po zalogowaniu wracamy na ekran, z którego przyszliśmy, ale tylko jeśli pasuje do roli.
function przekieruj(p, domyslny, dozwolone) {
  const next = p.get('next') || '';
  const ekran = next.slice(1).split('?')[0];
  location.hash = next.startsWith('#') && (dozwolone.includes(ekran) || !CHRONIONE[ekran]) ? next : domyslny;
}

// Po błędzie walidacji przenosimy fokus na pierwsze błędne pole (ważne przy pracy z klawiaturą i czytnikiem ekranu).
function fokusNaBlad(f) {
  const pierwszy = [...f.querySelectorAll('.err')].find(e => e.textContent);
  const pole = pierwszy && f.querySelector(`[aria-describedby="${pierwszy.id}"]`);
  if (pole) pole.focus();
}

// ---------- Router ----------
// Ekrany wymagające zalogowania i rola, która ma do nich dostęp.
const CHRONIONE = {zapis: 'student', moje: 'student', prowadzacy: 'prowadzacy', dodaj: 'prowadzacy'};
const BRAK_DOSTEPU = {
  student: 'Ten ekran jest dostępny tylko dla studentów. Jesteś zalogowany jako prowadzący.',
  prowadzacy: 'Ten ekran jest dostępny tylko dla prowadzących. Jesteś zalogowany jako student, więc nie możesz dodawać terminów.'
};

function route(e) {
  terminy = baza.filter(t => !odwolane().includes(t.id)).concat(dodane());
  const [key, query] = (location.hash || '#start').slice(1).split('?');
  const p = new URLSearchParams(query || '');
  const s = SCREENS[key] || SCREENS.start;
  const rola = CHRONIONE[key], u0 = user();
  if (rola && !u0) {                                           // nikt nie jest zalogowany: najpierw logowanie
    location.replace('#logowanie?next=' + encodeURIComponent(location.hash));
    return;
  }
  main.innerHTML = rola && u0.rola !== rola ? brakDostepu(BRAK_DOSTEPU[rola]) : s.render(p.get('id'), p);
  document.title = s.title + ' – Zapisy na konsultacje';
  const u = user();
  const auth = document.getElementById('auth');
  if (auth) auth.textContent = u ? 'Konto: ' + u.imie : 'Zaloguj';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.dataset.nav === s.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  if (e) main.focus({preventScroll: true});      // po przejściu na inny ekran czytnik ekranu zaczyna od nowej treści

  main.querySelectorAll('form').forEach(fm => fm.onsubmit = ev => { ev.preventDefault(); FORMS[fm.id](fm, p); });
  const f = main.querySelector('form');
  if (f && f.id === 'filtry') f.oninput = f.onchange = () => {      // filtrowanie na żywo, adres z filtrami zostaje w historii
    const np = new URLSearchParams();
    for (const [k, v] of new FormData(f)) if (v) np.set(k, v);
    const qs = np.toString();
    history.replaceState(null, '', '#terminy' + (qs ? '?' + qs : ''));
    document.getElementById('wyniki').innerHTML = listaHtml(np);
  };
  main.querySelectorAll('[data-rezygnuj]').forEach(b => b.onclick = () => {
    if (!confirm('Na pewno zrezygnować z tej konsultacji?')) return;
    save('konsultacje_zapisy', zapisy().filter(z => String(z.id) !== b.dataset.rezygnuj));
    route();
  });
  main.querySelectorAll('[data-usun]').forEach(b => b.onclick = () => {
    if (!confirm('Usunąć ten termin? Zapisy studentów na ten termin też zostaną usunięte.')) return;
    const id = Number(b.dataset.usun), t = znajdz(id);
    if (!t || !jestProwadzacy() || t.prowadzacy !== user().imie) return;   // usunąć można tylko własny termin
    // Termin dodany w aplikacji usuwamy z listy dodanych; terminu z pliku JSON nie da się zmienić z przeglądarki,
    // więc zapamiętujemy jego id jako odwołany i przestajemy go pokazywać.
    if (t.dodany) save('konsultacje_terminy', dodane().filter(x => x.id !== id));
    else save('konsultacje_odwolane', [...odwolane(), id]);
    save('konsultacje_zapisy', zapisy().filter(z => z.terminId !== id));
    route();
  });
  const w = document.getElementById('wyloguj');
  if (w) w.onclick = () => { try { localStorage.removeItem('konsultacje_user'); } catch (err) {} location.hash = '#start'; };
}

// Link „Przejdź do treści” nie może zmieniać adresu (#main to nie ekran), tylko przenosi fokus.
document.querySelector('.skip').onclick = e => { e.preventDefault(); main.focus(); };

Promise.all(['dane/terminy.json', 'dane/prowadzacy.json'].map(u => fetch(u).then(r => r.json())))
  .then(([t, pr]) => { baza = t; prowadzacy = pr; route(); })
  .catch(() => { main.innerHTML = '<p class="err">Nie udało się wczytać danych. Uruchom aplikację przez serwer (zob. README).</p>'; });
addEventListener('hashchange', route);
