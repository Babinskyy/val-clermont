import { species, jobs, progress, record } from './public/adventures.js'
import {
  emptyTree, canTrain, resetPrice, sellPrice, sellable, maxUpgrade, upgradePrice, rollBonus, itemDescription,
} from './public/progression.js'
import { bosses, specs, hasPower, rarities, rollLoot, specLevel, retrain, trophyId, dropId } from './public/rpg.js'
import { warn, resolveAttack, tickZone, phase } from './bosses.js'
import { castSkill, tickSkills, group, heal, statuses } from './skills.js'
import { randomUUID } from 'node:crypto'
import {
  hash,
  walk,
  dist,
  safe,
  tier,
  region,
  nearby,
  gear,
  stats,
  xpNeed,
  shop,
  gates,
  quests,
  questProgress,
  baseHealth,
  healthTalent,
  cooldowns,
} from './public/world.js'

const names = ['Arden', 'Elara', 'Rowan', 'Milo', 'Nora', 'Leon', 'Runa', 'Felix', 'Ivo', 'Vera']
function monsterHealth(m, partySize) {
  const hp = 156 + 42 * (m.level - 1) + 22 * (m.rank - 1)
  return Math.round(hp * (m.boss ? 4 : species[m.type].toughness) * (1 + 0.6 * (partySize - 1)))
}

function progression() {
  return {
    jobs: {}, track: null, bestiary: species.map(() => 0), trophies: [],
    upgrades: {}, bonuses: {}, tree: emptyTree(),
  }
}
function clampResources(p) {
  const limits = stats(p)
  p.hp = Math.min(p.hp, limits.hp)
  p.mp = Math.min(p.mp, limits.mp)
}
export function createPlayer(index) {
  return {
    ...progression(),
    name: names[index % names.length],
    hair: index % 4,
    color: index % 5,
    skin: 0,
    x: 0,
    y: 0,
    z: 0,
    dir: 0,
    hp: baseHealth,
    mp: 60,
    level: 1,
    xp: 0,
    skills: [0, 0, 0],
    spec: null,
    points: 0,
    items: [0, 1],
    equip: [0, 1],
    gold: 0,
    red: 5,
    blue: 3,
    kills: 0,
    sewer: 0,
    surface: 0,
    metFisher: false,
    hunt: 0,
    visited: [],
    bosses: [],
    quest: -1,
    chests: [],
  }
}
const unique = (arr, id) => {
  if (!arr.includes(id)) arr.push(id)
}
const near = (a, b, r) => a.z === b.z && dist(a, b) <= r
const clean = (s, n) =>
  typeof s === 'string'
    ? s
        .replace(/[\p{C}<>]/gu, '')
        .trim()
        .slice(0, n)
    : ''
function line(a, b) {
  const n = dist(a, b)
  for (let i = 1; i < n; i++)
    if (!walk(a.z, Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n)))
      return false
  return true
}

const tileId = (z, x, y) => z + ':' + x + ':' + y
const directions = [
  [1, 0], [0, 1], [-1, 0], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1],
]

// Search only within the monster's nine-tile leash. Keep the first step of
// each route so the next turn can adapt to newly blocked or vacated tiles.
function moveMonster(m, goal, range, occupied) {
  if (dist(m, goal) <= range) return
  const score = ([dx, dy]) => (goal.x - m.x - dx) ** 2 + (goal.y - m.y - dy) ** 2
  const steps = [...directions].sort((a, b) => score(a) - score(b))
  const queue = [{ x: m.x, y: m.y }]
  const seen = new Set([tileId(m.z, m.x, m.y)])
  let best = queue[0]
  for (const cell of queue) {
    if (dist(cell, goal) < dist(best, goal)) best = cell
    if (dist(best, goal) <= range) break
    for (const [dx, dy] of steps) {
      const x = cell.x + dx
      const y = cell.y + dy
      const id = tileId(m.z, x, y)
      if (seen.has(id) || occupied.has(id)) continue
      if (Math.max(Math.abs(x - m.sx), Math.abs(y - m.sy)) > 9) continue
      if (safe(m.z, x, y) || !walk(m.z, x, y)) continue
      if (dx && dy && !walk(m.z, x, cell.y) && !walk(m.z, cell.x, y)) continue
      seen.add(id)
      queue.push({ x, y, first: cell.first ?? { x, y } })
    }
  }
  if (!best.first) return
  m.x = best.first.x
  m.y = best.first.y
  // Keep the old tile reserved too, to avoid swapping through another sprite.
  occupied.add(tileId(m.z, m.x, m.y))
}

export class Game {
  players = new Map()
  monsters = new Map()
  now = 0
  join(p, send) {
    p.spec ??= null
    for (const [key, value] of Object.entries(progression())) p[key] ??= value
    for (const id of p.items) if (id >= trophyId(1, false)) unique(p.trophies, id)
    let n = 0
    const taken = (name) =>
      [...this.players.values()].some((t) => t.p.name.toLowerCase() === name.toLowerCase())
    if (taken(p.name)) {
      do {
        n++
        p.name = names[n % 10] + (n >= 10 ? Math.floor(n / 10) : '')
      } while (taken(p.name))
    }
    while ([...this.players.values()].some((t) => near(t.p, p, 0)) && walk(p.z, p.x + 1, p.y)) p.x++
    const t = {
      p,
      send,
      id: randomUUID(),
      cd: Array(8).fill(0),
      next: 0,
      grace: this.now + 2500,
      move: null,
      lastHit: -10000,
    }
    this.players.set(t.id, t)
    return t
  }
  note(t, text) {
    t.send({ type: 'note', text })
  }
  effect(a, kind, text, target = a) {
    for (const t of this.players.values())
      if (near(a, t.p, 24)) t.send({ type: 'fx', kind, text, x: a.x, y: a.y, tx: target.x, ty: target.y })
  }
  home(t) {
    const p = t.p
    Object.assign(p, { x: 0, y: 0, z: 0, hp: stats(p).hp, mp: stats(p).mp })
    t.move = null
    delete t.trap
    for (const key of Object.keys(statuses)) delete t[key]
  }
  item(t, id) {
    const p = t.p
    if (p.items.includes(id)) {
      const price = 3 + 5 * gear[id][4]
      p.gold += price
      this.note(t, 'Duplikat • ' + gear[id][0] + ' • +' + price + ' złota')
      return
    }
    p.items.push(id)
    if (id >= trophyId(1, false)) unique(p.trophies, id)
    if (id >= dropId(0, 0)) p.bonuses[id] = rollBonus(gear[id][4])
    this.note(t, rarities[gear[id][4]] + ' łup • ' + gear[id][0] + ' • ' + itemDescription(p, id, gear[id]) + ' [I]')
    this.effect(p, 'loot', '+ ' + gear[id][0])
  }
  checkQuest(t, wasReady) {
    if (!wasReady && questProgress(t.p)?.ready) this.note(t, 'Nagroda czeka u Miry w osadzie.')
  }
  reward(t, m) {
    const p = t.p,
      special = m.boss,
      wasReady = questProgress(p)?.ready
    const xp = special ? 75 + 15 * m.rank : 15 + 3 * (m.rank - 1)
    const gold = special ? 50 : Math.ceil(Math.random() * 4) + m.rank
    p.kills++
    if (!special && species[m.type]) p.bestiary[m.type]++
    const completed = record(p, m)
    p.xp += xp
    p.gold += gold
    if (p.quest === 0) {
      if (!m.z) p.surface++
      else if (gates[m.z - 1].sewer) p.sewer++
    }
    if (quests[p.quest]?.counts(m)) p.hunt++
    if (special) unique(p.bosses, m.z)
    this.note(t, m.name + ' pokonany! +' + xp + ' PD, +' + gold + ' złota.')
    const loot = rollLoot(m)
    if (loot !== null) this.item(t, loot)
    if (p.kills % 4 === 0) {
      p.red++
      this.note(t, 'Łup • Mikstura zdrowia +1')
    }
    if (p.kills % 6 === 0) p.blue++
    if (p.kills === 3) this.item(t, 8)
    if (p.kills === 14) this.item(t, 9)
    this.advance(t)
    const { onKill } = stats(p)
    if (onKill) heal(this, t, onKill)
    this.checkQuest(t, wasReady)
    for (const title of completed) this.note(t, title + ' • Wróć po nagrodę.')
  }
  advance(t) {
    const p = t.p
    while (p.xp >= xpNeed(p.level)) {
      p.xp -= xpNeed(p.level)
      p.level++
      p.points++
      p.hp = stats(p).hp
      p.mp = stats(p).mp
      this.effect(p, 'level', 'Poziom ' + p.level + '!')
      this.note(t, p.level === specLevel ? 'Wybierz specjalizację [T]!' : 'Awans! Wybierz talent [T].')
    }
  }
  // Scale at the start of combat, including a spell cast before the first
  // monster turn. Once wounded, a monster keeps its health pool for the fight.
  scaleMonster(m) {
    if (m.owner || m.hp !== m.max) return
    let count = 0
    let level = 1
    for (const { p } of this.players.values()) {
      if (!near(m, p, 8) || safe(p.z, p.x, p.y)) continue
      count++
      level = Math.max(level, p.level)
    }
    if (!count) return
    m.level = m.rank + level - 1
    m.hp = m.max = monsterHealth(m, count)
  }
  targets(p, range) {
    if (safe(p.z, p.x, p.y)) return []
    return [...this.monsters.values()]
      .filter((m) => m.hp > 0 && near(p, m, range) && line(p, m))
      .sort((a, b) => dist(p, a) - dist(p, b) || a.hp - b.hp)
  }
  hit(t, m, amount, fire = false, periodic = false) {
    if (m.hp <= 0) return
    const p = t.p
    this.scaleMonster(m)
    if (!periodic) {
      if (m.boss && m.z === 7 && m.warning) {
        const [dx, dy] = m.warning.facing
        if ((p.x - m.x) * dx + (p.y - m.y) * dy > 0) {
          this.effect(m, 'mana', 'Blok')
          return
        }
      }
      const s = stats(p)
      if (s.frenzy && p.hp < s.hp / 2) amount *= 1 + s.frenzy / 100
      if (s.ranged && dist(p, m) >= 3) amount *= 1 + s.ranged / 100
      if (t.rage > this.now) amount *= 1.5
      if (t.bless > this.now) amount *= 1.3
      if (hasPower(s, 'crit') && Math.random() < 0.1) amount *= 2
      amount = Math.round(amount)
      if (hasPower(s, 'drain')) heal(this, t, Math.min(m.hp, amount) * 0.05)
      if (fire && hasPower(s, 'burn'))
        m.burn = { source: t.id, next: this.now + 1000, ticks: 4, amount: Math.ceil(amount * 0.15) }
    }
    m.hp -= amount
    this.effect(m, 'hit', '−' + amount)
    if (m.hp > 0) return
    if (m.owner) {
      this.monsters.delete(m.id)
      return
    }
    m.respawn = this.now + (m.boss ? 90000 : 26000)
    if (m.boss) {
      for (const add of this.monsters.values()) if (add.owner === m.id) this.monsters.delete(add.id)
    }
    for (const ally of this.players.values()) if (near(m, ally.p, 8)) this.reward(ally, m)
  }
  cast(t, i) {
    if (!Number.isInteger(i) || i < 0 || i > 7 || t.cd[i] > this.now) return
    if (i >= 5) return castSkill(this, t, i)
    const p = t.p,
      s = stats(p),
      magic = p.skills[2]
    const cost = [0, 12, 20, 0, 0][i]
    if (cost > p.mp) return this.note(t, 'Brakuje many. Użyj mikstury [4].')
    if (i === 0 || i === 1) {
      const bow = !i && p.spec === 2
      const targets = this.targets(p, i || bow ? 6 : 1)
      const target = targets[0]
      if (!target) {
        if (i) this.note(t, 'Brak celu w zasięgu 6 pól.')
        return
      }
      p.mp -= cost
      this.effect(p, i ? 'bolt' : bow ? 'arrow' : 'slash', '', target)
      for (const m of i ? targets.filter((m) => dist(m, target) <= 2) : [target]) {
        const damage = Math.round(s.atk * (i ? 1.65 : 1)) + Math.floor(Math.random() * 4) + (i ? 7 * magic : 0)
        this.hit(t, m, i ? damage * (1 + (s.fire ?? 0) / 100) : damage, !!i)
      }
    } else if (i === 2) {
      p.mp -= cost
      const amount = (55 + magic * 12 + 5 * p.level) * (hasPower(s, 'cure') ? 1.25 : 1) * (1 + (s.healing ?? 0) / 100)
      for (const ally of group(this, p)) heal(this, ally, amount)
    } else {
      const k = i === 3 ? 'hp' : 'mp',
        b = i === 3 ? 'red' : 'blue'
      if (!p[b]) return this.note(t, 'Brak mikstur. Odwiedź zielarkę.')
      if (p[k] === s[k]) return this.note(t, i === 3 ? 'Masz pełne zdrowie.' : 'Masz pełną manę.')
      p[b]--
      const h = Math.min(s[k] - p[k], Math.ceil(s[k] * (i === 3 ? 0.4 : 0.55)))
      p[k] += h
      this.effect(p, i === 3 ? 'heal' : 'mana', '+' + h)
    }
    t.cd[i] = this.now + cooldowns[i]
  }
  act(t, msg) {
    if (!msg || typeof msg !== 'object') return
    const { action: a, value: v } = msg,
      p = t.p
    if (a === 'move') {
      if (!Array.isArray(v) || ![-1, 0, 1].includes(v[0]) || ![-1, 0, 1].includes(v[1])) return
      t.move = v[0] || v[1] ? v : null
      t.until = this.now + 800
      this.step(t)
    }
    if (a === 'cast') this.cast(t, v)
    if (a === 'chat' && !(t.chat > this.now)) {
      const text = clean(v, 140)
      if (text)
        for (const peer of this.players.values()) peer.send({ type: 'chat', name: p.name, text, id: t.id })
      t.chat = this.now + 500
    }
    if (a === 'edit' && v) {
      const name = clean(v.name, 14)
      if (!/^[\p{L}\p{N} -]{2,14}$/u.test(name)) return this.note(t, 'Wpisz 2–14 liter lub cyfr.')
      if ([...this.players.values()].some((u) => u !== t && u.p.name.toLowerCase() === name.toLowerCase()))
        return this.note(t, 'Imię jest już zajęte.')
      p.name = name
      for (const [k, max] of [
        ['hair', 4],
        ['color', 5],
        ['skin', 3],
      ])
        if (Number.isInteger(v[k]) && v[k] >= 0 && v[k] < max) p[k] = v[k]
      this.note(t, 'Zapisano postać • ' + name)
    }
    if (a === 'talent' && p.points && [0, 1, 2].includes(v)) {
      p.skills[v]++
      p.points--
      if (v === 1) p.hp += healthTalent
      if (v === 2) p.mp += 15
      this.effect(p, 'level', 'Talent +1')
    }
    if (a === 'track') {
      if (v === null || (Number.isInteger(v) && jobs[v] && p.jobs[v] >= 0)) p.track = v
      return
    }
    if (a === 'train') {
      if (!canTrain(p, v)) return
      const old = stats(p)
      p.tree[v]++
      const current = stats(p)
      p.hp += current.hp - old.hp
      p.mp += current.mp - old.mp
      this.effect(p, 'level', 'Talent klasy +1')
      return
    }
    if (a === 'resetTalents') {
      if (!safe(p.z, p.x, p.y)) return this.note(t, 'Wróć do osady, żeby odzyskać punkty.')
      if (!p.skills.some(Boolean) && !p.tree.some(Boolean)) return
      if (p.gold < resetPrice) return this.note(t, 'Brakuje złota.')
      p.gold -= resetPrice
      p.points += p.skills.reduce((sum, n) => sum + n, 0)
      p.skills.fill(0)
      p.tree = emptyTree()
      clampResources(p)
      this.note(t, 'Odzyskano punkty talentów i klasy.')
      return
    }
    if (a === 'spec') {
      if (p.level < specLevel || !Number.isInteger(v) || !specs[v] || v === p.spec) return
      if (p.spec !== null) {
        if (!safe(p.z, p.x, p.y)) return this.note(t, 'Zmień specjalizację w osadzie.')
        if (p.gold < retrain) return this.note(t, 'Brakuje złota.')
        p.gold -= retrain
        t.cd.fill(0, 5)
        for (const key of Object.keys(statuses)) delete t[key]
        delete t.trap
      }
      p.spec = v
      p.tree = emptyTree()
      clampResources(p)
      this.note(t, specs[v].name + ' • Nowe umiejętności [5] [6] [7]')
    }
    if (a === 'equip' && p.items.includes(v)) {
      p.equip = p.equip.filter((id) => gear[id][1] !== gear[v][1])
      p.equip.push(v)
      clampResources(p)
    }
    if (a === 'home' || a === 'join') {
      if (t.lastHit + 5000 > this.now) return this.note(t, 'Odczekaj 5 s od ostatniego trafienia.')
      if (a === 'home') this.home(t)
      else {
        const other = this.players.get(v)?.p
        if (!other) return
        Object.assign(p, { x: other.x, y: other.y, z: other.z })
        if (p.z) {
          const wasReady = questProgress(p)?.ready
          unique(p.visited, p.z)
          this.checkQuest(t, wasReady)
        }
        for (const [x, y] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          if (walk(p.z, p.x + x, p.y + y)) {
            p.x += x
            p.y += y
            break
          }
        }
      }
      t.move = null
    }
    if (!['use', 'buy', 'quest', 'accept', 'claim', 'sell', 'upgrade'].includes(a)) return
    const o = nearby(p)
    if (!o) return
    const wasReady = questProgress(p)?.ready
    if (o.type === 'npc') {
      const { id, role } = o.data
      if (a === 'use') {
        for (const title of record(p, null, id)) this.note(t, title + ' • Wróć po nagrodę.')
      }
      if (a === 'accept' || a === 'claim') {
        if (!Number.isInteger(v) || jobs[v]?.npc !== id) return
        const job = jobs[v]
        const { state } = progress(p, job)
        if (a === 'accept' && state === 'available') {
          p.jobs[v] = 0
          p.track = v
          this.note(t, 'Śledzisz • ' + job.title + ' [J]')
        }
        if (a === 'claim' && state === 'ready') {
          p.jobs[v] = -1
          if (p.track === v) p.track = null
          p.gold += job.gold
          p.xp += job.gold
          this.advance(t)
          this.note(t, job.title + ' • +' + job.gold + ' złota i +' + job.gold + ' PD')
        }
        return
      }
      if (a === 'sell' || a === 'upgrade') {
        if (!Number.isInteger(v) || !p.items.includes(v)) return
        const level = p.upgrades[v] ?? 0
        if (a === 'sell') {
          if (!['kowal', 'zielarka'].includes(role) || !sellable(p, v)) return
          const price = sellPrice(gear[v], level)
          p.gold += price
          p.items.splice(p.items.indexOf(v), 1)
          delete p.upgrades[v]
          delete p.bonuses[v]
          this.note(t, 'Sprzedano • ' + gear[v][0] + ' • +' + price + ' złota')
        } else {
          if (role !== 'kowal' || level >= maxUpgrade) return
          const price = upgradePrice(gear[v], level)
          if (p.gold < price) return this.note(t, 'Brakuje złota.')
          p.gold -= price
          p.upgrades[v] = level + 1
          this.note(t, gear[v][0] + ' • Ulepszono do +' + (level + 1))
        }
        return
      }
      if (a === 'use' && o.data.id === 0 && p.quest === -1) {
        p.quest = 0
        this.note(t, 'Nowe zadanie • ' + quests[p.quest].title)
      }
      if (a === 'use' && o.data.name === 'Olek' && p.quest === 0 && !p.metFisher) {
        p.metFisher = true
        this.note(t, 'Olek potwierdza, że szlak za mostem jest zagrożony.')
        this.checkQuest(t, wasReady)
      }
      if (a === 'quest' && !o.data.id && wasReady) {
        const q = quests[p.quest++]
        p.hunt = 0
        p.gold += q.gold
        p.red += 2
        this.note(t, q.title + ' • +' + q.gold + ' złota, +2 mikstury zdrowia')
        this.effect(p, 'loot', '+' + q.gold + ' złota')
      }
      if (a === 'buy') {
        const potion = o.data.role === 'zielarka'
        const offer = potion
          ? [
              ['red', 5],
              ['blue', 5],
            ]
          : o.data.role === 'kowal'
            ? shop
            : []
        if (!Number.isInteger(v) || !offer[v]) return
        const [id, price] = offer[v]
        if (p.gold < price) return this.note(t, 'Brakuje złota.')
        if (!potion && p.items.includes(id)) return this.note(t, 'Masz już ten przedmiot.')
        p.gold -= price
        if (potion) {
          p[id]++
          this.note(t, 'Kupiono miksturę.')
        } else this.item(t, id)
      }
    } else if (a === 'use') {
      if (o.type === 'gate') {
        p.z = o.data.z
        p.x = p.y = 0
        unique(p.visited, p.z)
        this.note(t, o.data.name + ' • ' + o.data.clue)
      }
      if (o.type === 'exit') {
        const g = gates[p.z - 1]
        p.z = 0
        p.x = g.x
        p.y = g.y
      }
      if (o.type === 'chest') {
        if (p.chests.includes(o.data)) return this.note(t, 'Ta skrzynia jest już pusta.')
        p.chests.push(o.data)
        this.item(t, o.data)
        p.gold += 20
      }
      if (o.type === 'fountain') {
        p.hp = stats(p).hp
        p.mp = stats(p).mp
        this.effect(p, 'heal', 'Odnowa')
      }
      this.checkQuest(t, wasReady)
    }
  }
  step(t) {
    if (t.root > this.now || !t.move || this.now < t.next || this.now > t.until) return
    const [dx, dy, fast] = t.move,
      p = t.p
    p.dir = dy > 0 ? 0 : dy < 0 ? 3 : dx < 0 ? 1 : 2
    if (
      walk(p.z, p.x + dx, p.y + dy) &&
      (!dx || !dy || walk(p.z, p.x + dx, p.y) || walk(p.z, p.x, p.y + dy))
    ) {
      p.x += dx
      p.y += dy
    } else if (dx && walk(p.z, p.x + dx, p.y)) p.x += dx
    else if (dy && walk(p.z, p.x, p.y + dy)) p.y += dy
    const s = stats(p)
    const speed = (hasPower(s, 'haste') ? 1.15 : 1) + (s.speed ?? 0) / 100
    // Keep fractional steps between ticks so small speed bonuses also affect running.
    const interval = (fast ? 125 : 180) * (dx && dy ? 1.4 : 1) * (t.slow > this.now ? 2 : 1)
    t.next = (speed > 1 && this.now - t.next < 50 ? t.next : this.now) + interval / speed
  }
  occupiedTiles() {
    const occupied = new Set()
    for (const m of this.monsters.values()) if (m.hp > 0) occupied.add(tileId(m.z, m.x, m.y))
    for (const { p } of this.players.values()) occupied.add(tileId(p.z, p.x, p.y))
    return occupied
  }
  wake(p, occupied = this.occupiedTiles()) {
    const z = p.z,
      size = z ? 14 : 7
    for (let i = Math.round(p.x / size) - 2; i <= Math.round(p.x / size) + 2; i++)
      for (let j = Math.round(p.y / size) - 2; j <= Math.round(p.y / size) + 2; j++) {
        const boss = z && i === -3 && j === -3
        if (z && ((!i && !j) || Math.abs(i) > 3 || Math.abs(j) > 3)) continue
        const id = [z, i, j].join(':'),
          old = this.monsters.get(id)
        if (old && (!old.respawn || old.respawn > this.now)) continue
        let x = i * size,
          y = j * size
        if (!z) {
          x += Math.floor(hash(i, j, 55) * 5) - 2
          y += Math.floor(hash(i, j, 77) * 5) - 2
          if (!walk(0, x, y) || Math.hypot(x, y) < 12) continue
        }
        const tile = tileId(z, x, y)
        if (occupied.has(tile)) continue
        occupied.add(tile)
        const rank = tier(z, x, y),
          level = rank + p.level - 1
        const type = boss
          ? bosses[z - 1].type
          : z
            ? gates[z - 1].sewer
              ? hash(i, j, z) < 0.28
                ? 0
                : 3
              : 1 + ((z + Math.abs(i + j)) % 6)
            : Math.floor(hash(i, j, 35) * 2) + [1, 1, 4, 0, 0, 1, 4, 2, 5][region(x, y)]
        const max = monsterHealth({ level, rank, type, boss }, 1)
        this.monsters.set(id, {
          id,
          x,
          y,
          z,
          sx: x,
          sy: y,
          rank,
          level,
          hp: max,
          max,
          type,
          boss: !!boss,
          name: boss ? bosses[z - 1].name : species[type].name,
          next: 0,
          attack: 0,
        })
      }
  }
  damage(t, amount) {
    const p = t.p
    if (t.wall > this.now) amount *= 0.5
    if (hasPower(stats(p), 'ward')) amount *= 0.85
    p.hp -= Math.ceil(amount)
    t.lastHit = this.now
    this.effect(p, 'hurt', '−' + Math.ceil(amount))
    if (p.hp <= 0 && t.rebirth > this.now) {
      delete t.rebirth
      p.hp = Math.ceil(stats(p).hp * 0.4)
      this.effect(p, 'heal', 'Odrodzenie!')
      return
    }
    if (p.hp <= 0) {
      this.home(t)
      this.note(t, 'Padasz w walce. Mira przywraca cię do życia w osadzie.')
    }
  }
  tick(now) {
    this.now = now
    for (const t of this.players.values()) {
      this.step(t)
      tickSkills(this, t)
      const p = t.p
      if (!(t.regen > now)) {
        const s = stats(p),
          rest = safe(p.z, p.x, p.y)
        p.mp = Math.min(s.mp, p.mp + (rest ? 6 : 2) + (s.regen ?? 0) + (hasPower(s, 'flow') ? 2 : 0))
        if (rest || t.lastHit + 4000 < now) p.hp = Math.min(s.hp, p.hp + (rest ? 20 : 4))
        t.regen = now + 1000
      }
    }
    const occupied = this.occupiedTiles()
    for (const t of this.players.values()) {
      if (t.wake > now) continue
      this.wake(t.p, occupied)
      t.wake = now + 800
    }
    for (const m of this.monsters.values()) {
      if (m.hp <= 0) {
        if (m.respawn <= now) this.monsters.delete(m.id)
        continue
      }
      if (m.owner && (m.expires <= now || !this.monsters.has(m.owner))) {
        this.monsters.delete(m.id)
        continue
      }
      if (m.burn?.next <= now) {
        const t = this.players.get(m.burn.source)
        if (t && near(t.p, m, 8)) this.hit(t, m, m.burn.amount, false, true)
        m.burn.next = now + 1000
        if (!--m.burn.ticks || !t) delete m.burn
        if (m.hp <= 0) continue
      }
      if (m.hatch > now) continue
      if (m.hatch) {
        m.name = m.z === 15 ? 'Widmo' : 'Pająk'
        delete m.hatch
        this.effect(m, 'mana', m.name)
      }
      if (m.zone) tickZone(this, m)
      if (m.next > now || m.stun > now) continue
      m.next = now + 400
      if (m.warning) {
        if (now < m.warning.at) continue
        if (m.boss) resolveAttack(this, m, occupied)
        else {
          for (const t of this.players.values()) {
            if (near(t.p, m.warning, 1) && !safe(t.p.z, t.p.x, t.p.y)) this.damage(t, 14 + 3 * m.level)
          }
          this.effect(m.warning, 'hurt', 'Wstrząs!')
        }
        m.warning = null
        m.attack = now + 850
        continue
      }
      let target,
        r = 7
      for (const t of this.players.values()) {
        if (!near(m, t.p, 8) || safe(t.p.z, t.p.x, t.p.y) || t.grace > now) continue
        if (m.tauntUntil > now && m.taunt === t.id) {
          target = t
          r = dist(m, t.p)
          break
        }
        if (dist(m, t.p) < r) {
          target = t
          r = dist(m, t.p)
        }
      }
      if (!target) {
        if (m.hp < m.max) m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * 0.035))
        moveMonster(m, { x: m.sx, y: m.sy }, 0, occupied)
        continue
      }
      const p = target.p
      this.scaleMonster(m)
      // Heavier creatures telegraph their strike. Both players can dodge it.
      if (m.boss && r <= 5 && !(m.special > now) && line(m, p)) {
        warn(m, p, now)
        continue
      }
      if (!m.owner && !m.boss && m.rank >= 4 && r <= 3 && !(m.special > now) && line(m, p)) {
        m.warning = { x: p.x, y: p.y, z: p.z, at: now + 1150 }
        m.special = now + 6500
        continue
      }
      if (r <= 1) {
        if (m.attack > now) continue
        const dmg = Math.max(
          2 + m.rank,
          5 + Math.ceil(m.level * 1.65) + m.rank + (m.boss ? 6 : 0) - stats(p).def,
        )
        this.damage(target, dmg)
        m.attack = now + 2000
      } else {
        moveMonster(m, p, 1, occupied)
      }
    }
  }
  broadcast() {
    const players = [...this.players.values()].map(({ id, p }) => {
      const { x, y, z, dir, name, hair, color, skin, hp, level } = p
      return { id, x, y, z, dir, name, hair, color, skin, hp, level, max: stats(p).hp }
    })
    for (const t of this.players.values()) {
      const mobs = []
      for (const m of this.monsters.values()) if (m.hp > 0 && near(m, t.p, 21)) {
        mobs.push(m.boss ? { ...m, phase: phase(m) } : m)
      }
      t.send({
        type: 'state',
        me: t.p,
        id: t.id,
        players,
        mobs,
        trap: t.trap,
        statuses: Object.keys(statuses).filter((k) => t[k] > this.now).map((k) => statuses[k]),
        cd: t.cd.map((at) => Math.max(0, at - this.now)),
      })
    }
  }
}
