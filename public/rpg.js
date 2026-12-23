// Pozycja strażnika odpowiada numerowi podziemia. Nazwy i wskazówki są wspólne dla gry i dziennika.
export const bosses = [
  ['Król Szczurów', 3, 'Jadowity rój', 'Omiń truciznę i rozpraw się z przywołanymi szczurami.', '#b1df50'],
  ['Szary Alfa', 1, 'Szarża watahy', 'Zejdź z linii szarży. Alfa przywołuje wilki.', '#b1d3eb'],
  ['Topielec', 6, 'Przypływ', 'Uciekaj z zalanych pasów areny. Woda długo zadaje obrażenia.', '#3be2ee'],
  ['Pożeracz Szlamu', 0, 'Osmoza', 'Wydostań się z pierścienia. Każde trafienie leczy strażnika.', '#70ff9d'],
  ['Miedziany Kolos', 5, 'Zawał', 'Między spadającymi skałami zostają bezpieczne przejścia.', '#ff9856'],
  ['Prastary Ent', 5, 'Splot korzeni', 'Korzenie wyrastają po przekątnych i więżą na 2 sekundy.', '#84c446'],
  ['Upadły Rycerz', 4, 'Mur tarcz', 'Podczas zamachu obejdź tarczę. Rycerz blokuje ciosy od przodu.', '#ffe2a6'],
  ['Syrena Głębin', 6, 'Pieśń ciszy', 'Fala wysysa manę. Na zmianę omijaj krąg i środek.', '#77aaff'],
  ['Kryształowy Mag', 6, 'Rozszczepienie', 'Uważaj na promienie w kształcie krzyża i kopie maga.', '#f59cff'],
  ['Zaćmienie', 1, 'Skok cienia', 'Po skoku zostawia cień. Kolejny atak sięga w inny obszar.', '#c69aff'],
  ['Matka Roju', 2, 'Kokon', 'Pajęczyna spowalnia. Zniszcz jaja, zanim wyklują się pająki.', '#ff7baa'],
  ['Hetman Twierdzy', 4, 'Oblężenie', 'Unikaj naprzemiennych salw i przełam szyk szkieletów.', '#ffba45'],
  ['Vargor, Ostatni Smok', 5, 'Smoczy oddech', 'Omiń stożek ognia. Poniżej połowy zdrowia smok podpala też boki.', '#ff6236'],
  ['Czarny Wąż', 3, 'Jadowe kły', 'Zatrute pasy zmieniają kierunek. Ukąszenie osłabia leczenie.', '#9df349'],
  ['Malachar, Pożeracz Światła', 6, 'Rozdarcie', 'Omiń pęknięcia. W drugiej fazie zniszcz portale, zanim wyjdą widma. W trzeciej uciekaj z zanikających pól.', '#c891ff'],
].map(([name, type, attack, hint, color]) => ({ name, type, attack, hint, color }))

export const specLevel = 5
export const retrain = 150
export const specs = [
  ['Rycerz', 'shield', 'Chroni sojuszników i przejmuje ataki.', [
    ['taunt', 'Prowokacja', 'shield', 10, 10, 'Trafiasz wrogów do 5 pól i skupiasz ich uwagę na 5 s.'],
    ['charge', 'Szarża', 'sword', 12, 7, 'Doskok na 5 pól, podwójny cios i ogłuszenie na 1 s.'],
    ['wall', 'Mur tarcz', 'armor', 18, 16, 'Przez 5 s o połowę mniej obrażeń dla grupy w promieniu 5 pól.'],
  ]],
  ['Berserker', 'blade', 'Walczy w zwarciu i dobija rannych.', [
    ['whirl', 'Wir ostrzy', 'blade', 10, 5, 'Uderz wszystkich do 2 pól z siłą 180%.'],
    ['rage', 'Furia', 'bolt', 12, 15, 'Przez 6 s zadajesz o 50% więcej obrażeń.'],
    ['execute', 'Egzekucja', 'sword', 15, 8, 'Cios w zwarciu z siłą 200%, a poniżej 30% zdrowia wroga 450%.'],
  ]],
  ['Łowca', 'bow', 'Przytrzymaj spację, aby strzelać z łuku do 6 pól.', [
    ['arrow', 'Przebicie', 'bow', 10, 5, 'Strzał do 8 pól z siłą 220%.'],
    ['trap', 'Sidła', 'trap', 12, 9, 'Zastaw na 12 s pułapkę pod nogami. Rani i zatrzymuje na 2 s.'],
    ['volley', 'Wielostrzał', 'star', 18, 8, 'Traf do 5 wrogów w zasięgu 7 pól z siłą 150%.'],
  ]],
  ['Mag', 'bolt', 'Kontroluje pole walki. Magia wzmacnia oba ataki.', [
    ['meteor', 'Meteor', 'bolt', 23, 8, 'Uderz z siłą 270% w promieniu 2 pól wokół celu do 7 pól.'],
    ['nova', 'Lodowa nova', 'star', 16, 10, 'Zamroź wrogów do 3 pól na 2 s i zadaj obrażenia.'],
    ['blink', 'Teleportacja', 'gem', 8, 5, 'Przenieś się do 4 pól przed siebie, do pierwszej przeszkody.'],
  ]],
  ['Kapłan', 'heal', 'Leczy i chroni. Może też walczyć samotnie.', [
    ['rebirth', 'Odrodzenie', 'star', 24, 35, 'Przez 10 s pierwszy śmiertelny cios przywraca ci 40% zdrowia.'],
    ['bless', 'Błogosławieństwo', 'gem', 12, 12, 'Przez 7 s grupa do 5 pól zadaje o 30% więcej obrażeń.'],
    ['aura', 'Aura leczenia', 'heal', 20, 15, 'Przez 6 s co sekundę lecz siebie i sojuszników do 5 pól.'],
  ]],
].map(([name, icon, intro, skills]) => ({
  name, icon, intro,
  skills: skills.map(([id, name, icon, cost, seconds, hint]) => ({ id, name, icon, cost, seconds, hint })),
}))

export const rarities = ['Zwykły', 'Niepospolity', 'Rzadki', 'Epicki', 'Legendarny']
export const powers = {
  drain: '5% obrażeń wraca jako zdrowie',
  haste: 'Ruch szybszy o 15%',
  burn: 'Kula ognia podpala na 4 s',
  crit: '10% szans na podwójne obrażenia',
  flow: '+2 many co sekundę',
  cure: 'Leczenie silniejsze o 25%',
  ward: 'O 15% mniej obrażeń',
}
export const slotStat = {
  Broń: 'atk', Amulet: 'atk', Pierścień: 'atk', Rękawice: 'atk',
  Pancerz: 'def', Tarcza: 'def', Hełm: 'def', Buty: 'def',
}
export const powerText = (item) => '+' + item[2] + (slotStat[item[1]] === 'atk' ? ' ataku' : ' obrony')
export const hasPower = (s, key) => s.powers.includes(key)

// Stałe identyfikatory w zapisach. Zakres 0–26 zajmują wcześniejsze przedmioty i relikty.
const ordinary = [
  ['Kord', 'Broń', 'sword', 'drain'],
  ['Kaftan', 'Pancerz', 'armor', 'ward'],
  ['Puklerz', 'Tarcza', 'shield', 'cure'],
  ['Talizman', 'Amulet', 'gem', 'burn'],
  ['Szyszak', 'Hełm', 'helm', 'flow'],
  ['Trzewiki', 'Buty', 'boots', 'haste'],
  ['Sygnet', 'Pierścień', 'ring', 'crit'],
  ['Rękawice', 'Rękawice', 'gloves', 'drain'],
]
const trophies = [
  ['Korona kanałów', 4, 'drain'], ['Trop Alfy', 5, 'haste'], ['Perła głębin', 6, 'flow'],
  ['Płaszcz Wędrowca', 1, 'haste'], ['Pięści Kolosa', 7, 'crit'], ['Kora przodków', 2, 'cure'],
  ['Ostrze Wampira', 0, 'drain'], ['Diadem syreny', 4, 'cure'], ['Pryzmat maga', 3, 'flow'],
  ['Krok zmierzchu', 5, 'haste'], ['Jedwabne szpony', 7, 'drain'], ['Bastion', 2, 'ward'],
  ['Serce Smoka', 3, 'burn'], ['Sygnet żmii', 6, 'crit'], ['Świt Otchłani', 0, 'crit'],
]
const suffix = ['z brązu', 'strażnika', 'burzy', 'gwiazd', 'przeznaczenia']
export const dropId = (base, rarity) => 27 + base * 5 + rarity
export const trophyId = (z, legendary) => 67 + (z - 1) * 2 + Number(legendary)
export function populateGear(gear, gates) {
  for (const [id, item] of gear.entries()) item[4] = id >= 12 ? 3 : id >= 2 && id <= 7 ? 2 : id > 1 ? 1 : 0
  for (const [i, [name, slot, icon, power]] of ordinary.entries()) {
    for (let r = 0; r < 5; r++) {
      const value = (r + 1) * (i < 4 ? 3 : 1)
      gear[dropId(i, r)] = [name + ' ' + suffix[r], slot, value, icon, r, r >= 3 ? power : null]
    }
  }
  for (const [i, [name, base, power]] of trophies.entries()) {
    const [, slot, icon] = ordinary[base]
    const value = base < 4 ? gates[i].tier * 2 + 5 : gates[i].tier + 2
    gear[trophyId(i + 1, false)] = [name, slot, value, icon, 3, power]
    gear[trophyId(i + 1, true)] = [name + ' ✦', slot, value + 3, icon, 4, power]
  }
}

export function rollLoot(m, random = Math.random) {
  if (m.boss) return trophyId(m.z, random() < 0.2)
  if (random() >= 0.18) return null
  const chance = random() + Math.min(m.rank - 1, 8) * 0.012
  const rarity = chance > 0.995 ? 4 : chance > 0.95 ? 3 : chance > 0.78 ? 2 : chance > 0.45 ? 1 : 0
  return dropId(Math.floor(random() * ordinary.length), rarity)
}
