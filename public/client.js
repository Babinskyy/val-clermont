import {
  gates, npcs, stats, gear, xpNeed, nearby, dist, safe, area, quests, questProgress,
  shop, tier, walk, healthTalent, cooldowns,
} from './world.js'
import { jobs, progress, objective, mapGoals, species } from './adventures.js'
import { jobLabel, jobInfo, journalJobs, monsterBook, tradeInfo, classTree, resetHint, skillList } from './panels.js'
import { itemStats, itemLabel, itemDescription, statNames, resetPrice, classPoints, trainedSkill } from './progression.js'
import { bosses, specs, powers, rarities, specLevel, retrain, trophyId, slotStat } from './rpg.js'
import { icon, person, guardian } from './art.js'
import { render, drawMap, resolvePoint, effect, npcLook, explore } from './render.js'

const $ = (s) => document.querySelector(s)
const hud = $('#hud'),
  modal = $('#modal'),
  overlay = $('#overlay'),
  chat = $('#chatinput')
const icons = {}
function src(name) {
  return (icons[name] ??= icon(name).toDataURL())
}
const img = (name) => '<img alt="" src="' + src(name) + '">'
for (const el of document.querySelectorAll('[data-icon]')) el.src = src(el.dataset.icon)
const controls = [
  [' ', 'Spacja', 'sword', 'Atak mieczem'],
  ['1', '1', 'bolt', 'Kula ognia • 12 many'],
  ['2', '2', 'heal', 'Leczenie drużyny • 20 many'],
  ['3', '3', 'red', 'Mikstura zdrowia'],
  ['4', '4', 'blue', 'Mikstura many'],
  ...[5, 6, 7].map((n) => [String(n), String(n), 'star', 'Specjalizacja']),
  ['c', 'C', 'hero', 'Postać'],
  ['i', 'I', 'bag', 'Ekwipunek'],
  ['j', 'J', 'book', 'Dziennik'],
  ['h', 'H', 'help', 'Pomoc'],
]
for (const [i, [key, label, pic, title]] of controls.entries()) {
  const b = document.createElement('button')
  b.className = 'slot'
  b.dataset.key = key
  b.setAttribute('aria-label', title)
  b.innerHTML = img(pic) + '<em hidden></em><kbd>' + label + '</kbd><b></b>'
  $(i < 8 ? '#bar' : '#menus').append(b)
}
const slots = [...document.querySelectorAll('#bar .slot')]
let ws,
  state,
  p,
  menu = '',
  index = 0,
  rows = [],
  draft,
  dialog,
  choice,
  jobId,
  tradeId,
  tradeAction,
  filter = 0,
  deadline = 0,
  noticeTimer,
  lastHUD = '',
  lastMap = '',
  lastPortrait = '',
  lastSeen = 0
let lan = []
let token = sessionStorage.getItem('guest') || localStorage.getItem('guest')
const held = new Set()
function send(action, value) {
  if (ws.readyState === 1) ws.send(JSON.stringify({ action, value }))
}
function note(text, name, important = false) {
  const line = document.createElement('div')
  if (name) {
    const who = document.createElement('strong')
    who.textContent = name + ' • '
    line.append(who)
  }
  if (important) {
    const strong = document.createElement('b')
    strong.textContent = text
    line.append(strong)
  } else line.append(text)
  const log = $('#messages')
  log.append(line)
  while (log.childElementCount > 5) log.firstElementChild.remove()
}
function toast(text) {
  clearTimeout(noticeTimer)
  $('#toast').textContent = text
  noticeTimer = setTimeout(() => ($('#toast').textContent = ''), 2500)
}
function connect(retry = 1400) {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play')
  ws.onopen = () => ws.send(JSON.stringify({ action: 'hello', token, resume: Boolean(p) }))
  ws.onclose = () => {
    $('#connection').hidden = false
    $('#connection').textContent = 'Przywracanie połączenia…'
    release()
    setTimeout(() => connect(Math.min(retry * 2, 15000)), retry)
  }
  ws.onmessage = ({ data }) => {
    const ev = JSON.parse(data)
    if (ev.type === 'welcome') {
      retry = 1400
      const primary = !token || token === localStorage.getItem('guest')
      lan = ev.lan
      if (p && token !== ev.token) {
        close()
        state = p = null
      }
      token = ev.token
      sessionStorage.setItem('guest', token)
      if (!ev.busy && primary) localStorage.setItem('guest', token)
      $('#connection').hidden = true
    } else if (ev.type === 'state') {
      if (!state) {
        hud.hidden = false
        note('Witaj w Val Clermont!', null, true)
        note('WASD • Ruch   ·   E • Rozmowa z Mirą')
        note('C • Zmień imię i wygląd   ·   H • Pomoc')
      }
      const changed = !p || p.z !== ev.me.z || p.x !== ev.me.x || p.y !== ev.me.y
      const refreshGear = menu === 'i' && (p.items.length !== ev.me.items.length || p.equip.join() !== ev.me.equip.join())
      const refreshMenu = menu && menu !== 'c' && p && (
        p.kills !== ev.me.kills || p.quest !== ev.me.quest || p.metFisher !== ev.me.metFisher ||
        p.gold !== ev.me.gold || p.track !== ev.me.track || p.points !== ev.me.points ||
        p.tree.join() !== ev.me.tree.join() || JSON.stringify(p.jobs) !== JSON.stringify(ev.me.jobs)
      )
      if (p && ev.me.hp < p.hp && menu && menu !== 'c' && ev.me.hp < stats(ev.me).hp) close()
      state = ev
      p = ev.me
      lastSeen = performance.now()
      if (changed) explore(p, token)
      if (changed && ['npc', 'offers', 'contract', 'trade', 'confirmTrade'].includes(menu)) close()
      update()
      if (menu && (refreshGear || refreshMenu || (deadline && performance.now() > deadline))) {
        deadline = 0
        show()
      }
    } else if (ev.type === 'note') {
      note(ev.text)
      if (!ev.text.includes('pokonany')) toast(ev.text)
      if (menu === 'npc' || menu === 'i' || menu === 't') deadline = performance.now() + 30
    } else if (ev.type === 'chat') {
      note(ev.text, ev.name)
      effect(ev)
    } else if (ev.type === 'fx') {
      effect(ev)
      sound(ev)
    }
  }
}
let audio
function sound(ev) {
  if (!audio || Math.max(Math.abs(p.x - ev.x), Math.abs(p.y - ev.y)) > 7) return
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime
  const hz =
    { heal: 550, level: 700, loot: 890, hurt: 90, bolt: 340, slash: 180, mana: 650, hit: 120 }[ev.kind] || 300
  o.type = hz > 400 ? 'sine' : 'triangle'
  o.frequency.value = hz
  o.frequency.exponentialRampToValueAtTime(hz > 400 ? hz * 1.5 : 45, now + 0.14)
  gain.gain.value = 0.055
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26)
  o.connect(gain)
  gain.connect(audio.destination)
  o.start()
  o.stop(now + 0.27)
}
function update() {
  const s = stats(p),
    a = area(p.z, p.x, p.y),
    o = nearby(p)
  const signature = [
    a,
    p.name,
    p.spec,
    p.level,
    p.hp,
    p.mp,
    p.xp,
    p.gold,
    p.red,
    p.blue,
    p.points,
    p.tree.join(),
    state.players.length,
    o?.type,
    o?.x,
    o?.y,
    s.hp,
    s.mp,
    tier(p.z, p.x, p.y),
  ].join('/')
  if (signature !== lastHUD) {
    lastHUD = signature
    $('#name').textContent = p.name
    $('#level').textContent = p.level
    for (const k of ['hp', 'mp', 'xp']) {
      const max = k === 'xp' ? xpNeed(p.level) : s[k]
      $('#' + k + ' i').style.width = (100 * p[k]) / max + '%'
      if (k !== 'xp') $('#' + k + ' b').textContent = p[k] + ' / ' + max
      $('#' + k).title = p[k] + ' / ' + max + (k === 'xp' ? ' PD' : '')
    }
    $('#gold').textContent = p.gold
    $('#online').textContent = state.players.length + ' online'
    $('#area').textContent = a
    $('#safety').innerHTML = safe(p.z, p.x, p.y)
      ? img('shield') + 'Bezpieczna strefa'
      : img('sword') + 'Zagrożenie ' + tier(p.z, p.x, p.y)
    const spec = specs[p.spec]
    $('#specialty').hidden = !spec
    if (spec) $('#specialty').textContent = spec.name
    const unlock = p.level >= specLevel && !spec
    $('#talent').hidden = !p.points && !unlock && !classPoints(p)
    $('#talent').innerHTML = (unlock ? '✦ Wybierz specjalizację' : '✦ Nowy talent') + ' <kbd>T</kbd>'
    slots[0].querySelector('img').src = src(p.spec === 2 ? 'bow' : 'sword')
    slots[0].setAttribute('aria-label', p.spec === 2 ? 'Łuk • 6 pól' : 'Atak mieczem')
    for (let i = 5; i <= 7; i++) {
      const skill = trainedSkill(p, i - 5)
      slots[i].hidden = !skill
      if (!skill) continue
      slots[i].querySelector('img').src = src(skill.icon)
      slots[i].setAttribute('aria-label', skill.name + ' • ' + skill.cost + ' many • ' + skill.seconds + ' s')
      slots[i].classList.toggle('empty', p.mp < skill.cost)
    }
    slots[3].querySelector('b').textContent = p.red
    slots[4].querySelector('b').textContent = p.blue
    const action =
      o &&
      {
        npc: 'Rozmawiaj • ' + o.data?.name,
        gate: 'Wejdź • ' + o.data?.name,
        chest: 'Otwórz skrzynię',
        sign: 'Przeczytaj drogowskaz',
        exit: 'Wyjdź na powierzchnię',
        fountain: 'Użyj fontanny',
      }[o.type]
    $('#hint').innerHTML = action ? '<kbd>E</kbd> ' + action : ''
  }
  const boss = state.mobs.find((m) => m.boss && dist(m, p) <= 9)
  $('#boss').hidden = !boss
  if (boss) {
    const info = bosses[p.z - 1]
    $('#boss strong').textContent = boss.name + ([13, 15].includes(p.z) ? ' • Faza ' + boss.phase : '')
    $('#boss i').style.width = 100 * boss.hp / boss.max + '%'
    $('#boss span').textContent = boss.warning ? 'Unik! ' + info.attack
      : boss.zone?.stage === 3 ? 'Omiń zanikające pola'
      : boss.zone ? 'Omiń pola oznaczone kręgiem' : boss.hp + ' / ' + boss.max
    $('#boss').classList.toggle('warning', !!boss.warning)
  }
  $('#effects').textContent = state.statuses.join(' • ')
  const portrait = [p.hair, p.color, p.skin].join()
  if (lastPortrait !== portrait) {
    const ctx = $('#portrait canvas').getContext('2d')
    ctx.clearRect(0, 0, 28, 28)
    ctx.drawImage(person(p, 0, '', true), -4, -2)
    lastPortrait = portrait
  }
  const objectives = [p.track, p.quest, p.hunt, p.metFisher, p.visited.length, p.chests.length, p.bosses.length, JSON.stringify(p.jobs)]
  const mapKey = objectives.join('/') + ':' + [...state.players, ...state.mobs].map((a) => [a.x, a.y, a.z].join()).join('/')
  if (mapKey !== lastMap) {
    const job = jobs[p.track]
    $('#tracked').hidden = !job
    if (job) {
      const { count, state: status } = progress(p, job)
      $('#tracked').textContent = '◇ ' + job.title + ' · ' + (status === 'ready'
        ? 'Nagroda • ' + npcs[job.npc].name : count + '/' + job.total)
    }
    drawMap($('#map'), state, false)
    if (menu === 'm') drawMap($('#atlas'), state, true)
    lastMap = mapKey
  }
  state.cd.forEach((v, i) => {
    const el = slots[i].querySelector('em')
    el.hidden = v <= 0
    if (v > 0) el.textContent = (v / 1000).toFixed(1)
  })
}
function close() {
  menu = ''
  overlay.hidden = true
  modal.replaceChildren()
  deadline = 0
  chat.hidden = true
  $('#write').hidden = false
  chat.blur()
}
function open(type) {
  release()
  close()
  menu = type
  modal.scrollTop = 0
  index = 0
  if (type === 'i') filter = 0
  if (type === 'c') {
    draft = { name: p.name, color: p.color, hair: p.hair, skin: p.skin }
    index = -1
  }
  show()
}
const colors = ['Błękit', 'Karmazyn', 'Szmaragd', 'Fiolet', 'Złoto']
const hair = ['Kasztanowe', 'Złote', 'Czarne', 'Srebrne']
function questSummary(q, progress) {
  const rows = progress.goals.map(({ label, done, total }) =>
    `<li class="${done === total ? 'done' : ''}"><span>${label}</span><strong>${done === total ? '✓' : done + '/' + total}</strong></li>`
  )
  const hint = progress.ready
    ? 'Wróć do Miry po ' + q.gold + ' złota i dwie mikstury zdrowia.'
    : q.hint
  return `<b>${q.title}</b><ul class="goals">${rows.join('')}</ul><p>${hint}</p>`
}
const filters = ['Wszystko', 'Założone', 'Lepsze statystyki', ...Object.keys(slotStat)]
function filterGear(n) {
  filter = (n + filters.length) % filters.length
  index = 0
  modal.scrollTop = 0
  show()
}
function show() {
  const s = stats(p),
    q = quests[p.quest]
  let title = '',
    body = '',
    footer = '↑ ↓ Wybierz  ·  Enter Zatwierdź  ·  Esc Wróć'
  rows = []
  function row(label, fn, pic, extra = '') {
    const n = rows.push(fn) - 1
    body +=
      '<button class="row" data-row="' +
      n +
      '">' +
      (pic ? img(pic) : '') +
      label +
      '<b>' +
      extra +
      '</b></button>'
  }
  if (menu === 'c') {
    title = 'Postać'
    body =
      '<canvas id="preview" width="36" height="38"></canvas><label>Imię postaci<input id="nickname" autocomplete="off" maxlength="14"></label>'
    for (const [k, label, options] of [
      ['hair', 'Włosy', hair],
      ['skin', 'Karnacja', ['Jasna', 'Śniada', 'Ciemna']],
      ['color', 'Strój', colors],
    ]) {
      row(
        label,
        (dir) => {
          draft[k] = (draft[k] + dir + options.length) % options.length
          show()
        },
        null,
        '‹ ' + options[draft[k]] + ' ›',
      )
    }
    row('Zapisz postać', saveCharacter, 'hero', 'Enter')
    footer = '↑ ↓ Wybierz  ·  ← → Zmień  ·  Enter Zapisz  ·  Esc Anuluj'
  } else if (menu === 'i') {
    title = 'Ekwipunek'
    body =
      '<b>Atak ' +
      s.atk +
      '  ·  Obrona ' +
      s.def +
      '  ·  ' +
      p.gold +
      ' złota</b><p>' +
      img('red') +
      ' × ' +
      p.red +
      ' zdrowie [3] &nbsp; ' +
      img('blue') +
      ' × ' +
      p.blue +
      ' mana [4]</p>'
    if (s.powers.length) body += '<p>' + s.powers.map((key) => powers[key]).join('<br>') + '</p>'
    const worn = Object.fromEntries(p.equip.map((id) => [gear[id][1], id]))
    const value = (id) => itemStats(p, id, gear[id])[slotStat[gear[id][1]]]
    const change = (id) => value(id) - (worn[gear[id][1]] === undefined ? 0 : value(worn[gear[id][1]]))
    const sorted = p.items.filter((id) => {
      if (filter === 0) return true
      if (filter === 1) return p.equip.includes(id)
      if (filter === 2) return change(id) > 0
      return filters[filter] === gear[id][1]
    }).sort((a, b) => gear[a][1].localeCompare(gear[b][1], 'pl') || value(b) - value(a))
    body += '<nav class="filters" aria-label="Filtry ekwipunku">' +
      filters.map((name, i) => '<button data-filter="' + i + '" aria-pressed="' + (i === filter) + '">' +
        name + '</button>').join('') + '</nav>'
    if (!sorted.length) body += '<p>Brak przedmiotów w tej kategorii.</p>'
    for (const id of sorted) {
      const item = gear[id]
      const [, slot, , pic, rarity, power] = item
      const current = worn[slot]
      const delta = change(id)
      const next = itemStats(p, id, item)
      const prev = current === undefined ? {} : itemStats(p, current, gear[current])
      const changes = Object.keys(next).filter((key) => key !== slotStat[slot] && next[key] !== (prev[key] ?? 0))
        .map((key) => {
          const diff = next[key] - (prev[key] ?? 0)
          return '<br><span class="' + (diff < 0 ? 'loss' : 'gain') + '">' +
            (diff > 0 ? '+' : '') + diff + ' ' + statNames[key] + '</span>'
        }).join('')
      const lost = gear[current]?.[5]
      const removesPower = lost && lost !== power && !p.equip.some((other) => other !== current && gear[other][5] === lost)
      const label = '<span class="item r' + rarity + '">' + itemLabel(p, id, item) + '<small>' + rarities[rarity] + ' łup • ' +
        itemDescription(p, id, item) + changes + (power ? '<br>' + powers[power] : '') +
        (removesPower ? '<br><span class="loss">Utracisz • ' + powers[lost] + '</span>' : '') + '</small></span>'
      row(
        label,
        () => send('equip', id),
        pic,
        current === id ? '✓ ' + slot : slot + ' <span class="' + (delta < 0 ? 'loss' : 'gain') + '">' +
          (delta > 0 ? '+' : '') + delta + '</span>',
      )
    }
    footer = '← → Filtr  ·  ↑ ↓ Wybierz  ·  Enter Załóż  ·  Te same moce nie sumują się. Duplikaty dają złoto.'
  } else if (menu === 't') {
    title = 'Talenty • ' + p.points + ' pkt'
    body = '<p>Poziom ' + p.level + ' • ' + p.xp + ' / ' + xpNeed(p.level) + ' PD</p>'
    const spec = specs[p.spec]
    row(spec?.name ?? 'Wybierz specjalizację', () => open('spec'), spec?.icon ?? 'hero',
      p.level < specLevel ? 'Od poz. ' + specLevel : 'Zobacz')
    if (spec) row('Drzewko • ' + spec.name, () => open('tree'), 'star', classPoints(p) + ' pkt klasy')
    ;['Siła • +4 ataku', 'Hart • +' + healthTalent + ' PŻ, +1 obrony', 'Magia • +15 many, lepsze czary'].forEach((label, i) =>
      row(
        label,
        () => {
          if (!p.points) return toast('Zdobądź kolejny poziom.')
          send('talent', i)
          deadline = performance.now() + 60
        },
        ['sword', 'shield', 'star'][i],
        '+' + p.skills[i],
      ),
    )
    row('Resetuj talenty', () => open('reset'), 'coin', resetPrice + ' zł.')
    if (spec) body += '<p>' + spec.intro + '</p>' + skillList(spec, p)
  } else if (menu === 'tree') {
    title = specs[p.spec].name + ' • ' + classPoints(p) + ' pkt klasy'
    body = '<p>Od 5. poziomu dostajesz po 2 pkt klasy na poziom, do 18 pkt. Każda ranga aktywna obniża koszt o 1 many i czas odnowienia o 10% wartości bazowej. Odblokowuje też jedną rangę pasywną.</p>'
    classTree(p, row, (node, ready, why) => ready ? send('train', node) : toast(why))
    row('Wróć do talentów', () => open('t'))
  } else if (menu === 'reset') {
    title = 'Reset talentów'
    const hint = resetHint(p)
    body = '<p>Za ' + resetPrice + ' złota odzyskasz wszystkie wydane punkty podstawowe i klasowe. Specjalizacja pozostanie bez zmian.</p>'
    row('Wróć do talentów', () => open('t'))
    if (hint) body += '<p>' + hint + '</p>'
    else row('Potwierdź reset', () => {
      send('resetTalents')
      open('t')
    }, 'coin', resetPrice + ' zł.')
  } else if (menu === 'spec') {
    title = 'Specjalizacje'
    body = '<p>Od poziomu ' + specLevel + ' specjalizacja daje trzy umiejętności. Pierwszy wybór jest darmowy. Zmiana w osadzie kosztuje ' +
      retrain + ' złota i zwraca punkty klasy do ponownego rozdania.</p>'
    specs.forEach((spec, i) => row('<span>' + spec.name + '<small>' + spec.intro + '</small></span>', () => {
      choice = i
      open('detail')
    }, spec.icon, p.spec === i ? '✓' : '›'))
    row('Wróć do talentów', () => open('t'))
  } else if (menu === 'detail') {
    const spec = specs[choice]
    title = spec.name
    body = '<p>' + spec.intro + '</p>' + skillList(spec, p)
    if (p.spec === choice) body += '<b>Obecna specjalizacja</b>'
    else if (p.level < specLevel) body += '<b>Dostępna od poziomu ' + specLevel + '.</b>'
    else if (p.spec !== null && !safe(p.z, p.x, p.y)) body += '<b>Wróć do osady, żeby zmienić specjalizację.</b>'
    else if (p.spec !== null && p.gold < retrain) body += '<b>Do zmiany brakuje ' + (retrain - p.gold) + ' złota.</b>'
    else row('Wybierz • ' + spec.name, () => {
      send('spec', choice)
      close()
    }, spec.icon, p.spec === null ? 'Bezpłatnie' : retrain + ' zł.')
    row('Pozostałe specjalizacje', () => open('spec'))
  } else if (menu === 'bestiary') {
    title = 'Strażnicy podziemi'
    body = '<p>Trofea wypadają również przy kolejnych zwycięstwach. ✦ oznacza wariant legendarny.</p>'
    for (const g of gates) {
      const boss = bosses[g.z - 1]
      const trophy = trophyId(g.z, false)
      const checks = [p.visited.includes(g.z), p.bosses.includes(g.z), p.chests.includes(11 + g.z)]
      body += '<article><img alt="" src="' + guardian(g.z, boss.type, boss.color, 0).toDataURL() + '">' +
        '<b>' + boss.name + '</b><br>' + g.name + ' (' + g.x + ', ' + g.y + ')<br>' +
        ['Wejście', 'Strażnik', 'Skarb'].map((name, i) => (checks[i] ? '✓ ' : '○ ') + name).join(' · ') +
        '<p>' + boss.hint + '</p><span class="r3">' + gear[trophy][0] +
        (p.trophies.includes(trophy) ? ' ✓' : ' ○') + '</span> <span class="r4"> ✦' +
        (p.trophies.includes(trophy + 1) ? ' ✓' : ' ○') + '</span><small>' + gear[trophy][1] + ' • ' +
        powers[gear[trophy][5]] + '</small></article>'
    }
    footer = '↑ ↓ Przewijaj  ·  Esc Zamknij'
  } else if (menu === 'species') {
    title = 'Bestiariusz • zwykłe potwory'
    body = monsterBook(p)
    footer = '↑ ↓ Przewijaj  ·  Esc Zamknij'
  } else if (menu === 'jobs' || menu === 'offers') {
    const offers = menu === 'offers'
    title = offers ? 'Zlecenia • ' + dialog.name : 'Zadania poboczne'
    body = '<p>Przyjmuj i rozliczaj zlecenia u mieszkańców. Odkryte lokacje, skrzynie i strażnicy liczą się od początku gry.</p>'
    if (!offers && p.track !== null) row('Śledź kampanię', () => send('track', null), 'book')
    for (const job of journalJobs(p)) {
      if (offers && job.npc !== dialog.id) continue
      row(jobLabel(p, job), () => {
        jobId = job.id
        open(offers ? 'contract' : 'job')
      }, p.track === job.id ? 'star' : 'book', job.gold + ' zł.')
    }
    row('Wróć', () => open(offers ? 'npc' : 'j'))
  } else if (menu === 'contract' || menu === 'job') {
    const job = jobs[jobId]
    const { state: status } = progress(p, job)
    const here = menu === 'contract'
    title = job.title
    body = jobInfo(p, job)
    if (here && status === 'available') row('Przyjmij i śledź', () => {
      send('accept', jobId)
      open('offers')
    }, 'book')
    if (here && status === 'ready') row('Odbierz nagrodę', () => {
      send('claim', jobId)
      open('offers')
    }, 'coin')
    if (['active', 'ready'].includes(status)) {
      row(p.track === jobId ? 'Śledź kampanię' : 'Śledź na mapie', () => {
        send('track', p.track === jobId ? null : jobId)
        close()
      }, 'star')
    }
    row('Wróć do zleceń', () => open(here ? 'offers' : 'jobs'))
  } else if (menu === 'trade') {
    const selling = tradeAction === 'sell'
    title = (selling ? 'Sprzedaż' : 'Ulepszanie') + ' • ' + p.gold + ' zł.'
    body = selling ? '<p>Nie możesz sprzedać założonych przedmiotów, sprzętu startowego ani skarbów ze skrzyń.</p>' :
      '<p>Kowal podnosi atak lub obronę o 1 za każdy stopień, do +10. Zachowujesz moce i wylosowaną premię.</p>'
    for (const id of p.items) {
      const offer = tradeInfo(p, id, tradeAction)
      if (!offer) continue
      row(offer.label, () => {
        tradeId = id
        open('confirmTrade')
      }, gear[id][3], offer.price + ' zł.')
    }
    if (!rows.length) body += '<p>Brak dostępnych przedmiotów.</p>'
    row('Wróć do rozmowy', () => open('npc'))
  } else if (menu === 'confirmTrade') {
    const offer = tradeInfo(p, tradeId, tradeAction)
    if (!offer) return open('trade')
    title = tradeAction === 'sell' ? 'Sprzedać przedmiot?' : 'Ulepszyć przedmiot?'
    body = '<article>' + offer.label + '</article><p>' + offer.warning + '</p><b>Masz ' + p.gold + ' złota</b>'
    row('Wróć', () => open('trade'))
    if (tradeAction === 'upgrade' && p.gold < offer.price) body += '<p>Brakuje ' + (offer.price - p.gold) + ' złota.</p>'
    else row(tradeAction === 'sell' ? 'Sprzedaj' : 'Ulepsz', () => {
      send(tradeAction, tradeId)
      open('trade')
    }, 'coin', offer.price + ' zł.')
  } else if (menu === 'j') {
    title = 'Dziennik wypraw'
    body =
      '<b>Poziom ' +
      p.level +
      ' • ' +
      p.xp +
      ' / ' +
      xpNeed(p.level) +
      ' PD</b><p>Pokonane potwory • ' +
      p.kills +
      '<br>Odwiedzone podziemia • ' +
      p.visited.length +
      ' / 15<br>Pokonani strażnicy • ' +
      p.bosses.length +
      ' / 15<br>Znalezione skarby • ' +
      p.chests.length +
      ' / 21</p>'
    if (p.z)
      body +=
        '<b>' +
        gates[p.z - 1].name +
        '</b> • ' +
        (p.chests.includes(11 + p.z) ? 'Skarb odnaleziony.' : gates[p.z - 1].clue) +
        '<p>Na północnym zachodzie czeka <b>' + bosses[p.z - 1].name + '</b>. ' + bosses[p.z - 1].hint + '</p>'
    if (p.quest === -1) body += '<b>Porozmawiaj z Mirą w Dębowej Przystani [E], żeby rozpocząć pierwsze zadanie.</b>'
    else if (q) body += questSummary(q, questProgress(p))
    else body += '<b>Kampania ukończona!</b>'
    if (p.track !== null) {
      const job = jobs[p.track]
      const { state: status, count } = progress(p, job)
      const goal = status === 'ready' ? 'Odbierz nagrodę • ' + npcs[job.npc].name : objective(job)
      body += '<p class="target">◇ ' + job.title + ' • ' + count + '/' + job.total + '<br>' + goal + '</p>'
    }
    row('Zadania poboczne', () => open('jobs'), 'book', Object.values(p.jobs).filter((value) => value === -1).length + ' / ' + jobs.length)
    row('Bestiariusz', () => open('species'), 'book', p.bestiary.filter(Boolean).length + ' / ' + species.length)
    row('Strażnicy i trofea', () => open('bestiary'), 'book', p.bosses.length + ' / 15')
    row('Wybierz talenty', () => open('t'), 'star', 'T')
  } else if (menu === 'npc') {
    const n = dialog
    title = n.name + ' • ' + n.role
    body = '<canvas id="preview" width="36" height="38"></canvas>'
    if (n.id === 0 && q) {
      const progress = questProgress(p)
      body += questSummary(q, progress)
      if (progress.ready) row('Odbierz nagrodę', () => send('quest'), 'coin', q.gold + ' zł.')
    } else {
      if (n.name === 'Olek' && p.quest === 0)
        body += '<p>Przekaż Mirze, że szlamy dotarły aż do mostu. Pomóż nam oczyścić szlak!</p>'
      body += '<p>' + n.text + '</p>'
    }
    const local = jobs.filter((job) => job.npc === n.id)
    const ready = local.filter((job) => progress(p, job).state === 'ready').length
    row('Zlecenia poboczne', () => open('offers'), 'book', ready ? ready + ' do odbioru' :
      local.filter((job) => progress(p, job).state === 'done').length + ' / ' + local.length)
    if (n.role === 'kowal' || n.role === 'zielarka') row('Sprzedaj wyposażenie', () => {
      tradeAction = 'sell'
      open('trade')
    }, 'coin')
    if (n.role === 'kowal') row('Ulepsz wyposażenie', () => {
      tradeAction = 'upgrade'
      open('trade')
    }, 'blade')
    if (n.role === 'zielarka')
      for (let i = 0; i < 2; i++)
        row(i ? 'Mikstura many' : 'Mikstura zdrowia', () => send('buy', i), i ? 'blue' : 'red', '5 zł.')
    if (n.role === 'kowal')
      shop.forEach(([id, cost], i) =>
        row(
          gear[id][0] + ' +' + gear[id][2],
          () => send('buy', i),
          gear[id][3],
          p.items.includes(id) ? 'Kupiono' : cost + ' zł.',
        ),
      )
    row('Do zobaczenia!', close)
    footer = 'Masz ' + p.gold + ' złota • ' + footer
  } else if (menu === 'sign') {
    title = 'Drogowskaz'
    body =
      '↑ Wilcza Jama (0, −24)<br>→ Grota Rybaków (28, 2)<br>↓ Kanały Przystani (−2, 7)<br>← Stare Kolektory (−35, 0)'
    row('Zobacz mapę', () => open('m'), 'book', 'M')
  } else if (menu === 'm') {
    title = area(p.z, p.x, p.y)
    body =
      '<canvas id="atlas" width="610" height="610"></canvas><p>Pozycja <b>(' +
      p.x +
      ', ' +
      p.y +
      ')</b> • Północ jest u góry.</p><span style="color:#ffdc51">● NPC</span> &nbsp; <span style="color:#e88bff">● ' +
      (p.z ? 'Wyjście' : 'Podziemia') +
      '</span> &nbsp; <span style="color:#56edff">● Gracze</span>'
    const target = mapGoals(p, state.mobs).sort((a, b) => dist(a, p) - dist(b, p))[0]
    const tracked = jobs[p.track]?.title ?? q?.title ?? (p.quest < 0 ? 'Porozmawiaj z Mirą' : 'Kampania ukończona')
    body += '<p class="target">◇ ' + tracked + (target ? ' • ' + target.name + ' (' + target.x + ', ' + target.y + ')' : '') + '</p>'
    footer = '! Dostępne  ·  ? Nagroda  ·  ◆ Rozmowa  ·  … W toku  ·  ✓ Ukończone  ·  M lub Esc Wróć'
  } else if (menu === 'p') {
    title = 'Gracze online'
    body =
      '<p>Wyślij drugiej osobie adres tej strony. W promieniu 8 pól dzielicie nagrody, a w zasięgu 5 pól możecie leczyć się nawzajem.</p>'
    const links = lan.length ? lan.map((ip) => 'http://' + ip + ':' + location.port + '/') : [location.href]
    if (lan.length) body += '<p>W tej samej sieci Wi-Fi użyj adresu LAN.</p>'
    for (const link of links)
      row(
        'Kopiuj link' + (lan.length ? ' LAN • ' + link : ''),
        async () => {
          try {
            await navigator.clipboard.writeText(link)
            toast('Skopiowano link do gry.')
          } catch {
            toast(link)
          }
        },
        'book',
      )
    for (const a of state.players)
      if (a.id !== state.id)
        row(
          'Dołącz do ' + a.name,
          () => {
            send('join', a.id)
            close()
          },
          'hero',
          'Poz. ' + a.level,
        )
  } else if (menu === 'h') {
    title = 'Jak grać?'
    body =
      '<div class="help">' +
      [
        ['WASD / strzałki', 'Ruch • Shift biegnij'],
        ['Spacja', (p.spec === 2 ? 'Łuk • ' : '') + 'Przytrzymaj • cios co ' + (cooldowns[0] / 1000).toLocaleString('pl') + ' s'],
        ['1 / 2', 'Ogień / leczenie grupy'],
        ['5 / 6 / 7', 'Umiejętności specjalizacji [T]'],
        ['3 / 4', 'Zdrowie / mana'],
        ['E', 'Rozmowa, wejście, skarb'],
        ['C / I', 'Postać / ekwipunek'],
        ['J / T', 'Zadania / talenty'],
        ['M / R', 'Mapa / powrót do osady'],
        ['P / Enter', 'Gracze / czat'],
        ['H / Esc', 'Pomoc / zamknij'],
      ]
        .map(([k, v]) => '<b>' + k + '</b><span>' + v + '</span>')
        .join('') +
      '</div><p>Wyjdź poza osadę, by spotkać potwory. Atak wybiera najbliższy cel, łupy trafiają do plecaka. W świecie online gra trwa także w menu.</p>'
    row('Dźwięki • ' + (audio ? 'włączone' : 'wyłączone'), () => {
      if (audio) {
        audio.close()
        audio = null
      } else audio = new AudioContext()
      show()
    })
  } else if (menu === 'r') {
    title = 'Powrót do osady'
    body = '<p>Przenieść cię na plac Dębowej Przystani?</p>'
    row(
      'Wróć do osady',
      () => {
        send('home')
        close()
      },
      'shield',
    )
    row('Zostań tutaj', close)
  }
  overlay.hidden = false
  modal.classList.toggle('wide', ['i', 'spec', 'detail', 'bestiary', 't', 'tree', 'jobs', 'offers', 'species', 'trade', 'npc'].includes(menu))
  modal.innerHTML =
    '<button aria-label="Zamknij" class="close">×</button><h2>' +
    title +
    '</h2>' +
    body +
    '<small>' +
    footer +
    '</small>'
  if (menu === 'c' || menu === 'npc') {
    const hero = menu === 'c' ? person(draft, 0, '', true) : person(npcLook(dialog), 0, dialog.name)
    $('#preview').getContext('2d').drawImage(hero, 0, 0)
  }
  if (menu === 'c') {
    const input = $('#nickname')
    input.value = draft.name
    input.oninput = () => (draft.name = input.value)
    input.onfocus = () => {
      index = -1
      select()
    }
    if (index === -1) {
      input.focus()
      input.select()
    }
  }
  if (menu === 'm') drawMap($('#atlas'), state, true)
  index = rows.length ? Math.min(index, rows.length - 1) : 0
  select()
}
function saveCharacter() {
  draft.name = draft.name.trim()
  if (!/^[\p{L}\p{N} -]{2,14}$/u.test(draft.name)) return toast('Wpisz 2–14 liter lub cyfr.')
  if (state.players.some((a) => a.id !== state.id && a.name.toLowerCase() === draft.name.toLowerCase()))
    return toast('Imię jest już zajęte.')
  send('edit', draft)
  close()
}
function select() {
  modal.querySelectorAll('.row').forEach((row, i) => {
    row.classList.toggle('selected', i === index)
    if (i === index) row.scrollIntoView({ block: 'nearest' })
  })
}
const keys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'shift']
function move() {
  const x = Number(held.has('d') || held.has('arrowright')) - Number(held.has('a') || held.has('arrowleft'))
  const y = Number(held.has('s') || held.has('arrowdown')) - Number(held.has('w') || held.has('arrowup'))
  send('move', [x, y, held.has('shift')])
}
function release() {
  held.clear()
  move()
  destination = null
}
function action(k) {
  if (!p) return
  if (k === 'escape') {
    release()
    close()
    return
  }
  if (menu) {
    if (k === menu && menu !== 'c') {
      close()
      return
    }
    if (menu === 'i' && (k === 'arrowleft' || k === 'arrowright')) {
      filterGear(filter + (k === 'arrowright' ? 1 : -1))
    } else if (k === 'arrowdown' || k === 'arrowup' || k === 'tab') {
      if (!rows.length) {
        modal.scrollBy(0, k === 'arrowup' ? -100 : 100)
        return
      }
      const min = menu === 'c' ? -1 : 0,
        n = rows.length - min
      index = ((index - min + (k === 'arrowup' || (k === 'tab' && held.has('shift')) ? -1 : 1) + n) % n) + min
      if (menu === 'c') {
        if (index === -1) $('#nickname').focus()
        else $('#nickname').blur()
      }
      select()
    } else if (k === 'enter') {
      if (menu === 'c') saveCharacter()
      else rows[index]?.(1)
    } else if (menu === 'c' && index >= 0 && index < 3 && ['arrowleft', 'arrowright'].includes(k))
      rows[index](k === 'arrowright' ? 1 : -1)
    return
  }
  if (k === 'enter') {
    release()
    chat.hidden = false
    $('#write').hidden = true
    chat.focus()
  } else if (k === 'e') {
    const o = nearby(p)
    if (!o) return toast('Podejdź bliżej rozmówcy lub obiektu.')
    if (o.type === 'npc') {
      dialog = o.data
      open('npc')
      send('use')
    } else if (o.type === 'sign') open('sign')
    else {
      release()
      send('use')
    }
  } else if (['c', 'i', 'j', 't', 'h', 'p', 'm', 'r'].includes(k)) open(k)
  else if ([' ', '1', '2', '3', '4', '5', '6', '7'].includes(k)) send('cast', Number(k))
}
let destination = null
window.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return
  const k = ev.key.toLowerCase()
  if (!chat.hidden) {
    if (k === 'enter' || k === 'escape') {
      ev.preventDefault()
      if (k === 'enter') {
        send('chat', chat.value)
        chat.value = ''
      }
      close()
    }
    return
  }
  if (ev.target.id === 'nickname' && !['escape', 'arrowdown', 'arrowup', 'enter', 'tab'].includes(k)) return
  ev.preventDefault()
  if (ev.repeat && !menu) return
  if (!menu && keys.includes(k)) {
    destination = null
    held.add(k)
    move()
    return
  }
  if (!menu && k === ' ') {
    held.add(k)
    if (p && safe(p.z, p.x, p.y)) toast('Wyjdź poza osadę, aby walczyć.')
  }
  if (!ev.repeat || k.startsWith('arrow')) action(k)
})
window.addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase()
  if (held.delete(k) && keys.includes(k)) move()
})
window.addEventListener('blur', release)
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button')
  if (b?.dataset.key) {
    action(b.dataset.key)
    b.blur()
  } else if (b?.dataset.filter !== undefined) {
    filterGear(Number(b.dataset.filter))
  } else if (b?.dataset.row !== undefined) {
    index = Number(b.dataset.row)
    rows[index]?.(1)
  } else if (b?.classList.contains('close') || ev.target === overlay) close()
})
$('#view').onpointerdown = (ev) => {
  if (!p || menu) return
  if (!chat.hidden) {
    close()
    return
  }
  const [x, y] = resolvePoint(ev.clientX, ev.clientY),
    o = nearby(p)
  if (o && dist(o, { x, y }) <= 1) {
    action('e')
    return
  }
  if (state.mobs.some((m) => dist(m, { x, y }) <= 1 && dist(m, p) <= (p.spec === 2 ? 6 : 1))) {
    action(' ')
    return
  }
  destination = { x, y }
  go()
}
function go() {
  if (!destination) return
  const dx = Math.sign(destination.x - p.x),
    dy = Math.sign(destination.y - p.y)
  if ((!dx && !dy) || !walk(p.z, p.x + dx, p.y + dy)) {
    release()
    return
  }
  send('move', [dx, dy, false])
}
setInterval(() => {
  if (held.has(' ')) send('cast', 0)
  if (destination) go()
}, 100)
setInterval(() => {
  if (held.size && [...held].some((k) => keys.includes(k))) move()
}, 350)
function frame(now) {
  if (state && now - lastSeen < 5000) render(state, now)
  requestAnimationFrame(frame)
}
connect()
requestAnimationFrame(frame)
