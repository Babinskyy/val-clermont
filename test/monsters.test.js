import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createPlayer } from '../game.js'
import { dist, safe, walk } from '../public/world.js'

function scene() {
  const game = new Game()
  const t = game.join(createPlayer(0), () => {})
  game.tick(5000)
  const slime = game.monsters.get('0:2:0')
  game.monsters.clear()
  t.wake = Infinity
  function add(id, x, y, z = 0) {
    const m = { ...slime, id, x, y, z, sx: x, sy: y }
    game.monsters.set(id, m)
    return m
  }
  function advance() {
    const before = new Map([...game.monsters.values()].map((m) => [m.id, { x: m.x, y: m.y }]))
    game.tick(game.now + 400)
    const tiles = new Set()
    for (const m of game.monsters.values()) {
      if (m.hp <= 0) continue
      const tile = [m.z, m.x, m.y].join(':')
      assert.ok(!tiles.has(tile), 'Dwa potwory na polu ' + tile)
      tiles.add(tile)
      assert.ok(walk(m.z, m.x, m.y))
      assert.ok(!safe(m.z, m.x, m.y))
      if (before.has(m.id)) assert.ok(dist(m, before.get(m.id)) <= 1, 'Teleportacja ' + m.id)
    }
  }
  return { game, t, add, advance }
}

test('Pościg na moście zajmuje osobne pola, a po wejściu gracza do osady cała grupa wraca pieszo', () => {
  const { game, t, add, advance } = scene()
  Object.assign(t.p, { x: 10, y: 0 })
  const group = [add('a', 13, 0), add('b', 14, 0), add('c', 15, 0)]
  for (let i = 0; i < 8; i++) advance()
  for (const m of group) assert.equal(dist(m, t.p), 1)
  group[0].hp = 20
  t.p.x = 9
  const lastHit = t.lastHit
  advance()
  assert.ok(group[0].x > 11, 'Ranny przeciwnik od razu rozpoczyna powrót')
  assert.ok(group[0].hp < group[0].max)
  for (let i = 0; i < 10; i++) advance()
  assert.equal(t.lastHit, lastHit)
  for (const m of group) {
    assert.equal(game.monsters.get(m.id), m)
    assert.deepEqual([m.x, m.y], [m.sx, m.sy])
  }
})

test('Powrót do legowiska omija rzekę i zajęte pola, zachowując tożsamość potwora', () => {
  const { t, add, advance, game } = scene()
  t.p.x = 9
  const m = add('wilk', 16, -4)
  Object.assign(m, { x: 10, y: 0 })
  add('blokada', 11, 0)
  for (let i = 0; i < 12; i++) {
    advance()
    assert.equal(game.monsters.get(m.id), m)
  }
  assert.deepEqual([m.x, m.y], [16, -4])
})

test('Odradzanie czeka na zwolnienie pola i uwzględnia poziom mapy', () => {
  const { game, t, add, advance } = scene()
  const id = '0:2:0'
  const dead = add(id, 12, 1)
  dead.hp = 0
  dead.respawn = game.now + 400
  const visitor = add('inny', 13, 1)
  visitor.x = 12
  add('pod ziemią', 12, 1, 1)
  t.wake = 0
  advance()
  assert.ok(!game.monsters.get(id)?.hp)
  assert.equal(visitor.x, 13)
  advance()
  advance()
  const spawned = game.monsters.get(id)
  assert.ok(spawned.hp > 0)
  assert.deepEqual([spawned.x, spawned.y, spawned.z], [12, 1, 0])
})

test('Potwór przerywa powrót, jeśli znów ma cel poza strefą ochronną', () => {
  const { t, add, advance } = scene()
  const m = add('wilk', 15, 0)
  m.x = 11
  t.p.x = 9
  advance()
  assert.equal(m.x, 12)
  t.p.x = 10
  advance()
  assert.equal(m.x, 11)
  advance()
  assert.ok(t.p.hp < 200)
})

test('Wejście jednej osoby do wioski nie przerywa walki z drugą', () => {
  const { game, t, add, advance } = scene()
  const other = game.join(createPlayer(1), () => {})
  other.grace = 0
  other.wake = Infinity
  const m = add('wilk', 16, 0)
  m.x = 11
  t.p.x = 10
  other.p.x = 14
  advance()
  const lastHit = t.lastHit
  t.p.x = 9
  for (let i = 0; i < 6; i++) advance()
  assert.equal(t.lastHit, lastHit)
  assert.ok(other.lastHit > lastHit)
  assert.equal(dist(m, other.p), 1)
  other.p.x = 8
  for (let i = 0; i < 4; i++) advance()
  assert.deepEqual([m.x, m.y], [16, 0])
})
