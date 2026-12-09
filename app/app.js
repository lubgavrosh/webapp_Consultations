// Ekrany E1-E6, własne adresy po hash: #start, #terminy, #szczegoly?id=3, #zapis?id=3 itd.
const SCREENS = {
  start: {title: 'Start', nav: 'start', render: renderStart},
  terminy: {title: 'Wolne terminy', nav: 'terminy', render: renderTerminy},
  szczegoly: {title: 'Szczegóły terminu', nav: 'terminy', render: renderSzczegoly},
  zapis: {title: 'Zapis na konsultacje', nav: 'terminy', render: renderZapis},
  moje: {title: 'Moje zapisy', nav: 'moje', render: renderMoje},
  prowadzacy: {title: 'Terminy prowadzącego', nav: 'prowadzacy', render: renderProwadzacy},
  logowanie: {title: 'Logowanie', nav: 'logowanie', render: renderLogowanie}
};
const main = document.getElementById('main');
let terminy = [];

// Dane użytkownika i zapisy trzymamy w localStorage (brak serwera): klucze konsultacje_user i konsultacje_zapisy.
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const user = () => load('konsultacje_user', null);
const zapisy = () => load('konsultacje_zapisy', []);
const mojeZapisy = () => { const u = user(); return u ? zapisy().filter(z => z.album === u.album) : []; };
const zajete = t => t.zapisani + zapisy().filter(z => z.terminId === t.id).length;
const wolne = t => t.limit - zajete(t);
const FORMA = {stacjonarnie: 'Stacjonarnie', online: 'Online (link)'};
const fmt = d => new Date(d).toLocaleDateString('pl-PL', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'};
const h = s => String(s).replace(/[&<>"]/g, c => ESC[c]);
const crumbs = (...p) => '<p class="crumbs"><a href="#start">Start</a>' + p.map(x => ' / ' + x).join('') + '</p>';

function renderStart() {
  return `<h1>Czego potrzebujesz?</h1>
  <div class="tiles">
    <a class="tile primary" href="#terminy"><strong>Znajdź termin</strong>Przeglądaj wolne konsultacje i zapisz się.</a>
    <a class="tile" href="#moje"><strong>Moje zapisy</strong>Sprawdź swoje wizyty lub zrezygnuj.</a>
    <a class="tile" href="#prowadzacy"><strong>Terminy prowadzącego</strong>Dodaj termin i zobacz zapisanych.</a>
  </div>`;
}

const link = (key, id) => '#' + key + (id ? '?id=' + id : '');
const znajdz = id => terminy.find(t => String(t.id) === String(id));
const zdjecie = t => t.zdjecie
  ? `<img class="photo" src="${h(t.zdjecie)}" alt="Zdjęcie: ${h(t.sala)}">`
  : '<div class="photo none" role="img" aria-label="Brak zdjęcia">Brak zdjęcia</div>';

function brakTerminu() {
  return `${crumbs('Wolne terminy')}<h1>Nie znaleziono terminu</h1><div class="panel"><p class="note">Termin o takim numerze nie istnieje.</p><a class="btn" href="#terminy">Wróć do listy</a></div>`;
}

function detailHtml(t) {
  return `${zdjecie(t)}<h2>${h(t.tytul)}</h2><dl><dt>Prowadzący</dt><dd>${h(t.prowadzacy)}</dd>
  <dt>Data</dt><dd>${fmt(t.data)}</dd><dt>Godzina</dt><dd>${h(t.godzina)}</dd>
  <dt>Miejsce</dt><dd>${h(t.sala)}</dd>
  <dt>Wolne miejsca</dt><dd>${wolne(t)} z ${t.limit}</dd>
  <dt>Zapisani</dt><dd>${zajete(t)}</dd></dl><p>${h(t.opis)}</p>`;
}

function filtrowane(p) {
  const q = (p.get('q') || '').trim().toLowerCase(), prow = p.get('prow') || '', od = p.get('od') || '';
  return terminy.filter(t => (!q || (t.tytul + ' ' + t.prowadzacy).toLowerCase().includes(q))
    && (!prow || t.prowadzacy === prow) && (!od || t.data >= od) && (!p.get('wolne') || wolne(t) > 0));
}

function listaHtml(p) {
  const w = filtrowane(p);
  if (!w.length) return '<p class="note">Brak terminów spełniających wybrane filtry.</p>';
  return `<p class="note">Liczba terminów: ${w.length} z ${terminy.length}</p><ul class="list" aria-label="Lista terminów">` + w.map(t => `<li><a class="item" href="${link('szczegoly', t.id)}">
    <strong class="ttl">${h(t.tytul)}</strong>${h(t.prowadzacy)}<br>${fmt(t.data)}, ${h(t.godzina)}<br>
    ${wolne(t) > 0 ? wolne(t) + ' wolne miejsca' : 'Brak wolnych miejsc'}</a></li>`).join('') + '</ul>';
}

function renderTerminy(id, p) {
  const prowadzacy = [...new Set(terminy.map(t => t.prowadzacy))].sort();
  const opcje = prowadzacy.map(x => `<option value="${h(x)}"${p.get('prow') === x ? ' selected' : ''}>${h(x)}</option>`).join('');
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

function akcjaZapisu(t) {
  if (mojeZapisy().some(z => z.terminId === t.id))
    return '<p class="ok" role="status">Jesteś już zapisany na ten termin.</p><a class="btn" href="#moje">Moje zapisy</a>';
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
  return `${crumbs('<a href="#terminy">Wolne terminy</a>', `<a href="${link('szczegoly', t.id)}">Szczegóły</a>`, 'Zapis')}<h1>Zapis na konsultacje</h1>
  <form id="zapis" class="panel" novalidate><p class="note">Zalogowany: ${h(user().imie)} (nr albumu ${h(user().album)}). * pola obowiązkowe</p>
  <label for="termin">Termin *</label><input id="termin" type="text" readonly value="${h(fmt(t.data))}, ${h(t.godzina)}, ${h(t.prowadzacy)}">
  <label for="temat">Temat konsultacji *</label><input id="temat" name="temat" type="text" aria-describedby="temat-err">
  <p class="err" id="temat-err" role="alert"></p>
  <fieldset><legend>Forma konsultacji *</legend>
  <label><input type="radio" name="forma" value="stacjonarnie" checked> Stacjonarnie (${h(t.sala)})</label>
  <label><input type="radio" name="forma" value="online"> Online (link)</label></fieldset>
  <p class="err" id="zapis-err" role="alert"></p>
  <div class="row"><button class="btn" type="submit">Potwierdź zapis</button><a class="btn sec" href="${link('szczegoly', t.id)}">Anuluj</a></div></form>`;
}

function renderLogowanie(id, p) {
  const u = user();
  if (u) return `${crumbs('Konto')}<h1>Konto studenta</h1><div class="panel"><p>Zalogowany: <strong>${h(u.imie)}</strong> (nr albumu ${h(u.album)}).</p>
  <div class="row"><a class="btn" href="#terminy">Znajdź termin</a><button class="btn sec" type="button" id="wyloguj">Wyloguj</button></div></div>`;
  return `${crumbs('Logowanie')}<h1>Logowanie studenta</h1>
  <form id="login" class="panel" novalidate><p class="note">Zaloguj się, aby zapisać się na konsultacje. * pola obowiązkowe</p>
  <label for="imie">Imię i nazwisko *</label><input id="imie" name="imie" type="text" autocomplete="name" aria-describedby="imie-err">
  <p class="err" id="imie-err" role="alert"></p>
  <label for="album">Numer albumu (6 cyfr) *</label><input id="album" name="album" type="text" inputmode="numeric" aria-describedby="album-err">
  <p class="err" id="album-err" role="alert"></p>
  <div class="row"><button class="btn" type="submit">Zaloguj</button><a class="btn sec" href="#start">Anuluj</a></div></form>`;
}

function renderMoje(id, p) {
  const lista = mojeZapisy().map(z => {
    const t = znajdz(z.terminId);
    if (!t) return '';
    return `<li class="panel"><strong class="ttl">${h(t.tytul)}</strong>${h(t.prowadzacy)}<br>${fmt(t.data)}, ${h(t.godzina)}<br>
    ${h(FORMA[z.forma] || z.forma)}${z.forma === 'stacjonarnie' ? ', ' + h(t.sala) : ''}<br>Temat: ${h(z.temat)}
    <div class="row"><a class="btn sec" href="${link('szczegoly', t.id)}">Szczegóły</a><button class="btn sec" type="button" data-rezygnuj="${z.id}">Zrezygnuj</button></div></li>`;
  }).join('');
  const ok = p.get('ok') ? '<p class="ok" role="status">Zapisano na konsultacje.</p>' : '';
  return `${crumbs('Moje zapisy')}<h1>Moje zapisy</h1>${ok}` + (lista
    ? `<ul class="list" aria-label="Moje zapisy">${lista}</ul>`
    : '<div class="panel"><p class="note">Nie masz jeszcze zapisów.</p><a class="btn" href="#terminy">Znajdź termin</a></div>');
}

function renderProwadzacy() {
  return `${crumbs('Terminy prowadzącego')}<h1>Terminy prowadzącego</h1><div class="panel"><p class="note">Dodawanie i edycja terminów oraz lista zapisanych – do zrobienia.</p></div>`;
}

const FORMS = {
  filtry() {},
  login(f, p) {
    const imie = f.imie.value.trim(), album = f.album.value.trim();
    const e1 = imie.length < 3 ? 'Wpisz imię i nazwisko (co najmniej 3 znaki).' : '';
    const e2 = /^\d{6}$/.test(album) ? '' : 'Numer albumu to dokładnie 6 cyfr.';
    document.getElementById('imie-err').textContent = e1;
    document.getElementById('album-err').textContent = e2;
    if (e1 || e2) return;
    save('konsultacje_user', {imie, album});
    const next = p.get('next');
    location.hash = next && next.startsWith('#') ? next : '#terminy';
  },
  zapis(f, p) {
    const t = znajdz(p.get('id')), u = user();
    const temat = f.temat.value.trim();
    const err = document.getElementById('zapis-err');
    document.getElementById('temat-err').textContent = temat.length < 5 ? 'Wpisz temat konsultacji (co najmniej 5 znaków).' : '';
    err.textContent = '';
    if (temat.length < 5) return;
    if (wolne(t) <= 0) { err.textContent = 'Brak wolnych miejsc w tym terminie.'; return; }
    if (mojeZapisy().some(z => z.terminId === t.id)) { err.textContent = 'Jesteś już zapisany na ten termin.'; return; }
    const lista = zapisy();
    lista.push({id: Date.now(), terminId: t.id, album: u.album, imie: u.imie, temat, forma: f.forma.value, czas: new Date().toISOString()});
    if (!save('konsultacje_zapisy', lista)) { err.textContent = 'Nie udało się zapisać (przeglądarka blokuje pamięć).'; return; }
    location.hash = '#moje?ok=1';
  }
};

function route() {
  const [key, query] = (location.hash || '#start').slice(1).split('?');
  const p = new URLSearchParams(query || '');
  const s = SCREENS[key] || SCREENS.start;
  if ((key === 'zapis' || key === 'moje') && !user()) {      // te ekrany wymagają zalogowania
    location.replace('#logowanie?next=' + encodeURIComponent(location.hash || '#moje'));
    return;
  }
  main.innerHTML = s.render(p.get('id'), p);
  document.title = s.title + ' – Zapisy na konsultacje';
  const u = user();
  document.getElementById('auth').textContent = u ? 'Konto: ' + u.imie : 'Zaloguj';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.dataset.nav === s.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  const f = main.querySelector('form');
  if (f) f.onsubmit = e => { e.preventDefault(); FORMS[f.id](f, p); };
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
  const w = document.getElementById('wyloguj');
  if (w) w.onclick = () => { try { localStorage.removeItem('konsultacje_user'); } catch (e) {} location.hash = '#start'; route(); };
}

fetch('dane/terminy.json').then(r => r.json()).then(d => { terminy = d; route(); })
  .catch(() => { main.innerHTML = '<p class="err">Nie udało się wczytać danych. Uruchom aplikację przez serwer (zob. README).</p>'; });
addEventListener('hashchange', route);
