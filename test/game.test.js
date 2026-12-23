import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createPlayer } from '../game.js'
import { walk, object, key, gates, npcs, stats, nearby, dist, xpNeed } from '../public/world.js'

function flood(z) {
  const cells = new Set(['0,0']),
    q = [[0, 0]]
  for (const [x, y] of q) {
    for (const [i, j] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (!cells.has(key(i, j)) && walk(z, i, j)) {
        cells.add(key(i, j))
        q.push([i, j])
      }
    }
  }
  return cells
}
test('Osada, NPC, skarby i wszystkie komnaty są osiągalne pieszo', () => {
  const world = flood(0)
  for (let x = -14; x <= 14; x++) assert.ok(walk(0, x, 0), 'Droga przez plac powinna być wolna')
  assert.ok(world.size > 65000)
  const chests = new Set()
  for (const coord of world) {
    const [x, y] = coord.split(',').map(Number),
      obj = object(0, x, y)
    if (obj?.type === 'chest') chests.add(obj.data)
  }
  assert.equal(chests.size, 6)
  for (const n of npcs)
    assert.ok(
      [...world].some((k) => {
        const [x, y] = k.split(',').map(Number)
        return Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= 1 && nearby({ x, y, z: 0 })?.data === n
      }),
      n.name,
    )
  for (const { z, x, y } of gates) {
    assert.ok(world.has(key(x, y)))
    const floor = flood(z)
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) assert.ok(floor.has(key(i * 14, j * 14)))
    assert.equal(object(z, ...gates[z - 1].treasure).type, 'chest')
    assert.equal(nearby({ x: 0, y: 0, z }).type, 'exit')
  }
})
function setup() {
  const game = new Game()
  const a = game.join(createPlayer(0), () => {}),
    b = game.join(createPlayer(1), () => {})
  game.tick(5000)
  return { game, a, b }
}
test('Ruch ma limit szybkości, nie można przejść przez NPC ani podać pozycji', () => {
  const { game, a } = setup()
  a.p.y = 1
  for (let i = 0; i < 20; i++) game.act(a, { action: 'move', value: [1, 0] })
  assert.equal(a.p.x, 1)
  game.tick(5200)
  game.tick(5400)
  assert.equal(a.p.x, 2)
  game.act(a, { action: 'move', value: [300, 500] })
  game.tick(5600)
  assert.equal(a.p.x, 2)
  assert.equal(nearby(a.p).data.name, 'Mira')
})
test('Walka, wspólne PD, łup, talent oraz leczenie w zasięgu', () => {
  const { game, a, b } = setup()
  const m = [...game.monsters.values()].find((m) => m.x === 12)
  assert.ok(m)
  Object.assign(a.p, { x: m.x - 1, y: m.y, xp: xpNeed(1) - 1, kills: 2 })
  Object.assign(b.p, { x: m.x - 2, y: m.y })
  game.act(a, { action: 'cast', value: 0 })
  const hp = m.hp
  assert.ok(hp < m.max)
  game.act(a, { action: 'cast', value: 0 })
  assert.equal(m.hp, hp)
  m.hp = 10
  game.act(a, { action: 'cast', value: 1 })
  assert.ok(m.hp <= 0)
  assert.equal(a.p.level, 2)
  assert.equal(a.p.points, 1)
  assert.ok(a.p.items.includes(8))
  assert.equal(b.p.kills, 1)
  assert.ok(b.p.xp > 0)
  const base = stats(a.p).atk
  for (let i = 0; i < 2; i++) game.act(a, { action: 'talent', value: 0 })
  assert.equal(stats(a.p).atk, base + 4)
  a.p.hp = b.p.hp = 10
  game.act(a, { action: 'cast', value: 2 })
  assert.ok(b.p.hp > 10 && a.p.hp > 10)
  assert.equal(a.p.mp, 45)
  game.act(a, { action: 'cast', value: 4 })
  assert.equal(a.p.mp, 65)
  assert.equal(a.p.blue, 2)
})
test('Skrzynię każdy otwiera raz, można zmienić broń i wrócić na powierzchnię', () => {
  const { game, a, b } = setup()
  for (const t of [a, b]) {
    Object.assign(t.p, { x: 0, y: 7 })
    game.act(t, { action: 'use' })
    assert.equal(t.p.z, 1)
    Object.assign(t.p, { x: 42, y: 42 })
    game.act(t, { action: 'use' })
    game.act(t, { action: 'use' })
    assert.equal(t.p.gold, 20)
    assert.ok(t.p.items.includes(12))
    game.act(t, { action: 'equip', value: 12 })
    assert.ok(t.p.equip.includes(12))
    Object.assign(t.p, { x: 0, y: 0 })
    game.act(t, { action: 'use' })
    assert.equal(t.p.z, 0)
    assert.deepEqual([t.p.x, t.p.y], [-2, 7])
  }
})
test('Nagrody, zakupy i wyposażenie weryfikuje serwer', () => {
  const { game, a } = setup()
  Object.assign(a.p, { quest: 0, hunt: 20, surface: 14, sewer: 6, metFisher: true })
  game.act(a, { action: 'quest' })
  assert.equal(a.p.gold, 0)
  a.p.x = 2
  game.act(a, { action: 'quest' })
  game.act(a, { action: 'quest' })
  assert.equal(a.p.gold, 45)
  game.act(a, { action: 'buy', value: 0 })
  assert.equal(a.p.gold, 40)
  assert.equal(a.p.red, 8)
  game.act(a, { action: 'equip', value: 10 })
  assert.deepEqual(a.p.equip, [0, 1])
  game.act(a, { action: 'edit', value: { name: '<b>', hp: 500 } })
  assert.equal(a.p.hp, stats(a.p).hp)
  assert.ok(!a.p.name.includes('<'))
})
test('Skalowanie, sygnalizowany cios i unik drugiej osoby', () => {
  const { game, a, b } = setup()
  for (const t of [a, b]) {
    Object.assign(t.p, { z: 1, x: -41, y: -42, level: 8 })
    t.p.hp = stats(t.p).hp
  }
  game.tick(6200)
  const m = [...game.monsters.values()].find((m) => m.boss)
  assert.ok(m.level > m.rank)
  assert.equal(dist(m.warning, a.p), 0)
  b.p.x += 2
  game.tick(7400)
  assert.ok(a.p.hp < stats(a.p).hp)
  assert.equal(b.p.hp, stats(b.p).hp)
  game.damage(a, 500)
  assert.deepEqual([a.p.x, a.p.y, a.p.z], [0, 0, 0])
  assert.equal(a.p.hp, stats(a.p).hp)
})
