import { dist, walk } from './public/world.js'
import { bosses } from './public/rpg.js'

export function phase(m) {
  if (m.z === 15) return m.hp * 3 <= m.max ? 3 : m.hp * 3 <= 2 * m.max ? 2 : 1
  return m.z === 13 && m.hp * 2 <= m.max ? 2 : 1
}

// The same list of tiles drives both the telegraph and the server's hit test.
export function warn(m, p, now) {
  const { x, y, z } = p
  const dx = x - m.x, dy = y - m.y
  const horizontal = Math.abs(dx) >= Math.abs(dy)
  const facing = horizontal ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy)]
  const reach = dist(m, p)
  const turn = m.turn ?? 0
  m.turn = turn + 1
  const stage = phase(m)
  const tiles = []
  for (let i = -6; i <= 6; i++) {
    for (let j = -6; j <= 6; j++) {
      const a = i - dx, b = j - dy
      const r = Math.max(Math.abs(i), Math.abs(j))
      const d = Math.max(Math.abs(a), Math.abs(b))
      const forward = i * facing[0] + j * facing[1]
      const side = Math.abs(i * facing[1] - j * facing[0])
      let hit
      switch (z) {
        case 1: hit = d <= 1; break
        case 2:
          hit = forward >= 0 && (reach ? Math.abs(i * dy - j * dx) <= reach / 2 : !j)
          break
        case 3: hit = Math.abs(b) <= 1 || b === 4 || b === -4; break
        case 4: hit = d <= 1 || d === 4; break
        case 5: hit = d <= 1 || (a + 2 * b) % 5 === 0; break
        case 6: hit = Math.abs(a) === Math.abs(b); break
        case 7: hit = forward >= 0 && side <= 2 && forward <= 5; break
        case 8: hit = turn % 2 ? r <= 1 : r >= 2 && r <= 5; break
        case 9: hit = !a || !b; break
        case 10: hit = turn % 2 ? d === 2 || !d : d <= 1; break
        case 11: hit = d <= 1 || (d === 3 && (!a || !b)); break
        case 12: hit = (turn % 2 ? a : b) % 2 === 0; break
        case 13: hit = forward >= 0 && side <= forward + stage - 1; break
        case 14: hit = (turn % 2 ? a + b : a - b) % 3 === 0; break
        case 15: hit = stage === 1 ? !a || !b : stage === 2 ? d <= 1 || d === 4 : (a + b) % 2 === 0; break
      }
      if (hit && walk(z, m.x + i, m.y + j)) tiles.push([m.x + i, m.y + j])
    }
  }
  const linger = { 1: 3000, 3: 4000, 10: 2500, 11: 3000, 13: 3000, 14: 3000, 15: stage > 1 ? 3000 : 0 }
  m.warning = { x, y, z, tiles, stage, facing, linger: linger[z] || 0, at: now + 1150 }
  m.special = now + 7000 - (stage - 1) * 750
}

export function inArea(area, p) {
  return p.z === area.z && (area.tiles
    ? area.tiles.some(([x, y]) => p.x === x && p.y === y)
    : dist(area, p) <= 1)
}

function summon(game, m, type, name, occupied, count) {
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1]]) {
    const x = m.x + dx, y = m.y + dy, z = m.z
    const tile = z + ':' + x + ':' + y
    if (!walk(z, x, y) || occupied.has(tile)) continue
    const id = m.id + '/summon/' + count
    if (game.monsters.get(id)?.hp > 0) {
      if (!--count) break
      continue
    }
    const hp = Math.ceil(m.max * 0.065)
    game.monsters.set(id, {
      id, x, y, z, sx: x, sy: y, type, name, hp, max: hp, rank: m.rank, level: m.level,
      owner: m.id, expires: game.now + 14000, hatch: z === 11 || z === 15 ? game.now + 3500 : 0,
      next: game.now + 400, attack: 0,
    })
    occupied.add(tile)
    if (!--count) break
  }
}

export function resolveAttack(game, m, occupied) {
  const w = m.warning
  for (const t of game.players.values()) {
    if (!inArea(w, t.p)) continue
    if (m.z === 4) m.hp = Math.min(m.max, m.hp + Math.ceil(m.max * 0.06))
    if (m.z === 6) t.root = game.now + 2000
    if (m.z === 8) t.p.mp = Math.max(0, t.p.mp - 22)
    if (m.z === 14) t.venom = game.now + 6000
    if (m.z === 11) t.slow = game.now + 2000
    game.damage(t, 14 + 3 * m.level)
  }
  if (w.linger) m.zone = { tiles: w.tiles, z: m.z, stage: w.stage, until: game.now + w.linger, next: game.now + 1000 }
  if (m.z === 2 || m.z === 10) {
    const steps = dist(m, w)
    // Try to finish beyond the target, stopping before walls or the leash.
    let landing
    for (let i = 1; steps && i <= steps + 1; i++) {
      const x = m.x + Math.round((w.x - m.x) * i / steps)
      const y = m.y + Math.round((w.y - m.y) * i / steps)
      const tile = m.z + ':' + x + ':' + y
      if (!walk(m.z, x, y) || Math.max(Math.abs(x - m.sx), Math.abs(y - m.sy)) > 9) break
      if (!occupied.has(tile)) landing = { x, y, tile }
    }
    if (landing) {
      m.x = landing.x
      m.y = landing.y
      occupied.add(landing.tile)
    }
  }
  const adds = {
    1: [3, 'Szczur'], 2: [1, 'Wilczek'], 9: [6, 'Odbicie'], 11: [2, 'Jajo'],
    12: [4, 'Gwardzista'], 15: [6, 'Portal'],
  }
  if (adds[m.z] && (m.z !== 15 || w.stage === 2)) summon(game, m, ...adds[m.z], occupied, m.rank === 1 ? 1 : 2)
  game.effect(w, 'hurt', bosses[m.z - 1].attack)
}

export function tickZone(game, m) {
  const zone = m.zone
  if (game.now > zone.until) {
    delete m.zone
    return
  }
  if (game.now < zone.next) return
  zone.next = game.now + 1000
  for (const t of game.players.values()) {
    if (!inArea(zone, t.p)) continue
    if (m.z === 11) t.slow = game.now + 2000
    if (m.z === 15 && zone.stage === 3) t.slow = game.now + 1200
    if (m.z === 14) t.venom = game.now + 6000
    game.damage(t, 4 + m.rank)
  }
}
