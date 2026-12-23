import {
  gates, stats, gear, xpNeed, nearby, dist, safe, area, quests, questProgress,
  shop, tier, walk, healthTalent, cooldowns,
} from './world.js'
import { icon, person } from './art.js'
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
  $(i < 5 ? '#bar' : '#menus').append(b)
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
      const refreshQuest = (menu === 'j' || menu === 'npc') &&
        (p.kills !== ev.me.kills || p.quest !== ev.me.quest || p.metFisher !== ev.me.metFisher)
      if (p && ev.me.hp < p.hp && menu && menu !== 'c') close()
      state = ev
      p = ev.me
      lastSeen = performance.now()
      if (changed) explore(p, token)
      if (changed && menu === 'npc') close()
      update()
      if (menu && (refreshQuest || (deadline && performance.now() > deadline))) {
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
    p.level,
    p.hp,
    p.mp,
    p.xp,
    p.gold,
    p.red,
    p.blue,
    p.points,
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
    $('#talent').hidden = !p.points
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
  const portrait = [p.hair, p.color, p.skin].join()
  if (lastPortrait !== portrait) {
    const ctx = $('#portrait canvas').getContext('2d')
    ctx.clearRect(0, 0, 28, 28)
    ctx.drawImage(person(p, 0, '', true), -4, -2)
    lastPortrait = portrait
  }
  const mapKey = [...state.players, ...state.mobs].map((a) => [a.x, a.y, a.z].join()).join('/')
  if (mapKey !== lastMap) {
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
  index = 0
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
    for (const id of p.items) {
      const [name, slot, val, pic] = gear[id]
      row(
        name + ' +' + val,
        () => {
          send('equip', id)
          deadline = performance.now() + 60
        },
        pic,
        p.equip.includes(id) ? '✓ ' + slot : slot,
      )
    }
    footer = 'Enter Załóż  ·  Broń i amulety zwiększają atak, reszta obronę.  ·  Esc Wróć'
  } else if (menu === 't') {
    title = 'Talenty • ' + p.points + ' pkt'
    body = '<p>Poziom ' + p.level + ' • ' + p.xp + ' / ' + xpNeed(p.level) + ' PD</p>'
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
        '<p>Komnata strażnika leży na północnym zachodzie. Unikaj czerwonych pól.</p>'
    if (p.quest === -1) body += '<b>Porozmawiaj z Mirą w Dębowej Przystani [E], żeby rozpocząć pierwsze zadanie.</b>'
    else if (q) body += questSummary(q, questProgress(p))
    else body += '<b>Wszystkie zadania wykonane!</b>'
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
    footer = 'Ciemne obszary czekają na odkrycie. M lub Esc • Wróć'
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
        ['Spacja', 'Przytrzymaj • cios co ' + (cooldowns[0] / 1000).toLocaleString('pl') + ' s'],
        ['1 / 2', 'Ogień / leczenie grupy'],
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
  index = Math.min(index, rows.length - 1)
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
    if (k === 'arrowdown' || k === 'arrowup' || k === 'tab') {
      if (!rows.length) return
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
  else if ([' ', '1', '2', '3', '4'].includes(k)) send('cast', Number(k))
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
  if (state.mobs.some((m) => dist(m, { x, y }) <= 1 && dist(m, p) <= 1)) {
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
