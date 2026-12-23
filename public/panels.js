import { gear, npcs, safe } from './world.js'
import { specs, powers, rarities, slotStat } from './rpg.js'
import { beast } from './art.js'
import { jobs, progress, objective, species } from './adventures.js'
import {
  itemLabel, itemDescription, sellable, sellPrice, upgradePrice, maxUpgrade, statNames,
  classPoints, trees, canTrain, trainedSkill, maxRank, resetPrice,
} from './progression.js'

const jobStatus = { available: 'Dostępne', active: 'W toku', ready: 'Odbierz', done: 'Ukończone' }
export function jobLabel(p, job) {
  const { count, state } = progress(p, job)
  return '<span>' + (p.track === job.id ? '◆ ' : '') + job.title + '<small>' +
    npcs[job.npc].name + ' • ' + jobStatus[state] + ' • ' + count + '/' + job.total + '</small></span>'
}

export function jobInfo(p, job) {
  const { state, count } = progress(p, job)
  const n = npcs[job.npc]
  return '<p>' + n.name + ' (' + n.x + ', ' + n.y + ')</p><article>' + job.story +
    '</article><b>' + objective(job) + '</b><p>' + count + ' / ' + job.total + ' • ' + jobStatus[state] +
    '</p><p>Nagroda • ' + job.gold + ' złota i ' + job.gold + ' PD</p>'
}

export function journalJobs(p) {
  const order = ['ready', 'active', 'available', 'done']
  const priority = (job) => job.id === p.track ? -1 : order.indexOf(progress(p, job).state)
  return [...jobs].sort((a, b) => priority(a) - priority(b))
}

export function monsterBook(p) {
  return '<p>Pokonane gatunki • ' + p.bestiary.filter(Boolean).length + ' / ' + species.length +
    '</p><p>Przywołane stworzenia nie dają łupu. Od zagrożenia 4 zwykłe potwory potrafią wywołać wstrząs.</p>' +
    species.map((m, i) => '<article><img alt="" src="' + beast(i, 0).toDataURL() + '"><b>' + m.name +
      '</b> • Pokonano ' + p.bestiary[i] + '<br>' + m.habitat + ' (' + m.x + ', ' + m.y + ')' +
      '<small>Wytrzymałość • ' + Math.round(m.toughness * 100) + '% zdrowia szlama na tym samym poziomie</small><p>' +
      m.hint + '</p></article>').join('')
}

export function tradeInfo(p, id, action) {
  const item = gear[id], level = p.upgrades[id] ?? 0
  const label = '<span class="r' + item[4] + '">' + itemLabel(p, id, item) + '<small>' + item[1] + ' • ' +
    rarities[item[4]] + ' łup • ' + itemDescription(p, id, item) + (item[5] ? '<br>' + powers[item[5]] : '') +
    '</small></span>'
  if (action === 'sell') {
    if (!sellable(p, id)) return null
    return { label, price: sellPrice(item, level), warning: 'Sprzedasz ten egzemplarz wraz z premią i ulepszeniami.' }
  }
  if (level >= maxUpgrade) return null
  return {
    label, price: upgradePrice(item, level),
    warning: 'Ulepszenie do +' + (level + 1) + ' daje +1 ' + statNames[slotStat[item[1]]] + '. Premia pozostaje bez zmian.',
  }
}

export function classTree(p, row, train) {
  const points = classPoints(p)
  const bars = (node) => '◆'.repeat(p.tree[node]) + '◇'.repeat(maxRank - p.tree[node])
  for (const [i, passive] of trees[p.spec].entries()) {
    const skill = trainedSkill(p, i)
    function add(node, name, hint, icon) {
      const ready = canTrain(p, node)
      const why = p.tree[node] === maxRank ? 'Maksymalna ranga' : !points ? 'Brak punktów' :
        !ready ? 'Najpierw rozwiń ' + skill.name : 'Rozwiń za 1 pkt'
      const label = '<span class="' + (node >= 3 ? 'branch' : '') + '">' + name + '<small>' +
        hint + '<br>' + why + '</small></span>'
      row(label, () => train(node, ready, why), icon, '<span class="' + (ready ? 'gain' : '') + '">' + bars(node) + '</span>')
    }
    add(i, '[' + (i + 5) + '] ' + skill.name, skill.cost + ' many • ' + skill.seconds + ' s', skill.icon)
    add(i + 3, '↳ ' + passive.name, 'Pasywny • ' + passive.hint + ' za rangę', 'star')
  }
}

export function resetHint(p) {
  if (!safe(p.z, p.x, p.y)) return 'Wróć do osady.'
  if (p.gold < resetPrice) return 'Brakuje ' + (resetPrice - p.gold) + ' złota.'
  if (!p.skills.some(Boolean) && !p.tree.some(Boolean)) return 'Nie wydano jeszcze punktów.'
  return ''
}

export function skillList(spec, p) {
  return spec.skills.map((base, i) => {
    const skill = specs[p.spec] === spec ? trainedSkill(p, i) : base
    return '<article><b><kbd>' + (i + 5) + '</kbd> ' + skill.name +
      '</b> · ' + skill.cost + ' many · ' + skill.seconds + ' s<br>' + skill.hint + '</article>'
  }).join('')
}
