import { specs, specLevel, slotStat } from './rpg.js'

export const maxUpgrade = 10
export const upgradePrice = (item, level) => (10 + 3 * item[4]) * (level + 1)
export const sellPrice = (item, level) => 4 + 5 * item[4] + level * 4
export const sellable = (p, id) => p.items.includes(id) && !p.equip.includes(id) &&
  !p.chests.includes(id) && id >= 8
export const statNames = { atk: 'ataku', def: 'obrony', hp: 'PŻ', mp: 'many' }

export function rollBonus(rarity, random = Math.random) {
  const stat = Object.keys(statNames)[Math.floor(random() * 4)]
  const value = (1 + Math.floor(random() * (1 + rarity))) * ({ atk: 1, def: 1, hp: 6, mp: 3 })[stat]
  return { stat, value }
}

export function itemStats(p, id, item) {
  const values = { atk: 0, def: 0, hp: 0, mp: 0 }
  values[slotStat[item[1]]] = item[2] + (p.upgrades?.[id] ?? 0)
  const bonus = p.bonuses?.[id]
  if (bonus) values[bonus.stat] += bonus.value
  return values
}

export function itemLabel(p, id, item) {
  const upgrade = p.upgrades[id]
  return item[0] + (upgrade ? ' +' + upgrade : '')
}

export function itemDescription(p, id, item) {
  const bonus = p.bonuses[id]
  return '+' + (item[2] + (p.upgrades[id] ?? 0)) + ' ' + statNames[slotStat[item[1]]] +
    (bonus ? ' • premia +' + bonus.value + ' ' + statNames[bonus.stat] : '')
}

// Każda gałąź łączy umiejętność aktywną z powiązanym talentem pasywnym.
export const trees = [
  [
    ['Nieugięty', 'hp', 25, '+25 PŻ'],
    ['Ciężki oręż', 'atk', 3, '+3 ataku'],
    ['Płytowa zbroja', 'def', 2, '+2 obrony'],
  ],
  [
    ['Rzeźnik', 'atk', 4, '+4 ataku'],
    ['Zaciekłość', 'frenzy', 10, '+10% obrażeń poniżej połowy własnych PŻ'],
    ['Żądza krwi', 'onKill', 8, '+8 PŻ za pokonanego wroga'],
  ],
  [
    ['Pewne oko', 'ranged', 8, '+8% obrażeń z co najmniej 3 pól'],
    ['Leśny krok', 'speed', 5, '+5% szybkości ruchu'],
    ['Kołczan', 'mp', 16, '+16 many'],
  ],
  [
    ['Płomienie', 'fire', 10, '+10% obrażeń kuli ognia i meteoru'],
    ['Wieczna zima', 'freeze', 400, '+0,4 s zamrożenia novą'],
    ['Medytacja', 'regen', 1, '+1 many na sekundę'],
  ],
  [
    ['Wytrwałość', 'hp', 20, '+20 PŻ'],
    ['Święty oręż', 'atk', 3, '+3 ataku'],
    ['Opatrzność', 'healing', 12, '+12% mocy leczenia i aury'],
  ],
].map((branches) => branches.map(([name, stat, value, hint]) => ({ name, stat, value, hint })))

export const resetPrice = 100
export const maxRank = 3
export const emptyTree = () => [0, 0, 0, 0, 0, 0]
export function classPoints(p) {
  if (!specs[p.spec]) return 0
  return Math.min(6 * maxRank, Math.max(0, (p.level - specLevel + 1) * 2)) -
    p.tree.reduce((sum, rank) => sum + rank, 0)
}
export function canTrain(p, node) {
  return Number.isInteger(node) && node >= 0 && node < 6 && p.level >= specLevel &&
    classPoints(p) > 0 && p.tree[node] < maxRank && (node < 3 || p.tree[node - 3] > p.tree[node])
}

export function trainedSkill(p, i) {
  const skill = specs[p.spec]?.skills[i]
  if (!skill) return
  const rank = p.tree[i]
  return { ...skill, cost: skill.cost - rank, seconds: Math.round(skill.seconds * (10 - rank)) / 10 }
}

export function applyPassives(p, stats) {
  trees[p.spec]?.forEach(({ stat, value }, i) => {
    const rank = p.tree?.[3 + i] ?? 0
    if (rank) stats[stat] = (stats[stat] ?? 0) + rank * value
  })
  return stats
}
