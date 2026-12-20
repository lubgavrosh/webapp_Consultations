# Zapisy na konsultacje

Projekt grupowy z przedmiotu *Metody opracowywania interfejsów użytkownika* (UKEN, 2026/27, prowadząca: mgr inż. Aleksandra Olszyńska).

Temat 5 · Zespół 5 · grupa LB1

## Skład zespołu

- Daniel Klymenko (177954)
- Liubomyr Havrosh (177907)

## Opis

Aplikacja webowa, w której student wyszukuje wolny termin konsultacji, zapisuje się na niego i może zrezygnować z wizyty, a prowadzący udostępnia terminy (data, godzina, sala lub link, limit miejsc).

Funkcje:

- **Student:** lista terminów z filtrami (szukaj, prowadzący, data, tylko wolne), szczegóły terminu, logowanie (imię i numer albumu), zapis z walidacją, „Moje zapisy” z rezygnacją.
- **Prowadzący:** logowanie kodem dostępu, lista własnych terminów z zapisanymi studentami, dodawanie terminu (data, godziny, sala lub online, limit miejsc) z walidacją, usuwanie własnych dodanych terminów.
- **Role:** ekrany prowadzącego są dostępne tylko po zalogowaniu jako prowadzący, a zapis na termin i „Moje zapisy” tylko dla studenta. Prowadzący dodaje terminy wyłącznie na swoje nazwisko.
- Każdy ekran ma własny adres (`#terminy`, `#szczegoly?id=6`, `#zapis?id=6`, `#moje`, `#prowadzacy`, `#dodaj`), działa odświeżanie i przycisk Wstecz.
- Terminy, które już minęły, nie są pokazywane na liście i nie można się na nie zapisać.

Zapisy, zalogowane konto, dodane terminy i usunięte terminy z pliku są przechowywane w `localStorage` przeglądarki (klucze `konsultacje_user`, `konsultacje_zapisy`, `konsultacje_terminy`, `konsultacje_odwolane`). Nie ma serwera ani bazy danych, więc dane są widoczne tylko w tej jednej przeglądarce, a plik `terminy.json` nie jest zmieniany. Logowanie jest uproszczone: student podaje imię i numer albumu, prowadzący wybiera siebie z listy i wpisuje kod dostępu z pliku `app/dane/prowadzacy.json`. To symulacja na potrzeby projektu, a nie prawdziwe zabezpieczenie (kody są w pliku dostępnym dla przeglądarki).

Konta demonstracyjne prowadzących:

| Prowadzący | Kod dostępu |
|---|---|
| dr Anna Nowak | `nowak2027` |
| mgr Piotr Lis | `lis2027` |
| mgr inż. Aleksandra Olszyńska | `olszynska2027` |
| prof. Marek Zieliński | `zielinski2027` |
| dr inż. Ewa Kaczmarek | `kaczmarek2027` |

## Technologia

HTML, CSS i JavaScript (bez frameworka). Dane w pliku `app/dane/terminy.json`, serwer nie jest potrzebny.

## Jak uruchomić

Wymagania: przeglądarka (Chrome, Firefox lub Edge) oraz Python 3 do lokalnego serwera plików.

```text
git clone <adres repozytorium>
cd <folder repozytorium>/app
python -m http.server 8000

2 opcja
cd D:\webapp_Consultations\app
py -3.13 -m http.server 8000
```

Następnie otwórz http://localhost:8000 (nie `[::]`). (Aplikacja wczytuje plik JSON, więc nie działa po otwarciu `index.html` bezpośrednio z dysku.)

## Struktura

```text
app/      kod aplikacji (index.html, style.css, app.js, dane/terminy.json, img/)
docs/     dokumentacja w PDF
```

## Dokumentacja

[docs/dokumentacja.pdf](docs/dokumentacja.pdf)
