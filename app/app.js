// Ekrany E1-E6, własne adresy po hash: #start, #terminy, #szczegoly?id=3, #zapis?id=3 itd.
const SCREENS = {
  start: {title: 'Start', nav: 'start', render: renderStart},
  terminy: {title: 'Wolne terminy', nav: 'terminy', render: renderTerminy},
  szczegoly: {title: 'Szczegóły terminu', nav: 'terminy', render: renderSzczegoly},
  zapis: {title: 'Zapis na konsultacje', nav: 'terminy', render: renderZapis},
  moje: {title: 'Moje zapisy', nav: 'moje', render: renderMoje},
  prowadzacy: {title: 'Terminy prowadzącego', nav: 'prowadzacy', render: renderProwadzacy}
};
const main = document.getElementById('main');
let terminy = [];

const wolne = t => t.limit - t.zapisani;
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
  <dt>Zapisani</dt><dd>${t.zapisani}</dd></dl><p>${h(t.opis)}</p>`;
}

function renderTerminy() {
  const items = terminy.map(t => `<li><a class="item" href="${link('szczegoly', t.id)}">
    <strong class="ttl">${h(t.tytul)}</strong>${h(t.prowadzacy)}<br>${fmt(t.data)}, ${h(t.godzina)}<br>
    ${wolne(t) > 0 ? wolne(t) + ' wolne miejsca' : 'Brak wolnych miejsc'}</a></li>`).join('');
  return `${crumbs('Wolne terminy')}<h1>Wolne terminy</h1>
  <p class="note">Liczba terminów: ${terminy.length}</p><ul class="list" aria-label="Lista terminów">${items}</ul>`;
}

function renderSzczegoly(id) {
  const t = znajdz(id);
  if (!t) return brakTerminu();
  return `${crumbs('<a href="#terminy">Wolne terminy</a>', 'Szczegóły')}<div class="panel">${detailHtml(t)}
  <div class="row"><a class="btn" href="${link('zapis', t.id)}">Zapisz się →</a><a class="btn sec" href="#terminy">← Wróć do listy</a></div></div>`;
}

function renderZapis(id) {
  const t = znajdz(id);
  if (!t) return brakTerminu();
  return `${crumbs('<a href="#terminy">Wolne terminy</a>', `<a href="${link('szczegoly', t.id)}">Szczegóły</a>`, 'Zapis')}<h1>Zapis na konsultacje</h1>
  <form class="panel" novalidate><p class="note">* pola obowiązkowe</p>
  <label for="termin">Termin *</label><input id="termin" type="text" readonly value="${h(fmt(t.data))}, ${h(t.godzina)}, ${h(t.prowadzacy)}">
  <label for="temat">Temat konsultacji *</label><input id="temat" name="temat" type="text" aria-describedby="temat-err">
  <p class="err" id="temat-err" role="alert"></p>
  <fieldset><legend>Forma konsultacji *</legend>
  <label><input type="radio" name="forma" checked> Stacjonarnie (${h(t.sala)})</label>
  <label><input type="radio" name="forma"> Online (link)</label></fieldset>
  <div class="row"><button class="btn" type="submit">Potwierdź zapis</button><a class="btn sec" href="${link('szczegoly', t.id)}">Anuluj</a></div></form>`;
}

function renderMoje() {
  return `${crumbs('Moje zapisy')}<h1>Moje zapisy</h1><div class="panel"><p class="note">Brak zapisów. Lista własnych wizyt pojawi się w kolejnym etapie.</p><a class="btn" href="#terminy">Znajdź termin</a></div>`;
}

function renderProwadzacy() {
  return `${crumbs('Terminy prowadzącego')}<h1>Terminy prowadzącego</h1><div class="panel"><p class="note">Dodawanie i edycja terminów oraz lista zapisanych – do zrobienia.</p></div>`;
}

function route() {
  const [key, query] = (location.hash || '#start').slice(1).split('?');
  const id = new URLSearchParams(query || '').get('id');
  const s = SCREENS[key] || SCREENS.start;
  main.innerHTML = s.render(id);
  document.title = s.title + ' – Zapisy na konsultacje';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.dataset.nav === s.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  const f = main.querySelector('form');
  if (f) f.onsubmit = e => {
    e.preventDefault();
    const v = f.temat.value.trim();
    document.getElementById('temat-err').textContent = v.length < 5 ? 'Wpisz temat konsultacji (co najmniej 5 znaków).' : '';
  };
}

fetch('dane/terminy.json').then(r => r.json()).then(d => { terminy = d; route(); })
  .catch(() => { main.innerHTML = '<p class="err">Nie udało się wczytać danych. Uruchom aplikację przez serwer (zob. README).</p>'; });
addEventListener('hashchange', route);
