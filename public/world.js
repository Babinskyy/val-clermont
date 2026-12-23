import { applyPassives, itemStats } from './progression.js'
import { populateGear } from './rpg.js'
// Tile coordinates address the centre of each walkable cell. The server and
// renderer construct identical scenery, entrances and collision maps.
export function hash(x, y, s = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))
export const key = (x, y) => x + ',' + y
export const safe = (z, x, y) => !z && Math.hypot(x, y) < 10
export const regions = [
  'Wrzosowe Wzgórza',
  'Sosnowa Głusza',
  'Biały Grzbiet',
  'Bursztynowe Pola',
  'Zielone Łąki',
  'Brzozowy Las',
  'Rdzawe Wąwozy',
  'Mgliste Bagna',
  'Popielne Ziemie',
]
export function region(x, y) {
  const u = x + 6 * Math.sin(y * 0.12) + 3 * Math.sin(y * 0.24),
    v = y + 7 * Math.sin(x * 0.09)
  return (u < -48 ? 0 : u > 48 ? 2 : 1) + (v < -48 ? 0 : v > 48 ? 6 : 3)
}
export const gates = [
  ['Kanały Przystani', -2, 7, 1],
  ['Wilcza Jama', 0, -24, 1],
  ['Grota Rybaków', 28, 2, 2],
  ['Stare Kolektory', -35, 0, 2],
  ['Kopalnia Miedzi', -59, -32, 3],
  ['Korzenne Tunele', -4, -75, 4],
  ['Krypty Łowców', 68, -2, 4],
  ['Zatopione Kanały', 0, 62, 4],
  ['Kryształowy Labirynt', 90, -85, 6],
  ['Jaskinie Zmierzchu', -99, -89, 5],
  ['Gniazdo Pajęczyc', -96, 42, 5],
  ['Podziemia Twierdzy', -85, 92, 7],
  ['Smocza Gardziel', 96, 97, 8],
  ['Czarny Akwedukt', 123, 1, 7],
  ['Otchłań', 0, 127, 9],
].map(([name, x, y, tier], i) => ({
  name,
  x,
  y,
  tier,
  z: i + 1,
  sewer: /Kanały|Kolektory|Akwedukt/.test(name),
}))
// The old sewer follows Mira's directions. Other caches occupy different
// outer rooms, and a clue at the entrance gives the corresponding quadrant.
for (const g of gates) {
  const n = g.z - 1
  g.treasure = [
    [42, 42],
    [42, -28],
    [-28, 42],
    [-42, 14],
    [28, -42],
    [14, 42],
    [42, -42],
  ][n % 7]
  const [x, y] = g.treasure
  g.clue =
    'Ślady prowadzą na ' + (y > 0 ? 'południowy' : 'północny') + ' ' + (x > 0 ? 'wschód' : 'zachód') + '.'
}
export const area = (z, x, y) =>
  z ? gates[z - 1].name : safe(z, x, y) ? 'Dębowa Przystań' : regions[region(x, y)]
export const tier = (z, x, y) => (z ? gates[z - 1].tier : 1 + Math.floor(Math.hypot(x, y) / 26))
export const npcs = [
  [
    'Mira',
    3,
    1,
    'zielarka',
    'Za południową latarnią, dwa kroki na zachód od traktu, znajdziesz właz. W kanałach szukaj skarbu w południowo-wschodnim narożniku.',
  ],
  [
    'Bruno',
    -6,
    1,
    'kowal',
    'Przejdź przez most na wschodzie, a potem idź wzdłuż brzegu na północ. Pod samotną sosną na (17, −14) ukryłem ostrze.',
  ],
  [
    'Alda',
    1,
    -10,
    'łowczyni',
    'Na północy jest Wilcza Jama. Strażnicy pilnują północno-zachodnich komnat. Po wejściu do podziemi sprawdź ślady w dzienniku.',
  ],
  [
    'Olek',
    20,
    -1,
    'rybak',
    'W głębi Wrzosowych Wzgórz znajdziesz płaszcz. Na mapie to (−72, −64). A zaraz na wschodzie leży Grota Rybaków.',
  ],
  [
    'Nela',
    -19,
    -1,
    'zielarka',
    'Szukaj starej tarczy wśród zbóż na (−39, 18). Jeśli chcesz walczyć, przytrzymaj spację.',
  ],
  [
    'Sten',
    -1,
    31,
    'kowal',
    'Z bagien wróciłem bez pierścienia. Został przy głazie na (26, 78). Wrócisz do osady klawiszem R.',
  ],
  [
    'Ida',
    -1,
    -92,
    'łowczyni',
    'Na Białym Grzbiecie przy (103, −101) czeka miecz lodu. Pilnuj zapasu mikstur!',
  ],
  [
    'Erwin',
    82,
    1,
    'kowal',
    'Na południu, za Smoczą Gardzielą, w popiele spoczywa zbroja. Szukaj na (112, 121).',
  ],
].map(([name, x, y, role, text], id) => ({ name, x, y, role, text, id }))
export const gear = [
  ['Krótki miecz', 'Broń', 3, 'sword'],
  ['Skórzana kurtka', 'Pancerz', 1, 'armor'],
  ['Ostrze nurtu', 'Broń', 7, 'blade'],
  ['Płaszcz zmierzchu', 'Pancerz', 7, 'cloak'],
  ['Tarcza żniwiarza', 'Tarcza', 3, 'shield'],
  ['Oko bagien', 'Amulet', 5, 'gem'],
  ['Sopel króla', 'Broń', 17, 'blade'],
  ['Zbroja z popiołu', 'Pancerz', 13, 'armor'],
  ['Dębowy puklerz', 'Tarcza', 1, 'shield'],
  ['Bursztyn', 'Amulet', 2, 'gem'],
  ['Kolczuga', 'Pancerz', 4, 'armor'],
  ['Szabla straży', 'Broń', 10, 'sword'],
]
for (const gate of gates)
  gear.push([
    'Relikt • ' + gate.name,
    ['Amulet', 'Broń', 'Tarcza', 'Pancerz'][(gate.z - 1) % 4],
    gate.tier * 2 + (gate.z % 4 === 2 ? 6 : 1),
    ['gem', 'blade', 'shield', 'cloak'][(gate.z - 1) % 4],
  ])
populateGear(gear, gates)
export const shop = [
  [8, 12],
  [9, 24],
  [10, 50],
  [11, 90],
]
// Kills count towards the current contract. Unique discoveries stay with the
// character, since a chest can only be opened once.
const dungeonLoot = (p) => p.chests.filter((id) => id >= 12).length
export const quests = [
  {
    title: 'Pierwsze łowy',
    gold: 45,
    counts: () => true,
    hint: 'Olek łowi ryby za wschodnim mostem. Właz do kanałów znajdziesz na południe od placu (−2, 7).',
    goals: [
      ['Pokonaj potwory', 20, (p) => p.hunt],
      ['W tym na powierzchni', 6, (p) => p.surface],
      ['W tym w kanałach', 6, (p) => p.sewer],
      ['Porozmawiaj z Olkiem', 1, (p) => Number(p.metFisher)],
    ],
  },
  {
    title: 'Pod brukiem',
    gold: 95,
    hint: 'Przeszukaj południowy wschód Kanałów Przystani (−2, 7). Stare Kolektory leżą na zachód (−35, 0).',
    counts: (m) => gates[m.z - 1]?.sewer,
    goals: [
      ['Pokonaj potwory w kanałach', 24, (p) => p.hunt],
      ['Zbadaj różne sieci kanałów', 2, (p) => p.visited.filter((z) => gates[z - 1].sewer).length],
      ['Otwórz skrzynię w Kanałach Przystani', 1, (p) => Number(p.chests.includes(12))],
    ],
  },
  {
    title: 'Łowca strażników',
    gold: 180,
    hint: 'Szukaj strażników w północno-zachodnich komnatach. Zacznij od Wilczej Jamy i Groty Rybaków.',
    counts: (m) => m.z > 0,
    goals: [
      ['Pokonaj potwory w podziemiach', 36, (p) => p.hunt],
      ['Pokonaj różnych strażników', 5, (p) => p.bosses.length],
    ],
  },
  {
    title: 'Kartograf',
    gold: 350,
    hint: 'Fioletowe punkty na mapie oznaczają wejścia. Poziom zagrożenia widać pod nazwą lokacji.',
    counts: (m) => m.rank >= 5,
    goals: [
      ['Odwiedź wszystkie podziemia', gates.length, (p) => p.visited.length],
      ['Otwórz skrzynie w podziemiach', 10, dungeonLoot],
      ['Pokonaj wrogów w strefach zagrożenia 5+', 30, (p) => p.hunt],
    ],
  },
  {
    title: 'Legenda Przystani',
    gold: 750,
    hint: 'Na zakończenie wyprawy Mira prosi o pokonanie strażnika Otchłani (0, 127) w trakcie tej misji.',
    counts: (m) => m.boss && m.z === 15,
    goals: [
      ['Pokonaj wszystkich strażników', gates.length, (p) => p.bosses.length],
      ['Zdobądź wszystkie skarby podziemi', gates.length, dungeonLoot],
      ['Pokonaj strażnika Otchłani w tej misji', 1, (p) => p.hunt],
    ],
  },
]
export function questProgress(p) {
  const q = quests[p.quest]
  if (!q) return null
  const goals = q.goals.map(([label, total, count]) => ({ label, total, done: Math.min(total, count(p)) }))
  return { goals, ready: goals.every((g) => g.done === g.total) }
}

export const xpNeed = (level) => 360 + 100 * (level - 1) + 5 * (level - 1) ** 2
export const baseHealth = 200
export const healthTalent = 30
export const cooldowns = [1400, 5000, 8000, 6000, 6000]
export function stats(p) {
  const atk = 7 + 2 * p.level + 4 * p.skills[0],
    def = p.skills[1],
    hp = baseHealth + (p.level - 1) * 24 + healthTalent * p.skills[1],
    mp = 60 + 5 * (p.level - 1) + 15 * p.skills[2]
  const powers = []
  const result = { atk, def, hp, mp, powers }
  for (const id of p.equip) {
    const power = gear[id][5]
    if (power && !powers.includes(power)) powers.push(power)
    const item = itemStats(p, id, gear[id])
    for (const key of Object.keys(item)) result[key] += item[key]
  }
  return applyPassives(p, result)
}

const objects = new Map(),
  solid = new Set(),
  clear = new Set()
function add(x, y, type, data, w = 0, h = 0) {
  objects.set(key(x, y), { x, y, type, data })
  for (let i = 1 - w; i < w; i++) for (let j = 1 - h; j <= 0; j++) solid.add(key(x + i, y + j))
}
function clearing(x, y, r) {
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) clear.add(key(x + i, y + j))
}
clearing(0, 0, 9)
for (const gate of gates) {
  clearing(gate.x, gate.y, 2)
  add(gate.x, gate.y, 'gate', gate)
}
for (const npc of npcs) {
  clearing(npc.x, npc.y, 1)
  add(npc.x, npc.y, 'npc', npc, 1, 1)
}
export const surfaceChests = [
  [17, -14, 2],
  [-72, -64, 3],
  [-39, 18, 4],
  [26, 78, 5],
  [103, -101, 6],
  [112, 121, 7],
]
for (const [x, y, id] of surfaceChests) {
  clearing(x, y, 2)
  add(x, y, 'chest', id)
  add(x + 1, y - 1, 'rock', 0, 1, 1)
}
add(17, -15, 'pine', 0, 1, 1)
add(-8, -2, 'house', 0, 3, 3)
add(6, -3, 'house', 1, 3, 3)
add(-3, -1, 'fountain', 0, 2, 2)
add(3, 3, 'sign', 0, 1, 1)
for (const [x, y] of [
  [-5, -2],
  [2, -3],
  [-2, 5],
  [8, 2],
  [-9, 2],
  [2, -9],
  [-12, 2],
])
  add(x, y, 'lamp', 0, 1, 1)
for (const [x, y] of [
  [-10, -1],
  [8, -2],
  [-7, 4],
  [4, -2],
])
  add(x, y, 'barrel', 0, 1, 1)
for (const [x, y] of [
  [-7, 3],
  [-6, 3],
  [-5, 3],
  [-4, 3],
  [5, 4],
  [6, 4],
  [7, 4],
  [8, 4],
  [-5, -6],
  [-4, -6],
  [-3, -6],
])
  add(x, y, 'fence', 0, 1, 1)
for (const [x, y] of [
  [-3, 5],
  [-5, 6],
  [-9, 4],
  [-8, 7],
  [4, 7],
  [9, 5],
  [-3, -5],
  [-5, -7],
  [3, -6],
  [8, -7],
  [-11, 4],
  [7, 8],
  [-11, -3],
  [-10, 6],
  [5, -8],
])
  add(x, y, 'tree', 0, 1, 1)
for (const [x, y] of [
  [-4, 4],
  [5, 3],
  [9, -2],
  [-4, -4],
  [-7, -1],
  [2, 4],
  [-8, 3],
  [3, -4],
])
  add(x, y, 'bush', 0, 1, 1)
for (const [x, y] of [
  [-5, 2],
  [5, 2],
  [-6, 5],
  [7, -2],
  [2, -5],
  [-2, -4],
  [-8, 4],
  [4, 4],
  [8, 3],
  [-10, 3],
  [6, 5],
  [-2, 3],
  [-9, -1],
])
  add(x, y, 'flowers')
for (const [x, y] of [
  [-70, -90],
  [90, -80],
  [93, 92],
  [-90, 92],
  [0, -96],
  [-22, -3],
  [79, -3],
  [-4, 33],
]) {
  clearing(x, y, 4)
  add(x, y, 'house', x > 0 ? 1 : 0, 3, 3)
  add(x + 3, y, 'lamp', 0, 1, 1)
}
export const river = (y) => {
  const x = 12 + Math.sin(y * 0.19) * 1.8 + Math.sin(y * 0.06) * 2
  return Math.abs(y) < 10 ? Math.max(x, 11.6) : x
}
const road = (x, y) =>
  Math.abs(x) <= 1 || Math.abs(y) <= 1 || Math.abs(Math.abs(x) - 90) <= 1 || Math.abs(Math.abs(y) - 90) <= 1
function land(x, y) {
  if (Math.max(Math.abs(x), Math.abs(y)) > 147 + Math.sin(x * 0.15 + y * 0.12) * 3) return 'water'
  if (
    Math.abs(x - river(Math.abs(y) <= 1 ? 0 : y)) < 2.1 &&
    (!clear.has(key(x, y)) || (Math.abs(y) < 9 && x > 9))
  )
    return road(x, y) ? 'bridge' : 'water'
  if (road(x, y) || Math.hypot(x, y) < 3.15 || (y === -2 && Math.abs(x) <= 8)) return 'path'
  if (clear.has(key(x, y))) return 'grass'
  const pond = Math.sin(x * 0.17) + Math.cos(y * 0.21) + Math.sin((x + y) * 0.11)
  return pond > (region(x, y) === 7 ? 1.8 : 2.55) ? 'water' : 'grass'
}
function decor(x, y) {
  const k = key(x, y)
  if (objects.has(k)) return objects.get(k)
  if (clear.has(k) || land(x, y) !== 'grass') return null
  const r = hash(x, y),
    reg = region(x, y)
  const density = [0.16, 0.33, 0.15, 0.06, 0.17, 0.3, 0.11, 0.14, 0.12][reg]
  if (r < density)
    return {
      x,
      y,
      type:
        r < 0.028
          ? 'rock'
          : r < 0.052
            ? 'bush'
            : [1, 2].includes(reg) || hash(x, y, 1) < 0.27
              ? 'pine'
              : 'tree',
    }
  if (r > 0.966) return { x, y, type: reg === 3 ? 'wheat' : 'flowers' }
  if (reg === 3 && r > 0.47) return { x, y, type: 'wheat' }
  return null
}

// A seeded spanning tree provides a route to every room. Additional loops
// let a party approach a fight from more than one direction.
const dungeons = new Map()
function dungeon(z) {
  if (dungeons.has(z)) return dungeons.get(z)
  const floor = new Set(),
    props = new Map()
  function carve(x, y, w, h) {
    for (let i = x - w; i <= x + w; i++) for (let j = y - h; j <= y + h; j++) floor.add(key(i, j))
  }
  const stack = [[0, 0]],
    visited = new Set(['0,0'])
  while (stack.length) {
    const [a, b] = stack.at(-1),
      x = a * 14,
      y = b * 14
    carve(x, y, 3 + Math.floor(hash(a, b, z) * 3), 3 + Math.floor(hash(b, a, z + 3) * 3))
    const next = [
      [a - 1, b],
      [a + 1, b],
      [a, b - 1],
      [a, b + 1],
    ].filter(([i, j]) => Math.abs(i) <= 3 && Math.abs(j) <= 3 && !visited.has(key(i, j)))
    if (!next.length) {
      stack.pop()
      continue
    }
    const [i, j] = next[Math.floor(hash(x, y, z + 1) * next.length)]
    carve((a + i) * 7, (b + j) * 7, i === a ? 1 : 7, j === b ? 1 : 7)
    visited.add(key(i, j))
    stack.push([i, j])
  }
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++) {
      if (a < 3 && hash(a, b, z + 5) < 0.28) carve(a * 14 + 7, b * 14, 7, 1)
      if (b < 3 && hash(a, b, z + 6) < 0.28) carve(a * 14, b * 14 + 7, 1, 7)
      const x = a * 14,
        y = b * 14
      props.set(key(x - 3, y - 2), { x: x - 3, y: y - 2, type: 'torch' })
      props.set(key(x + 2, y - 2), { x: x + 2, y: y - 2, type: gates[z - 1].sewer ? 'barrel' : 'crystal' })
      props.set(key(x - 2, y + 2), {
        x: x - 2,
        y: y + 2,
        type: hash(a, b, z + 11) > 0.5 ? 'bones' : 'mushroom',
      })
    }
  props.set('0,-2', { x: 0, y: -2, type: 'exit' })
  const [x, y] = gates[z - 1].treasure
  props.set(key(x, y), { x, y, type: 'chest', data: 11 + z })
  const result = { floor, props }
  dungeons.set(z, result)
  return result
}
export const tile = (z, x, y) => (z ? (dungeon(z).floor.has(key(x, y)) ? 'floor' : 'wall') : land(x, y))
export const object = (z, x, y) => (z ? dungeon(z).props.get(key(x, y)) : decor(x, y))
export function walk(z, x, y) {
  if (z) return dungeon(z).floor.has(key(x, y))
  if (land(x, y) === 'water' || solid.has(key(x, y))) return false
  return !['tree', 'rock', 'pine', 'bush'].includes(decor(x, y)?.type)
}
export function nearby(p) {
  let best,
    range = Infinity
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const o = object(p.z, p.x + i, p.y + j),
        d = i * i + j * j
      if (o && ['npc', 'gate', 'chest', 'exit', 'sign', 'fountain'].includes(o.type) && d < range && d <= 5) {
        best = o
        range = d
      }
    }
  return best
}
