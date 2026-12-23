import { gates, npcs, gear, surfaceChests, questProgress } from './world.js'
import { bosses } from './rpg.js'

export const species = [
  ['Szlam', 'Zielone Łąki', 12, 1, 'Zbierz kilka szlamów w grupę i użyj kuli ognia.', 1],
  ['Wilk', 'Zielone Łąki', -7, -13, 'Odciągaj pojedyncze wilki na skraj stada.', 1.1],
  ['Pająk', 'Brzozowy Las', 43, 12, 'Wywab go na drogę, żeby drzewa nie zasłaniały celu.', 1.05],
  ['Szczur', 'Mgliste Bagna', 22, 42, 'Ma mało zdrowia. Występuje też w kanałach.', 0.95],
  ['Szkielet', 'Biały Grzbiet', 43, -47, 'Utrzymuj dystans, gdy odnawiają się czary.', 1.15],
  ['Golem', 'Rdzawe Wąwozy', -42, 44, 'Najwytrzymalszy gatunek. Zachowaj manę na leczenie.', 1.3],
  ['Upiór', 'Popielne Ziemie', 58, 55, 'Na terenach zagrożenia 4+ odskocz przed wstrząsem.', 1.1],
].map(([name, habitat, x, y, hint, toughness]) => ({ name, habitat, x, y, hint, toughness }))

// Identyfikatory są częścią zapisu. Nowe zlecenia dopisujemy na końcu.
export const jobs = [
  [0, 'Zielona plaga', 'Szlam zatyka odpływ przy moście. Pomóż mi udrożnić rzekę.', 'hunt', 0, 5, 28],
  [0, 'Receptura Neli', 'Nela zna odtrutkę na jad. Zapytaj ją o proporcje.', 'talk', 4, 1, 24],
  [0, 'Władca ścieków', 'Co noc pod placem słychać pisk. Ucisz króla kanałów.', 'boss', 1, 1, 70],
  [0, 'Drugi brzeg', 'Woda w studni pachnie solą. Sprawdź oba ujścia na południu i wschodzie.', 'visit', [8, 14], 2, 115],
  [1, 'Pod samotną sosną', 'Schowałem nad rzeką pierwsze ostrze, które wykułem. Sprawdź, czy przetrwało.', 'chest', 2, 1, 32],
  [1, 'Cisza pod kilofem', 'Z kopalni nie dochodzi już żaden stuk. Zbadaj chodniki.', 'clear', 5, 8, 75],
  [1, 'Serce odlewni', 'Coś ogromnego strzeże starych pieców. Przywróć nam dostęp.', 'boss', 5, 1, 95],
  [1, 'Wieści z kuźni', 'Przekaż Stenowi, że jego zamówienie jest gotowe.', 'talk', 5, 1, 32],
  [2, 'Nocne wycie', 'Wilki podchodzą pod samą osadę. Zabezpiecz drogę.', 'hunt', 1, 6, 40],
  [2, 'Przywódca stada', 'Znajdź legowisko Alfy i zakończ jego łowy.', 'boss', 2, 1, 72],
  [2, 'Zerwany szlak', 'Sprawdź, czy wciąż można przejść dawnymi tunelami łowców.', 'visit', [6, 7, 10], 3, 125],
  [2, 'Białe nici', 'Pajęczyny zagrodziły ścieżki zwiadowców. Rozprosz pająki.', 'hunt', 2, 7, 66],
  [3, 'Przegryzione sieci', 'Szczury wyjadają przynętę i niszczą sieci. Przepędź je.', 'hunt', 3, 6, 36],
  [3, 'Dzwon pod wodą', 'Mój dziadek zakopał pamiątkę w grocie. Sprawdź, co zostało w skrzyni.', 'chest', 14, 1, 60],
  [3, 'Ostatni połów', 'Topielec przewraca łodzie. Nie pozwól mu zabrać kolejnej.', 'boss', 3, 1, 85],
  [4, 'Wśród zbóż', 'Na polach została tarcza dawnego wartownika. Odszukaj ją.', 'chest', 4, 1, 36],
  [4, 'Mętna woda', 'W zachodnich kanałach roi się od potworów. Oczyść przejście.', 'clear', 4, 7, 56],
  [4, 'Płaszcz o zmierzchu', 'Zaginiony podróżnik zostawił płaszcz na wzgórzach. Poszukaj śladu.', 'chest', 3, 1, 88],
  [4, 'Królowa jedwabiu', 'Z gniazda wychodzą kolejne roje. Powstrzymaj ich matkę.', 'boss', 11, 1, 135],
  [5, 'Zguba na mokradłach', 'Coś błyszczało przy głazie na bagnach. Zajrzyj do skrytki.', 'chest', 5, 1, 65],
  [5, 'Kamienny pochód', 'Golemy rozbijają wozy na trakcie. Powstrzymaj ich marsz.', 'hunt', 5, 5, 90],
  [5, 'Dawne forty', 'Sprawdź dojścia do twierdzy i smoczej kryjówki.', 'visit', [12, 13], 2, 135],
  [6, 'Kości na śniegu', 'Szkielety przecinają trasę naszej wyprawy. Oczyść szlak.', 'hunt', 4, 8, 95],
  [6, 'Zamarznięta klinga', 'Odnajdź miecz króla na północnym wschodzie.', 'chest', 6, 1, 100],
  [6, 'Wśród odbić', 'Nie daj się zwieść kopiom. Pokonaj prawdziwego maga.', 'boss', 9, 1, 150],
  [7, 'Popielna straż', 'Upiory wracają o zmroku. Daj im spocząć.', 'hunt', 6, 6, 115],
  [7, 'Z popiołu', 'Otwórz skrytkę za Smoczą Gardzielą. Może zbroja ocalała.', 'chest', 7, 1, 140],
  [7, 'Koniec ognia', 'Wygaszam palenisko, dopóki Vargor krąży nad traktem. Zgładź smoka.', 'boss', 13, 1, 210],
].map(([npc, title, story, kind, target, total, gold], id) => ({
  id, npc, title, story, kind, target, total, gold,
}))

// Brak wpisu oznacza dostępne zlecenie, -1 odebraną nagrodę.
export function progress(p, job) {
  const { kind, target, total, id } = job
  const saved = p.jobs[id]
  if (saved === -1) return { state: 'done', count: total }
  let count = saved ?? 0
  if (kind === 'visit') count = target.filter((z) => p.visited.includes(z)).length
  if (kind === 'chest') count = Number(p.chests.includes(target))
  if (kind === 'boss') count = Number(p.bosses.includes(target))
  return { count, state: saved === undefined ? 'available' : count >= total ? 'ready' : 'active' }
}

export function record(p, monster, npc) {
  const completed = []
  for (const id of Object.keys(p.jobs)) {
    const job = jobs[id]
    if (p.jobs[id] < 0 || p.jobs[id] >= job.total) continue
    const matches = monster
      ? (job.kind === 'hunt' && !monster.boss && monster.type === job.target) ||
        (job.kind === 'clear' && monster.z === job.target)
      : job.kind === 'talk' && npc === job.target
    if (matches && ++p.jobs[id] === job.total) completed.push(job.title)
  }
  return completed
}

export function objective(job) {
  const { kind, target } = job
  switch (kind) {
    case 'talk': return 'Porozmawiaj • ' + npcs[target].name
    case 'hunt': return 'Pokonaj • ' + species[target].name + ' • ' + species[target].habitat + ' lub inne okolice'
    case 'boss': return 'Pokonaj • ' + bosses[target - 1].name + ' • ' + gates[target - 1].name
    case 'clear': return 'Pokonaj potwory • ' + gates[target - 1].name
    case 'visit': return 'Odwiedź • ' + target.map((z) => gates[z - 1].name).join(', ')
    case 'chest': return 'Otwórz skrzynię • ' + gear[target][0]
  }
}

export function npcMark(p, npc) {
  const states = jobs.filter((j) => j.npc === npc).map((j) => progress(p, j).state)
  if (states.includes('ready') || (!npc && questProgress(p)?.ready)) return '?'
  if ((p.quest === 0 && !p.metFisher && npc === 3) ||
    jobs.some((j) => j.kind === 'talk' && j.target === npc && progress(p, j).state === 'active')) return '◆'
  if (states.includes('available') || (!npc && p.quest === -1)) return '!'
  if (states.includes('active') || (!npc && questProgress(p))) return '…'
  return '✓'
}

export const markColors = { '!': '#ffca37', '?': '#90ef91', '◆': '#7feaff', '…': '#dcc1ff', '✓': '#c1c2bc' }

function goals(p) {
  const job = jobs[p.track]
  if (job) {
    const { state } = progress(p, job)
    const { target, kind } = job
    if (state !== 'active') return [npcs[job.npc]]
    if (kind === 'talk') return [npcs[target]]
    if (kind === 'hunt') return [species[target]]
    if (kind === 'visit') return target.filter((z) => !p.visited.includes(z)).map((z) => gates[z - 1])
    if (kind === 'chest' && target < 12) {
      const [x, y] = surfaceChests.find(([, , id]) => id === target)
      return [{ x, y, name: gear[target][0] }]
    }
    const gate = gates[(kind === 'chest' ? target - 11 : target) - 1]
    return [{ ...gate, kind }]
  }
  if (p.quest === -1 || questProgress(p)?.ready) return [npcs[0]]
  switch (p.quest) {
    case 0:
      if (!p.metFisher) return [npcs[3]]
      if (p.surface < 6) return [species[0]]
      return [gates[0]]
    case 1:
      if (!p.chests.includes(12)) return [{ ...gates[0], kind: 'chest' }]
      if (p.visited.filter((z) => gates[z - 1].sewer).length < 2)
        return gates.filter((g) => g.sewer && !p.visited.includes(g.z))
      return gates.filter((g) => g.sewer)
    case 2:
      return gates.filter((g) => p.bosses.length >= 5 || !p.bosses.includes(g.z))
        .map((g) => ({ ...g, kind: p.bosses.length >= 5 ? 'clear' : 'boss' }))
    case 3:
      if (p.visited.length < gates.length) return gates.filter((g) => !p.visited.includes(g.z))
      if (p.chests.filter((id) => id >= 12).length < 10)
        return gates.filter((g) => !p.chests.includes(11 + g.z)).map((g) => ({ ...g, kind: 'chest' }))
      return gates.filter((g) => g.tier >= 5)
    case 4:
      return gates.flatMap((g) => {
        const targets = []
        if (!p.bosses.includes(g.z) || (g.z === 15 && !p.hunt)) targets.push({ ...g, kind: 'boss' })
        if (!p.chests.includes(11 + g.z)) targets.push({ ...g, kind: 'chest' })
        return targets
      })
    default: return []
  }
}

export function mapGoals(p, mobs) {
  const targets = goals(p)
  const job = jobs[p.track]
  const hunt = job?.kind === 'hunt' && progress(p, job).state === 'active'
  const nearby = mobs.filter((m) => !m.owner && !m.boss && (hunt ? m.type === job.target :
    !job && p.quest === 0 && p.metFisher && p.surface < 6 && !p.z))
  if (!p.z) return [...targets, ...nearby]
  const local = targets.filter((g) => g.z === p.z)
  const points = local.flatMap((g) => {
    if (g.kind === 'chest') return [{ x: g.treasure[0], y: g.treasure[1], name: 'Skrzynia' }]
    if (g.kind === 'boss') return [mobs.find((m) => m.boss) ?? { x: -42, y: -42, name: 'Strażnik' }]
    return mobs.filter((m) => !m.owner)
  })
  if (!local.length && targets.length && !nearby.length) return [{ x: 0, y: -2, name: 'Wyjście' }]
  return [...points, ...nearby]
}
