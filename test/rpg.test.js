import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createPlayer } from '../game.js'
import { dist, gates, gear, stats, walk } from '../public/world.js'
import { bosses, specs, retrain, rollLoot, dropId, trophyId } from '../public/rpg.js'
import { phase, inArea, warn } from '../bosses.js'

function encounter(z = 1, spec = null) {
  const game = new Game()
  const p = Object.assign(createPlayer(0), { level: 5, spec, z, x: -41, y: -42 })
  p.hp = stats(p).hp
  p.mp = stats(p).mp
  const t = game.join(p, () => {})
  game.tick(5000)
  const boss = [...game.monsters.values()].find((m) => m.boss)
  game.monsters.clear()
  game.monsters.set(boss.id, boss)
  t.wake = Infinity
  return { game, t, p, boss }
}

test('Każdy strażnik ostrzega, atakuje zaznaczone pola i zostawia swoje trofeum', () => {
  assert.equal(new Set(bosses.map((b) => b.name)).size, gates.length)
  assert.equal(new Set(bosses.map((b) => b.attack)).size, gates.length)
  for (const { z } of gates) {
    const { game, t, p, boss } = encounter(z)
    assert.equal(boss.name, bosses[z - 1].name)
    const w = boss.warning
    assert.ok(w.tiles.length)
    for (const [x, y] of w.tiles) assert.ok(walk(z, x, y))
    const hit = inArea(w, p)
    const before = p.hp
    game.tick(6200)
    assert.equal(p.hp < before, hit, boss.name)
    assert.equal(boss.warning, null)
    game.hit(t, boss, boss.max)
    assert.deepEqual(p.bosses, [z])
    assert.equal(p.kills, 1)
    assert.ok(p.items.some((id) => id === trophyId(z, false) || id === trophyId(z, true)))
    assert.equal(game.monsters.size, 1)
    assert.equal(boss.respawn, 96200)
  }
})

test('Unik, pozostająca trucizna, przywołania bez nagród i czasowe korzenie', () => {
  const { game, t, p, boss } = encounter()
  p.x += 2
  game.tick(6200)
  assert.equal(p.hp, stats(p).hp)
  const add = [...game.monsters.values()].find((m) => m.owner === boss.id)
  game.hit(t, add, add.hp)
  assert.equal(p.kills, 0)
  assert.deepEqual(p.items, [0, 1])
  p.x -= 2
  game.tick(7200)
  assert.ok(p.hp < stats(p).hp)
  game.tick(9300)
  assert.equal(boss.zone, undefined)
  const ent = encounter(6)
  ent.game.tick(6200)
  ent.game.act(ent.t, { action: 'move', value: [1, 0] })
  assert.equal(ent.p.x, -41)
  ent.game.tick(8300)
  ent.game.act(ent.t, { action: 'move', value: [1, 0] })
  assert.equal(ent.p.x, -40)
})

test('Blok kierunkowy, wykluwanie pająków i zmiany faz smoka oraz Malachara', () => {
  const { game, t, p, boss } = encounter(7)
  game.hit(t, boss, 50)
  assert.equal(boss.hp, boss.max)
  p.x -= 2
  game.hit(t, boss, 50)
  assert.equal(boss.hp, boss.max - 50)
  const spider = encounter(11)
  spider.game.tick(6200)
  const egg = [...spider.game.monsters.values()].find((m) => m.hatch)
  assert.equal(egg.name, 'Jajo')
  spider.game.tick(9800)
  assert.equal(egg.name, 'Pająk')
  for (const z of [13, 15]) {
    const { boss, p } = encounter(z)
    const patterns = new Set()
    for (const [i, fraction] of (z === 13 ? [1, 0.4] : [1, 0.5, 0.2]).entries()) {
      boss.hp = boss.max * fraction
      warn(boss, p, 1000)
      assert.equal(phase(boss), i + 1)
      patterns.add(JSON.stringify(boss.warning.tiles))
    }
    assert.equal(patterns.size, z === 13 ? 2 : 3)
  }
})

test('Losowanie pięciu rzadkości i wariantów trofeów, duplikaty oraz osiem miejsc wyposażenia', () => {
  const { game, t, p } = encounter()
  const m = { rank: 1 }
  assert.equal(rollLoot(m, () => 0.2), null)
  for (const [i, roll] of [0, 0.6, 0.8, 0.97, 0.999].entries()) {
    const values = [0.1, roll, 0.5]
    assert.equal(gear[rollLoot(m, () => values.shift())][4], i)
  }
  for (const z of gates.map((g) => g.z)) {
    assert.equal(rollLoot({ z, boss: true }, () => 0.19), trophyId(z, true))
    assert.equal(rollLoot({ z, boss: true }, () => 0.2), trophyId(z, false))
  }
  for (let slot = 0; slot < 8; slot++) {
    const id = dropId(slot, 3)
    game.item(t, id)
    game.act(t, { action: 'equip', value: id })
  }
  assert.equal(new Set(p.equip.map((id) => gear[id][1])).size, 8)
  assert.equal(p.equip.length, 8)
  assert.equal(stats(p).powers.filter((power) => power === 'drain').length, 1)
  game.item(t, dropId(0, 3))
  assert.equal(p.items.filter((id) => id === dropId(0, 3)).length, 1)
  assert.ok(p.gold > 0)
  game.act(t, { action: 'equip', value: dropId(0, 4) })
  assert.ok(!p.equip.includes(dropId(0, 4)))
})

test('Moce trofeów działają po założeniu. Podpalenie trafia cztery razy', () => {
  const { game, t, p, boss } = encounter()
  for (const z of [7, 13]) {
    const id = trophyId(z, true)
    game.item(t, id)
    game.act(t, { action: 'equip', value: id })
  }
  p.hp = 100
  game.cast(t, 1)
  assert.ok(p.hp > 100)
  const before = boss.hp, amount = boss.burn.amount
  boss.next = Infinity
  for (let i = 1; i <= 5; i++) game.tick(5000 + i * 1000)
  assert.equal(boss.hp, before - amount * 4)
  assert.equal(boss.burn, undefined)
})

test('Stary zapis, poziom 5, walidacja wyboru i płatna zmiana tylko w osadzie', () => {
  const game = new Game()
  const p = createPlayer(0)
  delete p.spec
  const t = game.join(p, () => {})
  const choose = (value) => game.act(t, { action: 'spec', value })
  choose(0)
  assert.equal(p.spec, null)
  game.cast(t, 5)
  assert.equal(p.mp, 60)
  p.level = 5
  for (const bad of [false, '1', 1.5, -1, 5]) choose(bad)
  assert.equal(p.spec, null)
  choose(0)
  choose(1)
  assert.equal(p.spec, 0)
  p.gold = retrain
  p.x = 15
  choose(1)
  assert.equal(p.spec, 0)
  game.home(t)
  choose(1)
  assert.equal(p.gold, 0)
  assert.equal(p.spec, 1)
})

test('Wszystkie 15 umiejętności wymaga many i odnowienia', () => {
  for (const [spec, data] of specs.entries()) {
    for (const [idx, skill] of data.skills.entries()) {
      const { game, t, p } = encounter(1, spec)
      const i = idx + 5
      p.mp = skill.cost - 1
      game.cast(t, i)
      assert.equal(t.cd[i], 0)
      p.mp = 80
      game.cast(t, i)
      game.cast(t, i)
      assert.equal(p.mp, 80 - skill.cost, skill.id)
      assert.equal(t.cd[i], 5000 + skill.seconds * 1000, skill.id)
    }
  }
})

test('Rycerz doskakuje i chroni, berserker wzmacnia egzekucję, łowca strzela i zastawia sidła', () => {
  const k = encounter(1, 0)
  k.p.x += 2
  k.game.cast(k.t, 5)
  assert.equal(k.boss.taunt, k.t.id)
  k.game.cast(k.t, 6)
  assert.equal(dist(k.boss, k.p), 1)
  k.game.cast(k.t, 7)
  k.game.damage(k.t, 20)
  assert.equal(k.p.hp, stats(k.p).hp - 10)
  const b = encounter(1, 1)
  b.boss.hp = 200
  b.game.cast(b.t, 6)
  b.game.cast(b.t, 7)
  assert.equal(b.boss.hp, 65)
  const h = encounter(1, 2)
  h.p.x += 2
  h.game.cast(h.t, 0)
  assert.ok(h.boss.hp < h.boss.max)
  h.p.x -= 2
  h.game.cast(h.t, 6)
  h.game.tick(5100)
  assert.equal(h.t.trap, undefined)
  assert.ok(h.boss.stun > h.game.now)
})

test('Mag mrozi i teleportuje się po dostępnej trasie, kapłan leczy i odradza się raz', () => {
  const m = encounter(1, 3)
  m.game.cast(m.t, 6)
  assert.ok(m.boss.stun > m.game.now)
  m.game.cast(m.t, 7)
  assert.ok(m.p.y > -42 && walk(m.p.z, m.p.x, m.p.y))
  const { game, t, p } = encounter(1, 4)
  p.hp = 10
  t.regen = Infinity
  game.cast(t, 7)
  game.tick(5100)
  assert.equal(p.hp, 24)
  game.cast(t, 5)
  game.damage(t, 999)
  assert.equal(p.z, 1)
  assert.equal(p.hp, Math.ceil(stats(p).hp * 0.4))
  game.damage(t, 999)
  assert.equal(p.z, 0)
})

test('Błogosławieństwo i mur tarcz obejmują tylko postacie do pięciu pól na tej samej mapie', () => {
  const { game, t, p, boss } = encounter(1, 4)
  const knight = game.join(createPlayer(1), () => {})
  const far = game.join(createPlayer(2), () => {})
  const surface = game.join(createPlayer(3), () => {})
  Object.assign(knight.p, { z: 1, x: p.x + 1, y: p.y, spec: 0, level: 5 })
  Object.assign(far.p, { z: 1, x: p.x + 7, y: p.y })
  Object.assign(surface.p, { x: p.x, y: p.y })
  game.cast(t, 6)
  game.cast(knight, 7)
  for (const other of [far, surface]) {
    assert.equal(other.wall, undefined)
    assert.equal(other.bless, undefined)
  }
  game.hit(knight, boss, 100)
  assert.equal(boss.hp, boss.max - 130)
  const hp = p.hp
  game.damage(t, 20)
  assert.equal(p.hp, hp - 10)
})

test('Unik przed Szarym Alfą nie zatrzymuje szarży, a trafienie syreny zabiera manę', () => {
  const { game, boss, p } = encounter(2)
  p.y++
  game.tick(6200)
  assert.equal(p.hp, stats(p).hp)
  assert.ok(boss.x > p.x)
  assert.ok(walk(2, boss.x, boss.y))
  const siren = encounter(8)
  siren.p.x++
  siren.game.tick(6200)
  assert.equal(siren.p.mp, stats(siren.p).mp - 22)
})

test('Zwykły łup i trofea mają kompletne wpisy w katalogu, stare identyfikatory są zachowane', () => {
  assert.equal(gear[0][0], 'Krótki miecz')
  assert.equal(gear[26][0], 'Relikt • Otchłań')
  assert.equal(gear.length, 27 + 8 * 5 + 2 * bosses.length)
  for (const item of gear) {
    assert.ok(item[0] && item[1] && item[2] > 0 && item[3])
    assert.ok(Number.isInteger(item[4]) && item[4] >= 0 && item[4] <= 4)
  }
})

test('W drugiej fazie Malachara można zniszczyć portal przed pojawieniem się widma', () => {
  const { game, boss, t, p } = encounter(15)
  boss.hp = boss.max / 2
  warn(boss, p, game.now)
  game.tick(6200)
  const portals = [...game.monsters.values()].filter((m) => m.name === 'Portal')
  assert.equal(portals.length, 2)
  game.hit(t, portals[0], portals[0].hp)
  game.tick(9800)
  assert.equal(portals[1].name, 'Widmo')
  assert.equal(game.monsters.size, 2)
  assert.equal(p.kills, 0)
})
