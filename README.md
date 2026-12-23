# Val Clermont

Kooperacyjna gra RPG w przeglądarce z polskim interfejsem. Jedna instancja Node.js obsługuje wspólny świat i połączenia WebSocket pod ścieżką `/play`. Pliki gry z `public/` udostępnia lokalny serwer lub sieć CDN Netlify. Grafika pikselowa i dźwięki są generowane lokalnie.

## Start

Do uruchomienia lokalnego użyj Node.js 24.2+ i pnpm 11.4.0. Wersję pnpm określa `package.json`.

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
| Spacja, 1, 2 | Miecz lub łuk łowcy, kula ognia, leczenie drużyny |
| 3, 4 | Mikstura zdrowia, mikstura many |
| 5, 6, 7 | Umiejętności specjalizacji od poziomu 5 |
| E | Rozmowa, wejście, wyjście, fontanna lub skrzynia |
| C, I, T | Postać, ekwipunek, talenty |
| J, M | Dziennik, mapa |
| P, Enter | Gracze i teleport do towarzysza, czat |
| R | Powrót do osady po pięciu sekundach bez obrażeń |
| H | Pomoc i włączanie dźwięku |
| Strzałki, Enter, Esc | Nawigacja, potwierdzenie, zamknięcie |

## Zlecenia, mapa i bestiariusz

Ośmioro mieszkańców oferuje łącznie 28 zadań pobocznych. Porozmawiaj z mieszkańcem (**E**), otwórz **Zlecenia poboczne** i wybierz **Przyjmij i śledź**. Wracaj do tej samej osoby po złoto i PD. Zlecenia są jednorazowe i możesz realizować kilka naraz. Rozmowy i polowania liczą się od przyjęcia zlecenia. Wcześniejsze wizyty w podziemiach, otwarte skrzynie i pokonani strażnicy także zaliczają się do celów.

W **J → Zadania poboczne** wybierzesz śledzone zlecenie lub wrócisz do śledzenia kampanii. Turkusowy romb na mapie **M** i minimapie oznacza cel. Przy polowaniu pokazuje przykładowe siedlisko oraz pobliskie cele. W podziemiach może prowadzić do skrzyni, strażnika lub wyjścia.

| Symbol nad mieszkańcem | Znaczenie |
| --- | --- |
| ! | Dostępne zadanie |
| ? | Nagroda do odebrania |
| ◆ | Rozmowa potrzebna do zadania |
| … | Zadanie w toku |
| ✓ | Zakończone zadania |

W **J → Bestiariusz** znajdziesz portrety, przykładowe siedliska, wytrzymałość i wskazówki do walki z siedmioma gatunkami. Liczniki gatunków obejmują zwykłe potwory od tej aktualizacji. Starsze zapisy zachowują łączną liczbę pokonanych przeciwników.

## Specjalizacje

Naciśnij **T** i wybierz **Wybierz specjalizację**, żeby przejrzeć opisy, zużycie many i czas odnowienia umiejętności. Od 5. poziomu pierwszy wybór jest darmowy. Później możesz zmienić specjalizację w bezpiecznej strefie Dębowej Przystani za 150 złota. Zachowujesz talenty podstawowe, wyposażenie i postępy. Punkty klasy wracają do rozdania w nowym drzewku.

| Specjalizacja | 5 | 6 | 7 |
| --- | --- | --- | --- |
| Rycerz | Prowokacja | Szarża | Mur tarcz |
| Berserker | Wir ostrzy | Furia | Egzekucja |
| Łowca | Przebicie | Sidła | Wielostrzał |
| Mag | Meteor | Lodowa nova | Teleportacja |
| Kapłan | Odrodzenie | Błogosławieństwo | Aura leczenia |

Łowca strzela spacją do 6 pól. Sidła znikają po odejściu na więcej niż 7 pól. Mag teleportuje się w kierunku, w którym patrzy. Kapłan może użyć Odrodzenia przed śmiertelnym ciosem, żeby raz odzyskać 40% zdrowia w ciągu następnych 10 sekund.

W **T → Drzewko** wydajesz punkty klasy. Od poziomu 5 włącznie dostajesz po 2 na poziom, maksymalnie 18. Dotyczy to też starszych postaci. Każda z trzech gałęzi ma umiejętność aktywną i talent pasywny. Za każdą z trzech rang aktywnych płacisz 1 pkt. Każda obniża koszt o 1 many i czas odnowienia o 10% wartości bazowej oraz pozwala kupić jedną rangę pasywną za kolejny punkt.

W bezpiecznej strefie użyj **T → Resetuj talenty**. Za 100 złota odzyskasz wszystkie wydane punkty podstawowe i klasowe. Specjalizacja pozostaje bez zmian.

## Strażnicy i łupy

W **J → Strażnicy i trofea** sprawdzisz wskazówki do walk, odkryte wejścia, pokonanych strażników, skrzynie i kolekcję trofeów. Każdy z 15 strażników ma własny atak. Zejdź z pól oznaczonych wykrzyknikiem. Niektóre pozostaną niebezpieczne jeszcze przez kilka sekund. Vargor zmienia taktykę w połowie walki, a Malachar ma trzy fazy.

Zwykły przeciwnik ma 18% szans na pozostawienie wyposażenia. W trudniejszych regionach częściej trafiają się cenniejsze przedmioty. Przywołane stworzenia nie dają nagród. Każde zwycięstwo nad strażnikiem daje jego trofeum w wersji epickiej (80%) lub legendarnej (20%). Każda postać w zasięgu nagrody losuje osobno. Duplikaty automatycznie zamieniają się w złoto.

W **I** porównaj łupy z założonym wyposażeniem. Strzałkami w lewo i prawo przełączaj filtry. Filtr „Lepsze statystyki” porównuje sam atak lub obronę. Czerwony opis ostrzega o utracie mocy przy zmianie wyposażenia. Możesz nosić jednocześnie broń, pancerz, tarczę, amulet, hełm, buty, pierścień i rękawice. Moce działają po założeniu przedmiotu. Powtarzające się moce nie sumują się.

## Premie, ulepszenia i sprzedaż

Nowo zdobyte wyposażenie z losowych łupów i trofea otrzymują dodatkową premię do ataku, obrony, zdrowia lub many. Im wyższa rzadkość, tym większa może być premia. Wartość pozostaje taka sama po zmianie sprzętu i ponownym wejściu do gry. Wcześniej zdobyte przedmioty zachowują dotychczasowe statystyki.

- U Bruna, Stena lub Erwina wybierz **Ulepsz wyposażenie**. Każdy stopień od +1 do +10 dodaje 1 do podstawowej statystyki przedmiotu. Cena rośnie wraz z rzadkością i stopniem. Ulepszenie kosztuje wyłącznie złoto.
- U kowala lub zielarki wybierz **Sprzedaj wyposażenie** i potwierdź kwotę. Przedmioty startowe, założone i jednorazowe skarby są chronione. Sprzedaż usuwa premię i ulepszenia danego egzemplarza. Trofeum nadal jest odnotowane w dzienniku.

## Zapis postaci

Przeglądarka przechowuje identyfikator gościa i odkrytą mapę. Używaj tego samego adresu i profilu przeglądarki. Wyczyszczenie danych witryny odbiera dostęp do postaci. Dodatkowa karta otwarta w trakcie gry używa odrębnego gościa na czas sesji tej karty.

Serwer zapisuje zmiany postaci co 15 sekund, po rozłączeniu i przy kontrolowanym zamykaniu. Lokalnie używa plików w `.data/players/`. Na Netlify używa [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) w magazynie `players` w regionie `eu-central-1`. Zapis pozostaje dostępny po kolejnych wdrożeniach tego samego projektu. Zmiana regionu magazynu nie przenosi danych. Lokalna postać nie przenosi się automatycznie pod nowy adres. Nie publikuj plików zapisów ani identyfikatorów graczy.

## Wdrożenie na Netlify z GitHuba

Przed importem sprawdź **Usage & billing → Plan** w zespole, do którego trafi gra. [Netlify Server](https://docs.netlify.com/build/server/) działa na planach kredytowych, w tym Free. Starszy plan Legacy Free nie obsługuje serwera. Wystarczy jeden projekt Netlify. Komputer gospodarza może być wyłączony.

Jeśli wdrożenie kończy się komunikatem `Netlify Server is only available on credit-based plans`, możesz zaimportować repozytorium w innym zespole z planem kredytowym. Jeśli wolisz zmienić plan obecnego zespołu, właściciel powinien najpierw sprawdzić warunki w **Usage & billing**. [Przejście z Legacy jest nieodwracalne](https://docs.netlify.com/manage/billing/billing-for-legacy-plans/billing-faq-for-legacy-plans/), a wyczerpanie kredytów na Free [wstrzymuje wszystkie projekty zespołu](https://docs.netlify.com/manage/billing/resume-paused-projects/). Po zmianie planu otwórz nieudane wdrożenie w **Deploys** i wybierz **Retry deploy**.

1. Uruchom `pnpm install --frozen-lockfile` i `pnpm test`. Po przeglądzie zmian wyślij je na GitHub na gałąź `main`. Sprawdź, czy w repozytorium są też `netlify.toml`, `netlify/server/index.js`, `multiplayer.js`, `package.json` i `pnpm-lock.yaml`.
2. W [panelu Netlify](https://app.netlify.com/) wybierz zespół, **Add new project → Import an existing project → GitHub** i wskaż repozytorium gry. Jeśli projekt jest już połączony z tą gałęzią, wysłanie zmian zwykle uruchamia wdrożenie automatycznie.
3. Wybierz ustawienia poniżej. [Konfiguracja serwera](https://docs.netlify.com/build/server/configuration/) znajduje się w `netlify.toml`. Netlify instaluje zależności i automatycznie wykrywa `netlify/server/index.js`. Nie wpisuj `pnpm start` jako polecenia budowania. Samo przesłanie katalogu `public/` pominie serwer gry.

   | Pole | Ustawienie |
   | --- | --- |
   | Branch to deploy | `main` |
   | Base directory | Zostaw puste, czyli katalog główny repozytorium |
   | Build command | Zostaw puste |
   | Publish directory | `public` |
   | Node.js | `24`, ustawione w pliku |
   | Zmienne środowiskowe | Nie trzeba dodawać portu, kluczy ani tokenów Blobs |

4. Wybierz **Deploy**. Po zakończeniu otwórz produkcyjny adres HTTPS projektu, np. `https://nazwa-gry.netlify.app/`. Pod **P → Kopiuj link** znajdziesz adres dla znajomych. Wszyscy powinni używać tego samego adresu produkcyjnego. Podglądy wdrożeń mają własne procesy gry.
5. Otwórz grę na drugim urządzeniu, np. przez internet komórkowy. Pod **P** powinno być widać obu graczy. Sprawdź czat. Zmień imię klawiszem **C**, zatwierdź Enterem, odczekaj 15 sekund i zamknij kartę. Wróć pod ten sam adres w tej samej przeglądarce i sprawdź imię. W panelu **Blobs** powinien pojawić się magazyn `players`.

**Dostęp jest publiczny.** Każdy, kto zna adres, może dołączyć, pisać na czacie i teleportować się do innych graczy. Gra nie wymaga hasła.

### Działanie serwera i diagnostyka

- Serwer działa we Frankfurcie (`fra`). Zostaw `[server.scale]` z `max = 1`, bo każda instancja tworzy osobny świat. Po restarcie odtwarzają się potwory, a gracze wracają do ostatnio zapisanych postaci.
- Na Free [limit 30 minut](https://docs.netlify.com/build/server/limits/) dotyczy jednego połączenia WebSocket. Gra ponawia połączenie po 1,4 sekundy. Przy kolejnych niepowodzeniach czas między próbami rośnie do 15 sekund. Po 5 minutach bez ruchu i otwartych połączeń serwer zasypia. Netlify wymienia działającą instancję po 8 godzinach.
- Jeśli widzisz ciągle „Przywracanie połączenia…”, sprawdź w narzędziach deweloperskich **Network → WS** połączenie z `wss://nazwa-gry.netlify.app/play` (oczekiwany status `101`). Sprawdź też log wdrożenia i logi **Server** w Netlify. Zwykłe wejście na `/play` bez WebSocket zwraca `426`.
- Kontroluj [zużycie kredytów](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/), w tym czas pracy instancji, transfer i wdrożenia. Po grze zamknij karty, żeby połączenia nie podtrzymywały serwera.

## Testy

`pnpm test` sprawdza mechanikę, osiągalność lokacji, grę dwóch osób, opóźnione zapisy, ponowne połączenie i restart. Testy sieciowe wymagają możliwości otwarcia lokalnego portu.

Żeby sprawdzić także integrację z Netlify, uruchom w katalogu projektu `npx netlify-cli@27.33.0 dev --offline --no-open` i otwórz adres podany przez CLI. Lokalny emulator Blobs używa osobnych danych w `.netlify/`. Instrukcje Netlify opisują [uruchamianie serwera](https://docs.netlify.com/build/server/get-started/) i [import repozytorium](https://docs.netlify.com/manage/projects/add-new-project/).
