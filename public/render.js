import { canvas, pen, rng, prop, person, beast, guardian, icon } from './art.js'
import { hash, region, object, walk, tile, gates, npcs, river } from './world.js'

import { mapGoals, npcMark, markColors } from './adventures.js'
import { bosses } from './rpg.js'

const T = 24,
  chunk = 8,
  ground = new Map()
const grass = [
  ['#57632e', '#6c8139', '#7e9442', '#92a549', '#b4bc52'],
  ['#255737', '#316e39', '#417e39', '#599537', '#75b438'],
  ['#789db1', '#a8c8d6', '#b7d7e4', '#d4e5e9', '#f4faff'],
  ['#977a2f', '#ad942f', '#bca333', '#d2b03a', '#edd35b'],
  ['#36712e', '#508b32', '#609c35', '#76ac36', '#9cc743'],
  ['#265f39', '#36793d', '#428c39', '#58a636', '#83c140'],
  ['#964428', '#a85a30', '#b66b3b', '#ca7841', '#da9955'],
  ['#254d42', '#306154', '#407258', '#55895d', '#80a355'],
  ['#493545', '#5b424c', '#73505a', '#884f4c', '#af6f50'],
]
function terrain(z, cx, cy) {
  const id = [z, cx, cy].join(':')
  if (ground.has(id)) return ground.get(id)
  const c = canvas(T * chunk),
    { r, e, l, box } = pen(c)
  let water = []
  for (let i = 0; i < chunk; i++)
    for (let j = 0; j < chunk; j++) {
      const x = cx * chunk + i,
        y = cy * chunk + j,
        X = T * i,
        Y = T * j,
        kind = tile(z, x, y)
      const f = rng(hash(x, y, 134) * 2 ** 31),
        pal = grass[region(x, y)]
      const edge = (dx, dy) => tile(z, x + dx, y + dy) !== kind
      if (kind === 'wall' || kind === 'floor') {
        const wall = kind === 'wall',
          sewer = gates[z - 1].sewer
        r(X, Y, 24, 24, wall ? '#171523' : sewer ? '#202f39' : '#332837')
        if (wall) {
          if (edge(0, 1) || edge(1, 0) || edge(-1, 0) || edge(0, -1)) {
            if (!sewer) {
              for (let a = 0; a < 3; a++)
                for (let b = 0; b < 2; b++) {
                  const u = X + 6 + b * 12,
                    v = Y + 4 + a * 8
                  e(u, v, 6, 4, '#221b2f')
                  e(u, v - 1, 5, 4, '#453958')
                  r(u - 3, v - 4, 5, 1, '#65577d')
                  r(u - 3, v - 3, 3, 1, '#857191')
                }
              continue
            }
            for (let a = 0; a < 3; a++)
              for (let b = 0; b < 2; b++)
                box(
                  X + b * 12,
                  Y + a * 8,
                  12,
                  8,
                  sewer ? '#334752' : '#493956',
                  sewer ? '#566970' : '#665673',
                  '#1e1b30',
                )
          }
        } else {
          for (let a = 0; a < 2; a++)
            for (let b = 0; b < 2; b++)
              box(
                X + b * 12,
                Y + a * 12,
                12,
                12,
                sewer ? '#536563' : '#605266',
                sewer ? '#647975' : '#786675',
                '#393444',
              )
          for (let n = 0; n < 26; n++) r(X + f(23), Y + f(24), 2, 1, f(2) ? '#211b343a' : '#d7c5ad20')
          if (edge(0, -1)) r(X, Y, 24, 6, '#110e244a')
          if (sewer && (edge(0, 1) || edge(1, 0) || edge(-1, 0))) {
            const bottom = edge(0, 1)
            for (let a = 0; a < 24; a++) {
              const size = 6 + f(3)
              if (bottom) {
                r(X + a, Y + 24 - size - 2, 1, size + 2, '#192936')
                r(X + a, Y + 24 - size, 1, size, '#206061')
                r(X + a, Y + 24 - f(size), 1, 1, '#40927e')
              } else {
                const u = edge(-1, 0) ? X : X + 24 - size
                r(u, Y + a, size, 1, '#206061')
                r(u + f(size), Y + a, 1, 1, '#40927e')
              }
            }
          }
          if (sewer && f(12) === 2) {
            e(X + 12, Y + 12, 10, 7, '#88957e')
            e(X + 12, Y + 12, 9, 6, '#19242a')
            for (let n = 0; n < 4; n++) r(X + 6 + n * 4, Y + 7, 2, 11, '#627268')
          }
        }
      } else if (kind === 'bridge') {
        r(X, Y, 24, 24, '#45242a')
        for (let n = 0; n < 3; n++) {
          const a = X + n * 8
          r(a + 1, Y, 7, 24, n % 2 ? '#9c5529' : '#b26b36')
          r(a + 1, Y, 1, 24, '#e4934d')
          for (let m = 0; m < 6; m++) r(a + 2 + f(5), Y + f(17), 1, 7, '#56292460')
          if (y % 3) r(a + 3, Y + 10, 2, 2, '#54302b')
        }
        if (edge(0, -1) || edge(0, 1)) {
          const yy = Y + (edge(0, -1) ? 1 : 17)
          box(X, yy, 24, 6, '#82432a', '#e68a40', '#39222a')
          box(X + 7, yy - 5, 10, 10, '#82432a', '#e68a40', '#39222a')
        }
      } else if (kind === 'water') {
        water.push([X, Y, f(100)])
        r(X, Y, 24, 24, '#178baf')
        const shores = [edge(-1, 0), edge(1, 0), edge(0, -1), edge(0, 1)]
        for (let a = 0; a < 24; a++) {
          const offset = Math.round(2 * Math.sin((y * 24 + a) * 0.25) + Math.sin(a * 0.48)) + f(2)
          for (let b = 0; b < 24; b++) {
            let d =
              Math.min(
                shores[0] ? b : 30,
                shores[1] ? 23 - b : 30,
                shores[2] ? a : 30,
                shores[3] ? 23 - a : 30,
              ) + offset
            if (d < 15)
              r(
                X + b,
                Y + a,
                1,
                1,
                d < 1
                  ? pal[1]
                  : d < 3
                    ? '#74452c'
                    : d < 5
                      ? '#524139'
                      : d < 6
                        ? '#90ead0'
                        : d < 10
                          ? '#25bfb6'
                          : '#18a7b6',
              )
          }
        }
        for (let a = 0; a < 18; a++) r(X + f(20), Y + f(24), 2 + f(4), 1, f(2) ? '#08668c60' : '#8efbed54')
        if (f(5) === 1) {
          e(X + 11, Y + 14, 6, 3, '#136c65')
          e(X + 11, Y + 13, 5, 3, '#5d9c33')
          r(X + 9, Y + 11, 5, 1, '#a1cf48')
          e(X + 14, Y + 11, 2, 2, '#ffb4c6')
          r(X + 13, Y + 10, 2, 2, '#fff')
        }
      } else {
        const sand = ['#b5783c', '#cf9147', '#dba353', '#e4b263', '#f5cd7a']
        const path = kind === 'path'
        const edges = [edge(-1, 0), edge(1, 0), edge(0, -1), edge(0, 1)]
        const bordering = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].map(([a, b]) => tile(z, x + a, y + b) === 'path')
        function sandy(a, b) {
          if (path) return true
          const d = Math.min(
            bordering[0] ? a : 30,
            bordering[1] ? 23 - a : 30,
            bordering[2] ? b : 30,
            bordering[3] ? 23 - b : 30,
          )
          return d < 3 + Math.sin((x * 24 + a + y * 24 + b) * 0.35) * 2 + f(3)
        }
        for (let a = 0; a < 24; a += 2)
          for (let b = 0; b < 24; b += 2) {
            const n =
              Math.sin((24 * x + a) * 0.14) +
              Math.sin((24 * y + b) * 0.19) +
              Math.sin((24 * (x + y) + a + b) * 0.085)
            const cols = sandy(a, b) ? sand : pal
            r(X + a, Y + b, 2, 2, cols[2 + Math.floor(n * 0.38 + f(10) * 0.09)])
          }
        for (let n = 0; n < 35; n++) {
          const a = f(22),
            b = f(24),
            cols = sandy(a, b) ? sand : pal
          r(X + a, Y + b, 1 + f(3), 1, cols[1 + f(4)])
          if (n < 7 && cols === pal) {
            l(X + a, Y + b, X + a - 1, Y + b - 2, pal[1])
            r(X + a + 1, Y + b - 2, 1, 2, pal[4])
            r(X + a + 2, Y + b - 3, 1, 2, pal[4])
          }
        }
        if (path) {
          for (let k = 0; k < 4; k++) {
            const a = X + 4 + f(16),
              b = Y + 3 + f(17),
              w = 1 + f(3)
            r(a - w, b, 2 * w, 2, sand[1])
            r(a - w, b, 2 * w, 1, sand[4])
          }
          if (Math.hypot(x, y) < 8) {
            for (let a = 0; a < 2; a++)
              for (let b = 0; b < 3; b++) {
                if (f(10) < (Math.hypot(x, y) < 3 ? 3 : 7)) continue
                const u = X + 1 + a * 12 + f(3),
                  v = Y + b * 8 + f(2),
                  w = 6 + f(5)
                r(u, v + 1, w, 5, '#ad723e')
                r(u + 1, v, w - 2, 7, '#bd884f')
                r(u, v + 1, w, 3, '#dbad73')
                r(u + 1, v, w - 2, 5, f(2) ? '#e0b77f' : '#e7be80')
                r(u + 1, v, w - 3, 1, '#ffda96')
              }
          }
          for (let k = 0; k < 4; k++) if (edges[k] && f(2)) r(X + f(22), Y + f(24), 2, 1, sand[0])
        }
        if (!path && f(8) === 0) for (let a = 0; a < 4; a++) r(X + f(23), Y + f(24), 2, 2, '#f9d24a')
      }
    }
  // Use a continuous bank across tile boundaries near the village.
  if (!z && cx >= 0 && cx < 3 && Math.abs(cy) <= 1) {
    const edgeRandom = rng(cx * 491 + cy)
    for (let j = 0; j < c.height; j++) {
      const v = cy * chunk + (j - 12) / T
      if (Math.abs(v) < 1.5 || Math.abs(v) > 8) continue
      const center = (river(v) - cx * chunk) * T + 12
      for (const sign of [-1, 1]) {
        const edge = Math.round(center + sign * (T * 2.08 + Math.sin(j * 0.3) * 1.5 + edgeRandom(3)))
        for (let i = -21; i <= 21; i++) {
          const x = edge + sign * i
          if (x < 0 || x >= c.width) continue
          const a = edgeRandom(12)
          const col =
            i < -9
              ? a
                ? '#178baf'
                : '#2ea0b8'
              : i < -4
                ? '#18a7b6'
                : i < -1
                  ? '#25bfb6'
                  : i === -1
                    ? '#90ead0'
                    : i < 2
                      ? '#524139'
                      : i < 5
                        ? '#86542e'
                        : i < 7
                          ? '#36712e'
                          : grass[4][(a % 3) + 1]
          r(x, j, 1, 1, col)
        }
      }
    }
  }
  if (ground.size > 100) ground.delete(ground.keys().next().value)
  const result = { c, water }
  ground.set(id, result)
  return result
}
const npclooks = [
  [1, 2, 0],
  [0, 1, 1],
  [3, 3, 1],
  [2, 4, 0],
  [2, 1, 2],
  [3, 0, 1],
  [0, 2, 0],
  [1, 0, 2],
]
export function npcLook(o) {
  const [hair, color, skin] = npclooks[o.id]
  return { hair, color, skin, dir: 0 }
}
const pos = new Map(),
  fx = [],
  bubbles = new Map()
export function effect(ev) {
  if (ev.type === 'chat') bubbles.set(ev.id, { ...ev, end: performance.now() + 4000 })
  else fx.push({ ...ev, start: performance.now() })
}
function interpolate(a, time) {
  const last = pos.get(a.id)
  if (!last || last.z !== a.z || Math.abs(last.x - a.x) > 2 || Math.abs(last.y - a.y) > 2) {
    pos.set(a.id, { x: a.x, y: a.y, z: a.z, ox: a.x, oy: a.y, start: -500 })
  } else if (last.x !== a.x || last.y !== a.y) {
    Object.assign(last, { ox: last.px ?? last.x, oy: last.py ?? last.y, x: a.x, y: a.y, start: time })
  }
  const b = pos.get(a.id),
    f = Math.min(1, (time - b.start) / (a.type === undefined ? 125 : 230))
  b.px = b.ox + (b.x - b.ox) * f
  b.py = b.oy + (b.y - b.oy) * f
  return { x: b.px, y: b.py, step: f === 1 ? 0 : 1 + (Math.abs(a.x + a.y) % 2) }
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
const view = document.querySelector('#view'),
  labels = document.querySelector('#labels')
let scale = 2,
  wx = 0,
  wy = 0
export function resolvePoint(x, y) {
  return [Math.round((x / scale - wx) / T), Math.round((y / scale - wy) / T)]
}
export function render(state, time) {
  const { me: p, players, mobs, id } = state,
    z = p.z
  const w = innerWidth,
    h = innerHeight
  scale = Math.max(1.35, Math.min(w / 602, h / 348, 3))
  if (scale >= 1.8 && scale < 2.35) scale = 2
  const W = Math.ceil(w / scale),
    H = Math.ceil(h / scale)
  if (view.width !== W || view.height !== H || labels.width !== w || labels.height !== h) {
    view.width = W
    view.height = H
    labels.width = w
    labels.height = h
  }
  const { ctx, r, e, l } = pen(view),
    ui = labels.getContext('2d')
  ui.clearRect(0, 0, w, h)
  const hero = interpolate({ ...p, id }, time)
  wx = Math.round(W / 2 - hero.x * T)
  wy = Math.round(H * 0.52 + 5 - hero.y * T)
  const X = (x) => Math.round(wx + x * T),
    Y = (y) => Math.round(wy + y * T)
  const left = Math.floor(-wx / T) - 3,
    right = Math.ceil((W - wx) / T) + 3,
    top = Math.floor(-wy / T) - 2,
    bottom = Math.ceil((H - wy) / T) + 6
  const sprites = [],
    texts = [],
    lights = []
  function text(str, x, y, color = '#fff', size = 14) {
    texts.push(() => {
      ui.font = 'bold ' + size + 'px Arial,sans-serif'
      ui.textAlign = 'center'
      ui.lineJoin = 'round'
      ui.lineWidth = 3.5
      ui.strokeStyle = '#1b1716'
      ui.strokeText(str, Math.round(x * scale), Math.round(y * scale))
      ui.fillStyle = color
      ui.fillText(str, Math.round(x * scale), Math.round(y * scale))
    })
  }
  for (let i = Math.floor(left / chunk); i <= Math.floor(right / chunk); i++)
    for (let j = Math.floor(top / chunk); j <= Math.floor(bottom / chunk); j++) {
      const { c, water } = terrain(z, i, j),
        x = X(i * chunk) - 12,
        y = Y(j * chunk) - 12
      ctx.drawImage(c, x, y)
      for (const [a, b, n] of water) {
        const f = (Math.floor(time / 140) + n) % 16
        if (f < 10) r(x + a + 4 + f, y + b + (n % 21), 3, 1, '#b3fffd')
      }
    }
  function shadow(x, y, a, b) {
    e(x, y, a, b, '#081b2636')
    e(x, y, a * 0.72, Math.floor(b * 0.7), '#14142738')
  }
  for (let i = left; i <= right; i++)
    for (let j = top; j <= bottom; j++) {
      const o = object(z, i, j)
      if (!o) continue
      const { type, data } = o,
        x = X(i),
        y = Y(j),
        s = Math.floor(hash(i, j, 7) * 6)
      if (type === 'npc') {
        sprites.push({ x, y, img: person(npcLook(data), 0, data.name), npc: data })
        continue
      }
      const img = prop(
        type,
        s,
        region(i, j),
        type === 'gate' ? +data.sewer : type === 'chest' ? +p.chests.includes(data) : data,
      )
      const tree = type === 'tree' || type === 'pine',
        house = type === 'house'
      if (tree) shadow(x + 5, y, 32, 12)
      else if (house) shadow(x + 6, y - 2, 78, 15)
      else if (type === 'fountain') shadow(x, y, 41, 12)
      else if (!['flowers', 'wheat'].includes(type)) shadow(x + 1, y, 13, 5)
      const base = type === 'fountain' ? y + 14 : y + 7
      if (['lamp', 'torch'].includes(type)) lights.push([x + 11, base - 32])
      if (type === 'crystal') lights.push([x, base - 14, '#975aff66'])
      sprites.push({ x, y, base, img, type, data, tree, house })
    }
  if (!z) {
    for (const [i, j, t] of [
      [-4.5, 1, 7],
      [-8, 2, 7],
      [6.5, -1, 8],
      [6, 3, 7],
    ]) {
      const a = i + Math.sin(time / 1400 + i) * 0.45
      sprites.push({ x: X(a), y: Y(j), img: beast(t, Math.floor(time / 450 + i + 50) % 2) })
    }
  }
  if (state.trap?.z === z) ctx.drawImage(icon('trap'), X(state.trap.x) - 12, Y(state.trap.y) - 12)
  for (const a of [...mobs, ...players]) {
    if (a.z !== z) continue
    const monster = a.type !== undefined,
      b = a.id === id ? hero : interpolate(a, time)
    const x = X(b.x),
      y = Y(b.y)
    if (a.boss) {
      const boss = bosses[z - 1]
      lights.push([x, y - 18, boss.color + '55'])
      for (const area of [a.zone, a.warning]) {
        if (!area) continue
        const warning = area === a.warning
        const color = warning ? '#ff6045' : boss.color
        for (const [i, j] of area.tiles) {
          const u = X(i), v = Y(j)
          r(u - 12, v - 12, T, T, color + (warning ? '70' : '48'))
          if (warning) {
            for (const d of [-12, 11]) {
              r(u + d, v - 12, 1, T, color)
              r(u - 12, v + d, T, 1, color)
            }
            r(u - 1, v - 6, 2, 8, '#ffe1a0')
            r(u - 1, v + 4, 2, 2, '#ffe1a0')
          } else if (z === 15 && area.stage === 3) {
            r(u - 11, v - 11, 22, 22, '#0f061c')
            r(u - 9, v - 9, 18, 1, color)
          } else {
            e(u, v, 5 + Math.round(2 * Math.sin(time / 160)), 3, color)
            e(u, v, 3, 2, '#201821')
          }
        }
      }
    } else if (monster && a.warning) {
      const u = X(a.warning.x),
        v = Y(a.warning.y)
      r(u - 36, v - 36, 72, 72, '#e424284d')
      for (const d of [-36, 35]) {
        r(u + d, v - 36, 1, 72, '#ff7461')
        r(u - 36, v + d, 72, 1, '#ff7461')
      }
      text('Unik!', u, v - 38, '#ffb4a1', 15)
    }
    sprites.push({
      x,
      y: y + (a.id === id ? 0.1 : 0),
      img: a.boss ? guardian(z, a.type, bosses[z - 1].color, Math.floor(time / 320) % 2)
        : a.hatch ? icon(z === 15 ? 'portal' : 'egg') : monster ? beast(a.type, Math.floor(time / 320) % 2) : person(a, b.step),
      actor: a,
      monster,
    })
  }
  sprites.sort((a, b) => a.y - b.y)
  for (const s of sprites) {
    const { x, img, type, npc, actor: a, monster } = s,
      y = Math.round(s.y)
    const base = s.base ?? y + 7
    if (!type) shadow(x, y + 5, 11, 4)
    if (
      (s.tree || s.house || type === 'fountain' || type === 'gate') &&
      y > Y(hero.y) &&
      Math.abs(x - X(hero.x)) < img.width * 0.43 &&
      base - img.height < Y(hero.y) + 3
    )
      ctx.globalAlpha = 0.43
    ctx.drawImage(img, x - img.width / 2, base - img.height)
    ctx.globalAlpha = 1
    if (type === 'house') {
      const u = x + (s.data ? 45 : -46),
        v = base - img.height
      for (let k = 0; k < 4; k++) {
        const t = (time / 130 + k * 9) % 36
        e(
          u + Math.sin(t * 0.21) * 3,
          v - 3 - t,
          3 + Math.floor(t / 10),
          4,
          'rgba(250,237,211,' + (0.4 - t / 95) + ')',
        )
      }
    }
    if (type === 'fountain') {
      for (let i = 0; i < 10; i++) {
        const t = (i * 17 + time / 60) % 12
        r(x + (i % 2 ? 1 : -1) * (10 + (i % 4) * 2), base - 39 + t, 1, 3, '#dbffff')
      }
      glow(ctx, x, base - 66, 19, '#7efffb96')
    }
    if ((type === 'gate' || type === 'exit') && Math.hypot(x - X(hero.x), y - Y(hero.y)) > 28)
      text(type === 'exit' ? 'Wyjście' : s.data.name, x, y - 23, '#ffe19a')
    if (type === 'chest' && !s.data) {
      const dy = Math.sin(time / 300) * 2
      r(x - 1, y - 22 + dy, 1, 7, golden)
      r(x - 4, y - 19 + dy, 7, 1, golden)
    }
    if (npc) {
      text(npc.name, x, y - 34, '#ffe49a', 15)
      const mark = npcMark(p, npc.id)
      const yy = y - 51 + Math.round(Math.sin(time / 320))
      e(x, yy, 6, 6, '#2b1d16')
      text(mark, x, yy + 5 / scale, markColors[mark], 15)
    }
    if (a) {
      const mine = a.id === id,
        yy = y - (a.boss ? 51 : monster ? 29 : 36)
      const bubble = bubbles.get(a.id)
      text(
        a.name + (monster ? ' • ' + a.level : ''),
        x,
        yy - 3,
        a.boss ? bosses[z - 1].color : monster ? '#ffcdab' : mine ? '#fff' : '#9cffff',
        monster ? 12 : 15,
      )
      r(x - 12, yy, 24, 4, '#161922')
      r(x - 11, yy + 1, Math.ceil((22 * a.hp) / a.max), 2, monster ? '#f34346' : '#56ed64')
      if (a.burn) text('🔥', x + 17, yy, '#fb8', 13)
      if (bubble?.end > time) text(bubble.text.slice(0, 52), x, yy - 16, '#fff7b2')
    }
  }
  if (z) {
    r(0, 0, W, H, '#0e061f4a')
    glow(ctx, X(hero.x), Y(hero.y), 110, '#ffca7033')
  }
  for (const [x, y, col] of lights)
    glow(ctx, x, y, (z ? 60 : 26) + Math.sin(time * 0.008) * 2, col || '#ffc34780')
  for (let i = fx.length - 1; i >= 0; i--) {
    const ev = fx[i],
      t = (time - ev.start) / 750
    if (t >= 1) {
      fx.splice(i, 1)
      continue
    }
    const x = X(ev.x),
      y = Y(ev.y) - 10
    if (ev.kind === 'slash') {
      if (t < 0.35)
        for (let a = 0; a < 13; a++) {
          const angle = Math.atan2(ev.ty - ev.y, ev.tx - ev.x) + t * 7 - a * 0.095 - 0.5
          r(x + Math.cos(angle) * 19, y + Math.sin(angle) * 16, 2, 2, '#fff9cf')
        }
    } else if (ev.kind === 'arrow' || ev.kind === 'frost') {
      const u = Math.min(1, t * 3)
      const dx = X(ev.tx) - x, dy = Y(ev.ty) - 10 - y
      if (u < 1) l(x + dx * u, y + dy * u, x + dx * (u - 0.18), y + dy * (u - 0.18),
        ev.kind === 'frost' ? '#4efcff' : '#ffe094', 2)
    } else if (ev.kind === 'bolt') {
      const u = Math.min(1, t * 3),
        a = x + (X(ev.tx) - x) * u,
        b = y + (Y(ev.ty) - 10 - y) * u
      if (t < 0.55) {
        glow(ctx, a, b, 24, '#ff6a00')
        e(a, b, 5, 5, '#ff9b11')
        e(a, b, 3, 3, '#fffba1')
      }
    } else {
      const col =
        { heal: '#7effac', mana: '#65daff', level: golden, loot: golden, hurt: '#ff6066' }[ev.kind] || '#fff'
      text(ev.text, x, y - 14 - t * 28, col, 17)
      if (t < 0.55)
        for (let j = 0; j < 10; j++)
          r(x + Math.sin(j * 64) * t * 36, y + Math.cos(j * 64) * t * 36, 2, 2, col)
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (hash(i, 1) * W + time / 160) % W,
      y = hash(i, 2) * H + Math.sin(i + time / 1500) * 5
    if (Math.sin(time / 650 + i) > 0) r(x, y, 1, 1, '#fff7a4be')
  }
  texts.forEach((f) => f())
}
const golden = '#ffe46f'
const maps = new Map()
const fog = new Map()
let fogToken
export function explore(p, token) {
  if (fogToken !== token) {
    fog.clear()
    fogToken = token
  }
  const key = 'atlas-' + token + '-' + p.z
  const size = p.z ? 101 : 305
  const radius = p.z ? 11 : 17
  if (!fog.has(p.z)) {
    const mask = canvas(size)
    const { ctx, r } = pen(mask)
    r(0, 0, size, size, p.z ? '#11111dfd' : '#151720bb')
    ctx.globalCompositeOperation = 'destination-out'
    const seen = new Set(JSON.parse(localStorage.getItem(key) || '[]'))
    for (const cell of seen) {
      const [x, y] = cell.split(',').map(Number)
      pen(mask).e(x, y, radius, radius, '#fff')
    }
    fog.set(p.z, { mask, seen })
  }
  const { mask, seen } = fog.get(p.z)
  const x = Math.floor(size / 2) + 4 * Math.round(p.x / 4),
    y = Math.floor(size / 2) + 4 * Math.round(p.y / 4)
  const cell = x + ',' + y
  if (seen.has(cell)) return
  seen.add(cell)
  pen(mask).e(x, y, radius, radius, '#fff')
  localStorage.setItem(key, JSON.stringify([...seen]))
}
function mapBase(z) {
  if (maps.has(z)) return maps.get(z)
  const radius = z ? 50 : 152,
    size = radius * 2 + 1
  const c = canvas(size),
    { r } = pen(c)
  for (let x = -radius; x <= radius; x++)
    for (let y = -radius; y <= radius; y++) {
      const o = object(z, x, y),
        kind = tile(z, x, y)
      let col =
        { path: '#dcb363', bridge: '#b68442', water: '#2081a2', wall: '#1a1823', floor: '#8d7370' }[kind] ||
        grass[region(x, y)][1 + Math.floor(hash(x, y, 6) * 3)]
      if (!z && kind !== 'water' && !walk(z, x, y)) col = '#214827'
      if (o?.type === 'house') col = '#a4512a'
      r(x + radius, y + radius, 1, 1, col)
    }
  for (let x = -radius; x <= radius; x++)
    for (let y = -radius; y <= radius; y++) {
      const o = object(z, x, y)
      if (o?.type === 'house') r(x + radius - 2, y + radius - 3, 5, 4, o.data ? '#617591' : '#c3552b')
    }
  maps.set(z, c)
  return c
}
export function drawMap(c, state, full) {
  const { me: p, players } = state,
    z = p.z
  const { r, e, ctx } = pen(c),
    base = mapBase(z),
    w = c.width,
    mid = (base.width - 1) / 2,
    d = full ? base.width : 45
  r(0, 0, w, w, '#19547b')
  ctx.drawImage(base, full ? 0 : p.x + mid - 22, full ? 0 : p.y + mid - 22, d, d, 0, 0, w, w)
  if (full && fog.has(z)) ctx.drawImage(fog.get(z).mask, 0, 0, w, w)
  const X = (x) => Math.round(w / 2 + ((x - (full ? 0 : p.x)) * w) / d),
    Y = (y) => Math.round(w / 2 + ((y - (full ? 0 : p.y)) * w) / d)
  for (const o of z ? [{ x: 0, y: -2 }] : [...gates, ...npcs]) {
    const x = X(o.x),
      y = Y(o.y)
    e(x, y, 5, 5, '#251824')
    const mark = o.role && npcMark(p, o.id)
    e(x, y, 3, 3, mark ? markColors[mark] : '#e88bff')
    if (mark && full) {
      ctx.font = 'bold 14px Arial'
      ctx.lineWidth = 3
      ctx.strokeStyle = '#211019'
      ctx.fillStyle = markColors[mark]
      ctx.strokeText(mark, x + 3, y - 4)
      ctx.fillText(mark, x + 3, y - 4)
    }
  }
  if (!full)
    for (const m of state.mobs) {
      const x = X(m.x),
        y = Y(m.y)
      e(x, y, 3, 3, '#451427')
      e(x, y, 2, 2, '#fb5147')
    }
  for (const target of mapGoals(p, state.mobs)) {
    const x = X(target.x), y = Y(target.y)
    const size = full ? 10 : 7
    for (const sign of [-1, 1]) {
      for (const axis of [-1, 1]) {
        for (let i = 0; i <= size; i++) {
          const u = x + sign * i, v = y + axis * (size - i)
          r(u - 1, v - 1, 3, 3, '#4efafa')
        }
      }
    }
  }
  for (const a of players)
    if (a.z === z) {
      const x = X(a.x),
        y = Y(a.y)
      e(x, y, 7, 7, '#1e1930')
      e(x, y, 5, 5, a.id === state.id ? '#fff' : '#56edff')
      e(x, y, 3, 3, a.id === state.id ? '#ff8729' : '#287cfd')
    }
}
