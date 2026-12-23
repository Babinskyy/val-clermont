import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPlayer, Game } from '../game.js'
import { xpNeed, stats, questProgress } from '../public/world.js'

function encounter(size, fire) {
  const game = new Game()
  const players = Array.from({ length: size }, (_, i) => game.join(createPlayer(i), () => {}))
  game.tick(5000)
  const slime = game.monsters.get('0:2:0')
  assert.equal(slime.name, 'Szlam')
  for (const [i, t] of players.entries()) {
    Object.assign(t.p, { x: slime.x - 1, y: slime.y - i })
  }
  for (let ms = 0; ms <= 20000; ms += 50) {
    for (const t of players) {
      if (ms % 100 === 0) game.cast(t, 0)
      if (fire && ms % 5000 === 0) game.cast(t, 1)
      if (slime.hp <= 0) {
        for (const { p } of players) {
          assert.equal(p.kills, 1)
          assert.equal(p.xp, 15)
        }
        assert.ok(players[0].p.hp < stats(players[0].p).hp)
        return { ms, hp: slime.max }
      }
    }
    game.tick(5050 + ms)
  }
  assert.fail('Szlam pozostał przy życiu')
}

test('Pierwsze starcie trwa kilka tur także w duecie i z magią', () => {
  for (const size of [1, 2]) {
    const sword = encounter(size, false)
    const mixed = encounter(size, true)
    assert.equal(sword.hp, size === 1 ? 156 : 250)
    assert.equal(sword.hp, mixed.hp)
    assert.ok(sword.ms >= (size === 1 ? 14000 : 11200))
    assert.ok(mixed.ms >= (size === 1 ? 9800 : 7000))
    assert.ok(mixed.ms < sword.ms)
  }
})

test('Pierwszy awans po 24 szlamach, kolejne poziomy wymagają coraz więcej PD', () => {
  const game = new Game()
  const t = game.join(createPlayer(0), () => {})
  const slime = { name: 'Szlam', rank: 1, z: 0 }
  for (let i = 0; i < 23; i++) game.reward(t, slime)
  assert.equal(t.p.level, 1)
  assert.equal(t.p.points, 0)
  game.reward(t, slime)
  assert.equal(t.p.level, 2)
  assert.equal(t.p.points, 1)
  assert.equal(t.p.xp, 0)
  assert.ok(xpNeed(2) > xpNeed(1))
  assert.ok(xpNeed(10) > xpNeed(9))
  game.reward(t, slime)
  assert.equal(t.p.xp, 15)
})

test('Zmiana liczby graczy nie odnawia zdrowia rannego potwora', () => {
  const game = new Game()
  const a = game.join(createPlayer(0), () => {})
  game.tick(5000)
  const slime = game.monsters.get('0:2:0')
  Object.assign(a.p, { x: 11, y: 1 })
  game.cast(a, 1)
  const wounded = slime.hp
  const b = game.join(createPlayer(1), () => {})
  Object.assign(b.p, { x: 11, y: 0, level: 4 })
  game.tick(5500)
  assert.equal(slime.hp, wounded)
  assert.equal(slime.max, 156)
  game.cast(b, 0)
  assert.ok(slime.hp < wounded)
})

test('Pierwsze łowy liczą cele dopiero od pierwszej rozmowy z Mirą', () => {
  const game = new Game()
  const p = createPlayer(0)
  const t = game.join(p, () => {})
  const progress = () => questProgress(p).goals.map((goal) => goal.done)
  assert.equal(questProgress(p), null)
  p.x = 20
  game.act(t, { action: 'use' })
  for (const z of [0, 1]) game.reward(t, { name: 'Wróg', z, rank: 1 })
  assert.equal(questProgress(p), null)
  p.x = 2
  game.act(t, { action: 'quest' })
  assert.equal(questProgress(p), null)
  game.act(t, { action: 'use' })
  assert.deepEqual(progress(), [0, 0, 0, 0])
  for (const z of [0, 1]) game.reward(t, { name: 'Wróg', z, rank: 1 })
  game.act(t, { action: 'use' })
  assert.equal(p.kills, 4)
  assert.deepEqual(progress(), [2, 1, 1, 0])
})

test('Mira wymaga wypraw, zalicza jednorazowe odkrycia i nie przenosi zabójstw między zadaniami', () => {
  const game = new Game()
  const notes = []
  const t = game.join(createPlayer(0), (m) => {
    if (m.type === 'note') notes.push(m.text)
  })
  const p = t.p
  function defeat(z, n, rank = 1, boss = false) {
    for (let i = 0; i < n; i++) game.reward(t, { name: 'Wróg', z, rank, boss })
  }
  function claim(expected) {
    Object.assign(p, { x: 2, y: 0, z: 0 })
    game.act(t, { action: 'quest' })
    assert.equal(p.quest, expected)
  }
  p.x = 2
  game.act(t, { action: 'use' })
  defeat(0, 5)
  claim(0)
  defeat(0, 15)
  claim(0)
  defeat(1, 6)
  claim(0)
  Object.assign(p, { x: 20, y: 0 })
  game.act(t, { action: 'use' })
  assert.ok(questProgress(p).ready)
  defeat(0, 1)
  assert.equal(notes.filter((m) => m.includes('Nagroda czeka')).length, 1)
  claim(1)
  assert.equal(p.hunt, 0)
  defeat(2, 10)
  assert.equal(p.hunt, 0)
  p.visited = [1, 4]
  defeat(1, 24)
  claim(1)
  Object.assign(p, { z: 1, x: 42, y: 42 })
  game.act(t, { action: 'use' })
  claim(2)
  for (let z = 1; z <= 5; z++) defeat(z, 1, 1, true)
  claim(2)
  defeat(1, 31)
  claim(3)
  p.visited = Array.from({ length: 15 }, (_, i) => i + 1)
  p.chests = p.visited.map((z) => z + 11)
  defeat(0, 30, 4)
  claim(3)
  defeat(0, 30, 5)
  claim(4)
  p.bosses = [...p.visited]
  claim(4)
  defeat(15, 1, 9, true)
  claim(5)
  claim(5)
  assert.equal(questProgress(p), null)
})
