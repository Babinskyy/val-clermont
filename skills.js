import { dist, stats, walk, safe } from './public/world.js'
import { trainedSkill } from './public/progression.js'
import { hasPower } from './public/rpg.js'

export const statuses = {
  rage: 'Furia', wall: 'Mur tarcz', bless: 'Błogosławieństwo', rebirth: 'Odrodzenie',
  aura: 'Aura', root: 'Korzenie', slow: 'Sieć', venom: 'Jad',
}

export function heal(game, t, amount) {
  const p = t.p
  const restored = Math.min(stats(p).hp - p.hp, Math.ceil(amount * (t.venom > game.now ? 0.5 : 1)))
  p.hp += restored
  if (restored) game.effect(p, 'heal', '+' + restored)
}

export function group(game, p) {
  return [...game.players.values()].filter((a) => a.p.z === p.z && dist(p, a.p) <= 5)
}

export function castSkill(game, t, i) {
  const p = t.p, now = game.now
  const skill = trainedSkill(p, i - 5)
  if (!skill) return
  const { cost, seconds, id } = skill
  if (p.mp < cost) return game.note(t, 'Brakuje many. Użyj mikstury [4].')
  const s = stats(p)
  const attack = { taunt: 5, charge: 5, whirl: 2, execute: 1, arrow: 8, volley: 7, meteor: 7, nova: 3 }
  if (id in attack) {
    const targets = game.targets(p, attack[id])
    const first = targets[0]
    if (!first) return game.note(t, 'Brak celu w zasięgu ' + attack[id] + ' pól.')
    if (id === 'charge') {
      if (t.root > now) return game.note(t, 'Korzenie uniemożliwiają szarżę.')
      const n = dist(first, p)
      if (n > 1) {
        p.x = Math.round(first.x + (p.x - first.x) / n)
        p.y = Math.round(first.y + (p.y - first.y) / n)
        t.move = null
      }
    }
    const limit = { charge: 1, execute: 1, arrow: 1, volley: 5 }[id] ?? Infinity
    const factor = { taunt: 1, charge: 2, whirl: 1.8, execute: first.hp < first.max * 0.3 ? 4.5 : 2,
      arrow: 2.2, volley: 1.5, meteor: 2.7, nova: 1.4 }[id]
    const magic = id === 'meteor' || id === 'nova' ? 8 * p.skills[2] : 0
    for (const m of targets.slice(0, limit)) {
      if (id === 'meteor' && dist(first, m) > 2) continue
      if (id === 'taunt') {
        m.taunt = t.id
        m.tauntUntil = now + 5000
      }
      if (id === 'charge' || id === 'nova') m.stun = now + (id === 'charge' ? 1000 : 2000 + (s.freeze ?? 0))
      game.effect(p, id === 'meteor' ? 'bolt' : id === 'nova' ? 'frost' : dist(m, p) > 2 ? 'arrow' : 'slash', '', m)
      const fire = id === 'meteor' ? 1 + (s.fire ?? 0) / 100 : 1
      game.hit(t, m, (Math.round(s.atk * factor) + magic) * fire)
    }
  } else if (id === 'blink') {
    const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][p.dir]
    if (!walk(p.z, p.x + dx, p.y + dy)) return game.note(t, 'Droga zablokowana.')
    game.effect(p, 'mana', '✦')
    for (let n = 0; n < 4 && walk(p.z, p.x + dx, p.y + dy); n++) {
      p.x += dx
      p.y += dy
    }
    t.root = 0
    t.move = null
  } else if (id === 'trap') {
    if (safe(p.z, p.x, p.y)) return game.note(t, 'Zastaw sidła poza osadą.')
    t.trap = { x: p.x, y: p.y, z: p.z, until: now + 12000 }
  } else if (id === 'wall' || id === 'bless') {
    for (const ally of group(game, p)) ally[id] = now + (id === 'wall' ? 5000 : 7000)
  } else {
    t[id] = now + { rage: 6000, rebirth: 10000, aura: 6000 }[id]
    if (id === 'aura') t.pulse = now
  }
  game.effect(p, 'mana', skill.name)
  p.mp -= cost
  t.cd[i] = now + seconds * 1000
}

export function tickSkills(game, t) {
  if (t.aura > game.now && t.pulse <= game.now) {
    const s = stats(t.p)
    const amount = (14 + 3 * t.p.skills[2]) * (hasPower(s, 'cure') ? 1.25 : 1) * (1 + (s.healing ?? 0) / 100)
    for (const ally of group(game, t.p)) heal(game, ally, amount)
    t.pulse = game.now + 1000
  }
  if (!t.trap) return
  if (t.trap.until <= game.now || t.p.z !== t.trap.z || dist(t.p, t.trap) > 7) {
    delete t.trap
    return
  }
  const m = game.targets(t.trap, 1)[0]
  if (!m) return
  m.stun = game.now + 2000
  game.effect(m, 'mana', 'Sidła')
  game.hit(t, m, stats(t.p).atk * 2)
  delete t.trap
}
