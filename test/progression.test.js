import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, createPlayer } from '../game.js'
import { gates, npcs, gear, stats, nearby, surfaceChests, walk } from '../public/world.js'
import { jobs, progress, npcMark, mapGoals, species } from '../public/adventures.js'
import { specs, trophyId, retrain } from '../public/rpg.js'
import {
  classPoints, resetPrice, trees, trainedSkill, maxRank, upgradePrice, sellPrice, rollBonus,
} from '../public/progression.js'

function scene(p = createPlayer(0)) {
  const game = new Game()
  const t = game.join(p, () => {})
  const act = (action, value) => game.act(t, { action, value })
  const at = (x, y, z = 0) => Object.assign(p, { x, y, z })
  function visit(id) {
    const npc = npcs[id]
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      at(npc.x + dx, npc.y + dy)
      if (walk(0, p.x, p.y) && nearby(p)?.data === npc) return
    }
    assert.fail('Nie można podejść do ' + npc.name)
  }
  function defeat(type, z = 0, boss = false) {
    game.reward(t, { z, type, boss, rank: gates[z - 1]?.tier ?? 1, name: species[type].name })
  }
  return { game, t, p, act, at, visit, defeat }
}

test('28 zleceń od ośmiu mieszkańców można przyjąć, wykonać i rozliczyć dokładnie raz', () => {
  assert.equal(jobs.length, 28)
  assert.equal(new Set(jobs.map((j) => j.npc)).size, npcs.length)
  for (const job of jobs) {
    const { p, act, at, visit, defeat } = scene()
    const { npc, target, total, kind, id } = job
    visit((npc + 1) % npcs.length)
    act('accept', id)
    act('track', id)
    assert.equal(p.track, null)
    visit(npc)
    act('accept', id)
    assert.equal(p.track, id)
    act('claim', id)
    assert.equal(p.gold, 0)
    assert.equal(progress(p, job).state, 'active')
    assert.ok(mapGoals(p, []).length, job.title)
    switch (kind) {
      case 'hunt':
        defeat((target + 1) % species.length)
        defeat(target, 1, true)
        assert.equal(p.jobs[id], 0)
        for (let n = 0; n < total; n++) defeat(target)
        break
      case 'clear':
        defeat(0)
        assert.equal(p.jobs[id], 0)
        for (let n = 0; n < total; n++) defeat(0, target)
        break
      case 'talk':
        visit(target)
        assert.ok(['◆', '?'].includes(npcMark(p, target)))
        act('use')
        break
      case 'chest':
        if (target >= 12) {
          const g = gates[target - 12]
          at(...g.treasure, g.z)
        } else {
          const [x, y] = surfaceChests.find(([, , k]) => k === target)
          at(x, y)
        }
        act('use')
        break
      case 'visit':
        for (const z of target) {
          const g = gates[z - 1]
          at(g.x, g.y)
          act('use')
          assert.equal(p.z, z)
        }
        break
      case 'boss':
        defeat(0, target, true)
        break
    }
    assert.equal(progress(p, job).state, 'ready', job.title)
    const gold = p.gold
    visit((npc + 1) % npcs.length)
    act('claim', id)
    assert.equal(p.gold, gold)
    visit(npc)
    assert.equal(npcMark(p, npc), '?')
    assert.equal(mapGoals(p, [])[0], npcs[npc])
    act('claim', id)
    act('accept', id)
    act('claim', id)
    assert.equal(progress(p, job).state, 'done')
    assert.equal(p.gold, gold + job.gold)
    assert.equal(p.track, null)
  }
})

test('Stare odkrycia zaliczają się od razu, polowania i rozmowy liczą się od przyjęcia', () => {
  const { p, visit, act, defeat } = scene()
  defeat(0)
  p.bosses = [1]
  visit(4)
  act('use')
  visit(0)
  act('accept', 2)
  assert.equal(progress(p, jobs[2]).state, 'ready')
  act('accept', 1)
  act('accept', 0)
  assert.equal(p.jobs[0], 0)
  assert.equal(p.jobs[1], 0)
  defeat(0)
  act('accept', 0)
  assert.equal(p.jobs[0], 1)
  act('track', 1)
  assert.equal(mapGoals(p, [])[0], npcs[4])
  act('track', null)
  assert.equal(mapGoals(p, [])[0], npcs[0])
  act('use')
  assert.equal(mapGoals(p, [])[0], npcs[3])
  assert.equal(p.quest, 0)
  assert.equal(p.hunt, 0)
})

test('Znaczniki prowadzą do skrzyni w podziemiu i z powrotem. Wypłata PD może dać poziom', () => {
  const { p, at, visit, act } = scene()
  visit(3)
  act('accept', 13)
  assert.equal(mapGoals(p, [])[0].z, 3)
  at(0, 0, 3)
  const chest = mapGoals(p, [])[0]
  assert.deepEqual([chest.x, chest.y], gates[2].treasure)
  at(chest.x, chest.y, 3)
  act('use')
  assert.equal(mapGoals(p, [])[0].name, 'Wyjście')
  visit(3)
  p.xp = 350
  act('claim', 13)
  assert.equal(p.level, 2)
  assert.equal(p.points, 1)
  p.jobs[12] = p.jobs[14] = -1
  assert.equal(npcMark(p, 3), '✓')
})

test('Bestiariusz podaje rzeczywiste siedliska i nie liczy bossów jako zwykłych potworów', () => {
  const { game, p, defeat } = scene()
  for (const [type, s] of species.entries()) {
    game.wake({ ...p, x: s.x, y: s.y })
    assert.ok([...game.monsters.values()].some((m) => m.type === type && m.x === s.x && m.y === s.y))
    defeat(type)
    defeat(type, 1, true)
    assert.equal(p.bestiary[type], 1)
  }
})

test('Sprzedaż i ulepszenia sprawdzają miejsce, własność, koszt, limit i ochronę unikatów', () => {
  const { game, p, t, act, visit } = scene()
  const id = trophyId(7, true)
  game.item(t, id)
  const bonus = p.bonuses[id]
  act('equip', id)
  const start = stats(p)
  p.gold = 10000
  act('upgrade', id)
  visit(0)
  act('upgrade', id)
  act('sell', id)
  assert.equal(p.gold, 10000)
  visit(1)
  act('upgrade', -1)
  act('upgrade', '0')
  act('upgrade', 11)
  assert.equal(p.gold, 10000)
  p.gold = 1
  act('upgrade', id)
  assert.equal(p.upgrades[id], undefined)
  p.gold = 10000
  for (let level = 0; level < 10; level++) {
    const before = p.gold
    act('upgrade', id)
    assert.equal(p.gold, before - upgradePrice(gear[id], level))
    assert.equal(stats(p).atk, start.atk + level + 1)
    assert.deepEqual(p.bonuses[id], bonus)
  }
  const gold = p.gold
  act('upgrade', id)
  assert.equal(p.gold, gold)
  assert.equal(p.upgrades[id], 10)
  act('equip', 0)
  p.chests.push(12)
  p.items.push(12)
  act('sell', 12)
  assert.equal(p.gold, gold)
  visit(0)
  act('sell', id)
  act('sell', id)
  assert.equal(p.gold, gold + sellPrice(gear[id], 10))
  assert.ok(!p.items.includes(id))
  assert.ok(p.trophies.includes(id))
  assert.equal(p.upgrades[id], undefined)
  assert.equal(p.bonuses[id], undefined)
})

test('Premie łupu zwiększają statystyki. Zmiana wyposażenia ogranicza PŻ i manę', () => {
  const { p, act } = scene()
  const base = stats(p)
  const id = 27
  p.items.push(id)
  for (const [i, stat] of ['atk', 'def', 'hp', 'mp'].entries()) {
    const rolls = [i / 4, 0.99]
    const bonus = rollBonus(4, () => rolls.shift())
    assert.equal(bonus.stat, stat)
    p.bonuses[id] = bonus
    act('equip', id)
    assert.equal(stats(p)[stat], base[stat] + bonus.value)
    p.hp = stats(p).hp
    p.mp = stats(p).mp
    act('equip', 0)
    assert.equal(p.hp, base.hp)
    assert.equal(p.mp, base.mp)
  }
})

test('Każda z pięciu klas rozwija trzy gałęzie. Ranga pasywna wymaga odpowiedniej rangi aktywnej', () => {
  for (const [spec, data] of specs.entries()) {
    const { p, act } = scene()
    p.level = 13
    act('spec', spec)
    assert.equal(classPoints(p), 18)
    for (const [i, base] of data.skills.entries()) {
      const passive = trees[spec][i]
      const before = stats(p)[passive.stat] ?? 0
      for (let rank = 1; rank <= maxRank; rank++) {
        act('train', i + 3)
        assert.equal(p.tree[i + 3], rank - 1)
        act('train', i)
        act('train', i + 3)
        assert.equal(stats(p)[passive.stat], before + passive.value * rank)
        assert.equal(trainedSkill(p, i).cost, base.cost - rank)
        assert.equal(trainedSkill(p, i).seconds, base.seconds * (10 - rank) / 10)
      }
      act('train', i)
      assert.equal(p.tree[i], maxRank)
    }
    assert.equal(classPoints(p), 0)
  }
})

test('Koszt i czas odnowienia działają w walce, reset i zmiana klasy nie mnożą punktów', () => {
  const { game, t, p, act } = scene()
  act('train', 0)
  p.level = 5
  p.points = 4
  p.gold = resetPrice + retrain
  act('spec', 1)
  for (const value of [-1, 6, 2.5, '0', null]) act('train', value)
  assert.equal(classPoints(p), 2)
  act('talent', 1)
  act('train', 1)
  act('train', 4)
  act('train', 2)
  assert.equal(p.tree[2], 0)
  const mp = p.mp
  game.cast(t, 6)
  assert.equal(p.mp, mp - 11)
  assert.equal(t.cd[6], 13500)
  p.x = 15
  act('resetTalents')
  assert.equal(classPoints(p), 0)
  p.x = 0
  p.gold = resetPrice - 1
  act('resetTalents')
  assert.equal(p.points, 3)
  p.gold = resetPrice + retrain
  act('resetTalents')
  act('resetTalents')
  assert.equal(p.points, 4)
  assert.equal(classPoints(p), 2)
  assert.equal(p.gold, retrain)
  act('train', 0)
  act('train', 3)
  act('spec', 0)
  assert.equal(p.gold, 0)
  assert.equal(classPoints(p), 2)
  assert.deepEqual(p.tree, [0, 0, 0, 0, 0, 0])
  assert.equal(p.spec, 0)
})

test('Mapa kampanii oznacza brakujące podziemia i wymaga ponownego zwycięstwa w Otchłani', () => {
  const { p, at } = scene()
  p.quest = 3
  p.visited = gates.slice(0, -1).map((g) => g.z)
  assert.deepEqual(mapGoals(p, []).map((g) => g.z), [15])
  p.visited.push(15)
  p.bosses = [...p.visited]
  p.chests = gates.map((g) => g.z + 11)
  assert.ok(mapGoals(p, []).every((g) => g.tier >= 5))
  p.quest = 4
  assert.deepEqual(mapGoals(p, []).map((g) => g.z), [15])
  at(0, 0, 15)
  assert.equal(mapGoals(p, [])[0].name, 'Strażnik')
  p.hunt = 1
  assert.equal(mapGoals(p, [])[0].name, 'Wyjście')
  at(0, 0)
  assert.equal(npcMark(p, 0), '?')
  assert.equal(mapGoals(p, [])[0], npcs[0])
})

test('Pasywne zdolności maga, łowcy, berserkera i kapłana modyfikują przebieg walki', () => {
  function combat(spec) {
    const s = scene()
    Object.assign(s.p, { level: 8, x: -40, y: -42, z: 1, spec, tree: [1, 1, 1, 1, 1, 1] })
    s.game.tick(5000)
    s.boss = [...s.game.monsters.values()].find((m) => m.boss)
    return s
  }
  const mage = combat(3)
  mage.game.cast(mage.t, 6)
  assert.equal(mage.boss.stun, 7400)
  mage.p.mp = 0
  mage.game.tick(6000)
  assert.equal(mage.p.mp, 3)
  const hunter = combat(2)
  hunter.p.x++
  hunter.game.hit(hunter.t, hunter.boss, 100)
  assert.equal(hunter.boss.max - hunter.boss.hp, 108)
  const berserker = combat(1)
  berserker.p.hp = 50
  berserker.game.hit(berserker.t, berserker.boss, 100)
  assert.equal(berserker.boss.max - berserker.boss.hp, 110)
  berserker.defeat(0)
  assert.equal(berserker.p.hp, 58)
  const priest = combat(4)
  priest.p.hp = 10
  priest.game.cast(priest.t, 2)
  assert.equal(priest.p.hp, 10 + Math.ceil(95 * 1.12))
})
