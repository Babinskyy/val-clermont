# Val Clermont

Kooperacyjna gra RPG w przeglądarce z polskim interfejsem. Jedna instancja Node.js obsługuje wspólny świat, pliki gry i połączenia WebSocket pod ścieżką `/play`. Grafika pikselowa i dźwięki są generowane lokalnie.

## Start

Wymagany jest Node.js 22.18+ lub 24.2+ i pnpm.

```sh
pnpm install --frozen-lockfile
pnpm start
```

Otwórz [grę na tym komputerze](http://localhost:3000). Każda nowa osoba od razu trafia do Dębowej Przystani. Na tym samym komputerze można sprawdzić współpracę w dwóch kartach.

W tej samej sieci wybierz **P** i skopiuj link LAN. Serwer wypisuje dostępne adresy także w terminalu. Gdy ma kilka interfejsów, wybierz adres w sieci drugiego gracza. Komputery muszą mieć możliwość bezpośredniego połączenia na porcie gry. Domyślne ustawienia to `HOST=0.0.0.0` i `PORT=3000`. Do gry tylko na tym komputerze ustaw `HOST=127.0.0.1`.

## Pierwsza wyprawa

- Zmień imię, włosy, karnację i strój klawiszem **C**. Strzałki góra i dół wybierają opcję, lewo i prawo zmieniają wygląd. Enter zapisuje.
- Porozmawiaj z Mirą w Dębowej Przystani (**E**), żeby rozpocząć „Pierwsze łowy”. Następnie porozmawiaj z Olkiem za wschodnim mostem i pokonaj 20 potworów, w tym przynajmniej 6 na powierzchni i 6 w kanałach. Właz znajdziesz na południe od placu (−2, 7).
- W dzienniku **J** znajdziesz osobny licznik każdego celu. Po odbiorze nagrody u Miry zaczyna się kolejne polowanie. Odkryte lokacje, pokonani strażnicy i otwarte skrzynie liczą się przez całą grę. Ostatnie zadanie wymaga dodatkowo zwycięstwa w Otchłani w trakcie tej misji.
- Przytrzymaj spację w sąsiedztwie wroga. Miecz uderza co 1,4 sekundy. Kula ognia razi grupę wrogów do sześciu pól od bohatera i odnawia się co 5 sekund. Leczenie drużyny odnawia się co 8 sekund, a każda z mikstur co 6 sekund. Zejdź z czerwonego pola przed uderzeniem strażnika.
- Gracze w odległości do ośmiu pól otrzymują pełną nagrodę za pokonanie wroga. Leczenie obejmuje sojuszników do pięciu pól. Każdy gracz może otworzyć każdą skrzynię raz.
- Pierwszy awans wymaga 360 PD. Za szlama w pobliżu osady dostajesz 15 PD. Za awans dostajesz jeden punkt talentu. Trudniejsze regiony dają więcej PD. Na początku walki zdrowie przeciwnika zależy od jego gatunku, zagrożenia w regionie, liczby pobliskich bohaterów poza osadą i poziomu najsilniejszego z nich. Po śmierci wracasz do osady z całym ekwipunkiem.

| Klawisze | Działanie |
| --- | --- |
| WASD lub strzałki, Shift | Ruch i bieg |
| Spacja, 1, 2 | Miecz, kula ognia, leczenie drużyny |
| 3, 4 | Mikstura zdrowia, mikstura many |
| E | Rozmowa, wejście, wyjście, fontanna lub skrzynia |
| C, I, T | Postać, ekwipunek, talenty |
| J, M | Dziennik, mapa |
| P, Enter | Gracze i teleport do towarzysza, czat |
| R | Powrót do osady po pięciu sekundach bez obrażeń |
| H | Pomoc i włączanie dźwięku |
| Strzałki, Enter, Esc | Nawigacja, potwierdzenie, zamknięcie |

## Zapis i udostępnienie przez internet

Przeglądarka przechowuje losowy identyfikator gościa i odkrytą mapę. Serwer zapisuje pozycję i rozwój postaci w `.data/players/` co 15 sekund i po rozłączeniu. Użyj tego samego adresu i profilu przeglądarki, aby kontynuować. Usunięcie danych witryny odbiera dostęp do poprzedniej postaci. Dodatkowa karta otwarta w trakcie gry używa odrębnego gościa na czas sesji tej karty. Nie publikuj plików zapisów. Stan potworów odtwarza się po starcie procesu.

Do gry spoza sieci lokalnej właściciel projektu musi uruchomić jedną stale działającą instancję Node.js na hostingu z trwałym zapisem w `.data/players/`. Polecenia instalacji i startu są takie same jak lokalnie. Pod wspólną domeną z HTTPS należy przekazać ruch HTTP i aktualizację protokołu WebSocket dla `/play` do tego procesu z zachowaniem nagłówka `Host`. Klient sam użyje WSS. Adres strony jest jednocześnie zaproszeniem. Każdy mający dostęp do adresu może dołączyć, pisać na wspólnym czacie i teleportować się do innych graczy.

## Testy

`pnpm test` uruchamia testy logiki, osiągalności lokacji i komunikacji między dwiema sesjami. Test sieciowy otwiera tymczasowy port na interfejsie lokalnym i używa osobnego katalogu zapisów.
