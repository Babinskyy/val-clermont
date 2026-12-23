// Hand-drawn pixel primitives. All dimensions below are in source pixels.
export function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export function pen(c) {
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  const r = (x, y, w, h, col) => {
    ctx.fillStyle = col
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h))
  }
  function e(x, y, a, b, col) {
    for (let i = -b; i <= b; i++) {
      const n = Math.round(a * Math.sqrt(1 - (i / (b + 0.2)) ** 2))
      r(x - n, y + i, n * 2 + 1, 1, col)
    }
  }
  function l(x, y, u, v, col, w = 1) {
    const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
    for (let i = 0; i <= n; i++)
      r(Math.round(x + ((u - x) * i) / n), Math.round(y + ((v - y) * i) / n), w, w, col)
  }
  function box(x, y, w, h, base, light, dark) {
    r(x, y, w, h, dark)
    r(x + 1, y + 1, w - 2, h - 2, base)
    r(x + 1, y + 1, w - 2, 1, light)
    r(x + 1, y + 1, 1, h - 2, light)
  }
  return { r, e, l, box, ctx }
}
export function rng(seed) {
  let n = seed | 0
  return (max) => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0
    return Math.floor(((n >>> 0) / 4294967296) * max)
  }
}
const cache = new Map()
function art(id, w, h, draw) {
  if (cache.has(id)) return cache.get(id)
  const c = canvas(w, h)
  draw(pen(c))
  cache.set(id, c)
  return c
}
const ink = '#201a24',
  wood = '#784024',
  oak = '#ac6331',
  light = '#e79a49',
  gold = '#ffd570',
  stone = '#86828a'
const leaves = [
  ['#102f2e', '#154337', '#1b5836', '#287337', '#409334', '#66af35', '#97cb41', '#c7de57'],
  ['#152e2b', '#174333', '#215a35', '#367831', '#579331', '#80b832', '#a9ce41', '#d4e753'],
  ['#102f31', '#134436', '#175b3d', '#247540', '#329044', '#51aa43', '#75c549', '#a3da5d'],
  ['#20283e', '#273e53', '#385e72', '#548199', '#7ca8bd', '#a9cddd', '#d1e6e8', '#f4faff'],
  ['#331c2d', '#552639', '#783038', '#a23d32', '#c6552c', '#e07a31', '#ffa941', '#ffdc6b'],
  ['#281c38', '#452446', '#69365a', '#944169', '#b55a79', '#d58491', '#eea894', '#ffcf98'],
]
function tuft(p, x, y, w, h, base, pal, rand) {
  const { e, r, l } = p
  e(x, y, w, h, pal[0])
  for (let i = 0; i < 18; i++) {
    const a = rand(63) / 10
    e(x + Math.cos(a) * (w - 2), y + Math.sin(a) * (h - 2), 3 + rand(2), 3, pal[0])
  }
  e(x, y - 1, w, h - 1, pal[base])
  for (let i = 0; i < w * h * 0.73; i++) {
    const a = rand(w * 2) - w,
      b = rand(h * 2) - h
    if ((a * a) / w / w + (b * b) / h / h > 1) continue
    const ix =
      base + (b < h * 0.52 ? 1 : 0) + (b + a * 0.35 < 0 ? 1 : 0) + (b + a * 0.4 < -h * 0.45 ? 1 : 0) + rand(2)
    const col = pal[Math.min(ix, 7)]
    r(x + a, y + b, 2 + rand(3), 2, col)
    if (rand(2)) l(x + a - 1, y + b, x + a + 1, y + b - 2, col)
    if (rand(5) === 0) r(x + a, y + b - 1, 2, 1, pal[Math.min(ix + 1, 7)])
  }
}
function tree(s, pine, pal) {
  return art('tree' + s + pine + pal, 84, 100, (p) => {
    const { l, e, r } = p,
      f = rng(3327 + s * 53),
      colors = leaves[pal]
    for (let i = 0; i < 6; i++) {
      const d = (i % 2 ? -1 : 1) * (6 + f(12))
      l(39, 81, 39 + d, 93 + f(4), ink, 4)
      l(40, 81, 40 + d, 93, wood, 3)
    }
    for (let i = 0; i < 17; i++) {
      const h = f(9)
      l(
        34 + i,
        60,
        34 + i,
        92 + h / 3,
        [ink, '#553024', wood, oak, wood, '#4e2e25'][i === 0 || i === 16 ? 0 : 1 + f(5)],
        1,
      )
    }
    l(36, 88, 36, 77, '#ce8040', 2)
    l(46, 91, 47, 83, ink)
    l(40, 85, 27, 73, ink, 4)
    l(41, 85, 28, 73, oak, 2)
    if (pine) {
      for (let j = 0; j < 5; j++) {
        const w = 30 - j * 4
        for (let i = w; i >= 0; i--) {
          const y = 43 - j * 9 + i
          r(41 - i, y, 2 * i + 1, 4, colors[0])
          r(42 - i, y, 2 * i - 1, 3, colors[1])
          for (let a = -i; a < i; a += 4) {
            const dy = f(6)
            l(42 + a, y + dy, 42 + a + Math.sign(a) * 3, y + dy + 3, colors[2 + f(3) + (a < 0 ? 1 : 0)], 2)
          }
        }
      }
      return
    }
    for (const [x, y, w, h, b] of [
      [39, 53, 31, 25, 1],
      [24, 63, 16, 12, 1],
      [60, 60, 15, 12, 1],
      [44, 64, 15, 14, 1],
      [18, 46, 13, 14, 2],
      [64, 42, 13, 16, 1],
      [39, 46, 17, 15, 2],
      [27, 31, 16, 15, 3],
      [53, 28, 16, 14, 2],
      [39, 20, 13, 12, 3],
    ])
      tuft(p, x + f(4) - 2, y + f(5) - 2, w, h, b, colors, f)
  })
}
function house(blue) {
  return art('house' + blue, 156, 128, (p) => {
    const { l, e, r, box } = p,
      f = rng(234 + blue)
    const roof = blue
      ? ['#172031', '#253044', '#304769', '#406294', '#5984b1', '#86a7c7']
      : ['#381d25', '#60232a', '#902b24', '#ba3c23', '#dd592e', '#fa8b42']
    // stone foundation and timber framing
    box(11, 54, 134, 69, '#b66d40', '#ffc675', ink)
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 12; j++) {
        const x = 13 + j * 11,
          y = 65 + i * 8
        box(
          x,
          y,
          11,
          8,
          i >= 5 ? ['#706773', '#847779', '#99897e'][f(3)] : ['#e3ac68', '#d79a5b', '#e6b874'][f(3)],
          i >= 5 ? '#b9aaa0' : '#ffce87',
          i >= 5 ? '#493943' : '#bf7943',
        )
      }
    }
    function beam(x, y, w, h) {
      box(x, y, w, h, wood, light, ink)
      for (let i = 0; i < (w * h) / 16; i++)
        r(x + 1 + f(w - 3), y + 1 + f(h - 3), 2, 2, f(2) ? oak : '#4b2824')
    }
    beam(10, 104, 136, 6)
    for (const x of [11, 50, 99, 138]) beam(x, 57, 7, 61)
    for (const x of [20, 107]) {
      box(x, 76, 28, 27, wood, light, ink)
      box(x + 3, 78, 22, 22, '#ffb32e', '#af5425', ink)
      for (let i = 0; i < 4; i++) {
        r(x + 5 + i * 5, 80, 3, 14, '#ffe05c')
        r(x + 5 + i * 5, 82 + f(6), 3, 6, '#fff694')
      }
      r(x + 13, 78, 2, 22, wood)
      r(x + 3, 87, 22, 2, wood)
      beam(x - 2, 99, 32, 5)
      for (let i = 0; i < 11; i++) e(x + f(28), 100 - f(3), 2, 2, '#34542b')
      for (let i = 0; i < 10; i++) e(x + f(28), 98 - f(3), 1, 1, f(2) ? '#ff6960' : gold)
    }
    // layered courses of curved roof tiles
    for (let j = 0; j < 10; j++) {
      const y = 9 + j * 6,
        edge = 18 - Math.floor(j * 1.6)
      r(edge, y, 156 - 2 * edge, 11, roof[0])
      for (let x = edge + 2; x < 148 - edge; x += 9) {
        const shade = f(5) === 1 ? 1 : 0
        r(x, y, 9, 10, roof[1])
        r(x, y, 8, 8, roof[2 + shade])
        r(x + 1, y, 6, 6, roof[3 + shade])
        r(x + 2, y, 2, 6, roof[4])
        r(x + 1, y + 7, 6, 1, roof[4])
        r(x + 2, y + 7, 3, 1, roof[5])
      }
    }
    beam(2, 70, 152, 6)
    beam(16, 6, 124, 6)
    for (const side of [-1, 1]) {
      const x = side < 0 ? 17 : 133
      l(x, 7, x + side * 15, 69, ink, 6)
      l(x + 1, 8, x + side * 15 + 1, 69, oak, 4)
      l(x + 1, 8, x + side * 15 + 1, 69, light, 1)
    }
    // stone chimney
    const cx = blue ? 115 : 24
    box(cx, 3, 16, 27, stone, '#c6af94', ink)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) box(cx + 1 + j * 7, 4 + i * 5, 7, 5, '#96786c', '#d4ac8b', '#56414a')
    box(cx - 2, 0, 20, 7, '#8e7472', '#e1b688', ink)
    // projecting gable
    for (let i = 0; i <= 38; i++) {
      r(78 - i, 30 + i, 1, 46 - i, wood)
      r(78 + i, 30 + i, 1, 46 - i, wood)
      r(78 - i, 34 + i, 1, 39 - i, '#e1a15e')
      r(78 + i, 34 + i, 1, 39 - i, '#e1a15e')
    }
    beam(75, 34, 6, 43)
    beam(43, 70, 70, 6)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = 74 + side * 42
        l(74, 21 + j * 4, x, 63 + j * 4, ink, 8)
        l(75, 21 + j * 4, x + 1, 63 + j * 4, j === 2 ? oak : roof[3], 6)
        l(75, 21 + j * 4, x + 1, 63 + j * 4, j === 2 ? light : roof[5], 2)
      }
    }
    e(78, 56, 11, 11, ink)
    e(78, 56, 9, 9, oak)
    e(78, 56, 7, 7, wood)
    e(78, 56, 6, 6, '#ffcf49')
    r(77, 49, 2, 14, wood)
    r(71, 55, 14, 2, wood)
    for (let i = 0; i < 4; i++) {
      const c = [ink, '#a28b77', '#50302a', ink][i]
      e(78, 93, 19 - 2 * i, 18 - 2 * i, c)
      r(59 + 2 * i, 93, 39 - 4 * i, 28, c)
    }
    for (let i = -12; i <= 12; i++) {
      const y = 94 - Math.round(Math.sqrt(144 - i * i))
      r(78 + i, y, 1, 119 - y, i % 5 === 0 ? '#472422' : i % 3 === 0 ? oak : wood)
    }
    for (const y of [94, 112]) box(66, y, 25, 4, '#53434a', '#938078', ink)
    e(86, 104, 3, 3, ink)
    e(86, 103, 2, 2, gold)
    for (let i = 0; i < 2; i++) box(59 - i * 3, 118 + i * 5, 39 + 6 * i, 6, stone, '#d7c4a4', '#41303a')
    // guild pennant
    const x = blue ? 132 : 5
    beam(x - 3, 73, 24, 5)
    for (let i = 0; i < 16; i++)
      r(
        x + i,
        78,
        1,
        28 - Math.floor(Math.abs(8 - i) * 0.8),
        i === 0 || i === 15 ? ink : i === 1 || i === 14 ? gold : blue ? '#245595' : '#a42432',
      )
    r(x, 79, 16, 2, gold)
    if (blue) {
      r(x + 7, 85, 3, 12, '#fff0c1')
      r(x + 3, 89, 11, 3, '#fff0c1')
    } else {
      l(x + 12, 85, x + 5, 95, '#fff4d2', 2)
      l(x + 4, 91, x + 10, 96, gold, 2)
    }
  })
}
function fountain() {
  return art('fountain', 86, 78, ({ r, l, e, box }) => {
    const f = rng(63)
    function basin(x, y, w, h) {
      for (const [dy, sh, col] of [
        [7, 0, ink],
        [5, 1, '#595465'],
        [2, 1, '#8c8590'],
        [0, 1, '#d6ceae'],
        [0, 4, '#61596b'],
        [1, 6, '#196383'],
        [2, 7, '#1ab4c1'],
        [3, 9, '#52dce1'],
      ])
        e(x, y + dy, w - sh, h - Math.floor(sh * 0.63), col)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          dx = Math.cos(a),
          dy = Math.sin(a)
        l(x + (w - 4) * dx, y + (h - 3) * dy, x + (w - 1) * dx, y + (h - 1) * dy, '#80747a')
        if (dy > 0) l(x + w * dx, y + h * dy, x + w * dx, y + h * dy + 6, '#463c4e')
      }
      for (let i = 0; i < w; i++) {
        const a = f(63) / 10
        r(x + Math.cos(a) * f(w - 8), y + Math.sin(a) * f(h - 4), 3, 1, i % 3 ? '#a2ffeb' : '#ffffff')
      }
    }
    basin(43, 51, 40, 18)
    box(35, 25, 17, 31, stone, '#c2b9a2', ink)
    basin(43, 27, 22, 10)
    for (const i of [-16, -9, 9, 16]) {
      const x = 43 + i,
        y = 33 + Math.floor((16 - Math.abs(i)) * 0.7)
      l(x, y, x + i * 0.32, 54, '#047fa8', 4)
      l(x, y, x + i * 0.32, 54, '#60e7eb', 3)
      l(x, y, x + i * 0.32, 54, '#bdfffc')
      e(x + i * 0.32 + 2, 55, 5, 2, '#d4fffa')
    }
    e(43, 24, 7, 4, ink)
    e(43, 23, 6, 4, '#a28c78')
    for (let i = -5; i <= 5; i++) {
      const y = Math.abs(i) * 2
      r(43 + i, y, 1, 23 - 2 * y, ink)
      r(43 + i, y + 2, 1, 19 - 2 * y, i < 0 ? '#83fffb' : '#00bedd')
    }
    l(42, 4, 42, 13, '#fff')
  })
}
export function prop(type, s = 0, biome = 4, data = 0) {
  const pal = biome === 2 ? 3 : [6, 8].includes(biome) ? 4 : biome === 0 ? 5 : s % 3
  if (type === 'pine' || type === 'tree') return tree(s, type === 'pine', pal)
  if (type === 'house') return house(data)
  if (type === 'fountain') return fountain()
  return art(type + '_' + s + '_' + pal + '_' + data, 48, 54, (p) => {
    const { r, l, e, box } = p,
      f = rng(s * 4567 + 45)
    if (type === 'bush') {
      tuft(p, 16, 42, 11, 8, 1, leaves[pal], f)
      tuft(p, 31, 42, 10, 9, 2, leaves[pal], f)
      tuft(p, 23, 35, 10, 8, 3, leaves[pal], f)
      for (let i = 0; i < 9; i++) e(12 + f(24), 32 + f(14), 1, 1, '#f75143')
    } else if (type === 'rock' || type === 'wall') {
      for (let j = 0; j < (type === 'wall' ? 5 : 2); j++) {
        const x = j ? 15 + f(19) : 23,
          y = type === 'wall' ? 44 - f(19) : 44 + j * 4,
          w = !j || type === 'wall' ? 13 : 6
        e(x, y, w, Math.floor(w * 0.69), ink)
        e(x, y - 1, w - 1, Math.floor(w * 0.62), '#515360')
        e(x - 2, y - 3, w - 3, Math.floor(w * 0.45), '#858491')
        r(x - 6, y - 6, 7, 2, '#bbb5ac')
        r(x - 7, y - 4, 2, 2, '#cfbfa7')
      }
    } else if (type === 'fence') {
      for (const y of [36, 44]) box(10, y, 28, 6, oak, light, '#4b3024')
      box(19, 30, 9, 23, wood, oak, ink)
      box(19, 29, 9, 6, oak, '#ffc075', ink)
      r(22, 38, 2, 2, '#382124')
    } else if (type === 'barrel') {
      e(24, 43, 11, 10, ink)
      box(14, 32, 21, 18, oak, light, ink)
      for (let i = 17; i < 34; i += 4) r(i, 34, 1, 16, wood)
      for (const y of [36, 45]) box(13, y, 23, 4, '#615c63', '#a39d92', ink)
      e(24, 32, 10, 4, ink)
      e(24, 32, 9, 3, light)
      e(24, 32, 7, 2, wood)
    } else if (type === 'flowers' || type === 'wheat') {
      for (let i = 0; i < 16; i++) {
        const x = 11 + f(26),
          y = 38 + f(15),
          a = f(5)
        l(x, y, x - 2, y - 6, '#326433')
        l(x, y - 1, x + 3, y - 4, '#98c742')
        if (type === 'wheat') {
          l(x, y, x + 2, y - 14, '#b8822c')
          l(x, y - 8, x + 2, y - 13, '#ffce54', 2)
          continue
        }
        if (a === 4) continue
        const color = [
          ['#ffdc3c', '#fffbd5'],
          ['#ff6960', '#fff2c3'],
          ['#ac80ff', '#ffbfeb'],
        ][s % 3][a % 2]
        r(x - 2, y - 6, 5, 2, color)
        r(x - 1, y - 7, 3, 4, color)
        r(x, y - 6, 1, 2, '#f99e25')
      }
    } else if (type === 'lamp' || type === 'torch') {
      box(21, 9, 6, 44, wood, oak, ink)
      box(19, 44, 10, 8, stone, '#ad9a81', ink)
      l(24, 21, 36, 9, ink, 3)
      l(24, 20, 36, 8, oak, 2)
      box(17, 6, 25, 5, wood, light, ink)
      box(34, 9, 3, 7, wood, oak, ink)
      box(29, 15, 13, 16, oak, light, ink)
      r(31, 17, 9, 11, '#ffb62b')
      r(33, 18, 5, 9, '#fff587')
      r(35, 20, 2, 6, '#fff')
      box(28, 13, 15, 5, ink, '#76514a', ink)
      e(35, 31, 2, 2, ink)
    } else if (type === 'sign') {
      box(21, 22, 6, 31, wood, light, ink)
      for (const [x, y, d] of [
        [9, 23, 1],
        [10, 33, -1],
      ]) {
        box(x, y, 28, 10, oak, light, ink)
        for (let i = 0; i < 5; i++) r(d > 0 ? x + 27 + i : x - i, y + i, 1, 10 - i * 2, ink)
        for (let i = 0; i < 4; i++) r(d > 0 ? x + 26 + i : x - i + 1, y + i + 1, 1, 8 - i * 2, oak)
        r(x + 6, y + 4, 14, 2, wood)
        r(x + 3, y + 3, 2, 2, ink)
      }
    } else if (type === 'chest') {
      box(10, 31, 28, 20, '#9b4621', gold, ink)
      for (const x of [14, 31]) box(x, 31, 4, 20, '#d88924', gold, ink)
      r(11, 39, 26, 3, ink)
      box(20, 38, 8, 7, '#ffb52e', gold, ink)
      if (data) r(11, 31, 26, 10, ink)
    } else if (type === 'gate') {
      if (data) {
        e(24, 45, 17, 8, ink)
        e(24, 44, 16, 7, stone)
        e(24, 44, 14, 6, ink)
        for (let i = -10; i <= 10; i += 4) r(23 + i, 39, 2, 11, stone)
      } else {
        e(24, 40, 23, 13, ink)
        e(24, 32, 18, 17, ink)
        e(24, 32, 17, 16, stone)
        for (let j = 0; j < 9; j++)
          e(24 + Math.cos(j * 0.39) * 17, 43 - Math.sin(j * 0.39) * 20, 6, 6, j % 2 ? '#716777' : '#908690')
        e(24, 42, 12, 15, '#332637')
        r(12, 40, 25, 12, '#332637')
        e(24, 42, 10, 12, '#131421')
        for (let i = 0; i < 3; i++) r(13 - i, 45 + i * 3, 23 + i * 2, 2, '#605468')
      }
    } else if (type === 'bones') {
      e(23, 47, 10, 5, '#261e28aa')
      for (let i = 0; i < 5; i++) {
        const a = 12 + f(16),
          b = 44 + f(7)
        l(a, b, a + 5, b - 3, '#b09977', 2)
        r(a, b, 2, 2, '#efe0b3')
      }
      e(21, 43, 6, 6, ink)
      e(21, 42, 5, 5, '#aca592')
      e(20, 40, 4, 3, '#e1d4ad')
      r(17, 42, 3, 3, ink)
      r(22, 42, 3, 3, ink)
      r(19, 46, 5, 3, '#dfcea1')
      r(21, 46, 1, 3, ink)
    } else if (type === 'mushroom') {
      for (const [x, y] of [
        [17, 47],
        [25, 42],
        [30, 50],
      ]) {
        r(x - 1, y - 7, 3, 8, '#e3b780')
        e(x, y - 8, 5, 3, ink)
        e(x, y - 9, 5, 3, '#ce4533')
        r(x - 2, y - 11, 2, 2, '#ffb986')
        r(x + 1, y - 9, 2, 2, '#fff2bb')
      }
    } else if (type === 'crystal') {
      e(23, 48, 13, 5, '#322b44')
      for (const [x, h, d] of [
        [23, 23, 0],
        [28, 14, 4],
        [18, 10, -4],
      ]) {
        for (let i = 0; i < h; i++) {
          const a = x + (d * i) / h,
            w = Math.min(h - i, 4)
          r(a - w, 49 - i, 2 * w, 1, '#5632a5')
          r(a - w, 49 - i, w, 1, '#ac6eff')
          r(a - w, 49 - i, 1, 1, '#f3c7ff')
        }
      }
    } else if (type === 'exit') {
      for (let i = 0; i < 6; i++) box(13, 15 + i * 6, 22, 4, oak, light, ink)
      for (const x of [14, 30]) box(x, 12, 4, 41, wood, light, ink)
    }
  })
}
const hairs = [
  ['#57271e', '#8d411e', '#ce6a2c', '#f69c43'],
  ['#6b361d', '#be7724', '#ffbf41', '#ffea7f'],
  ['#242137', '#383350', '#625979', '#907b99'],
  ['#525166', '#9ba0b6', '#d0d5df', '#ffffff'],
]
const skins = [
  ['#b46543', '#eea56a', '#ffcf90'],
  ['#8e4231', '#c87645', '#ec995e'],
  ['#632f29', '#994932', '#cb7349'],
]
export const outfits = [
  ['#1a3469', '#245abb', '#438cfa', '#86dafa'],
  ['#782236', '#b3263c', '#f34b4c', '#ff9462'],
  ['#10403a', '#147353', '#38b779', '#8af398'],
  ['#472571', '#7842a2', '#b866df', '#f59afc'],
  ['#793717', '#c56914', '#f7a922', '#ffe576'],
]
function stamp({ r }, x, y, rows, col) {
  rows.forEach((row, j) =>
    [...row].forEach((a, i) => {
      if (col[a]) r(x + i, y + j, 1, 1, col[a])
    }),
  )
}
const face = [
  '       ##    ##     ',
  '    ###bb####b#  #  ',
  '  ##bbcbbbbbbab##b# ',
  ' #abcccbcdccbbbbba# ',
  ' #bccddccbbcccbbaa# ',
  '##bccbbbcbbbbbbbbba#',
  '#abbbbcbbbaacbbaaba#',
  '#abbbaabbassabbaaab#',
  '#abaasabasffsaastba#',
  ' #aaffsafffffffstaa#',
  ' #asff##ffff##ffsa# ',
  ' #asff#wffff#wffsa# ',
  ' #stff##ffff##ffts# ',
  '  #sfffffssfffffs#  ',
  '   #ssffffffffffs#  ',
  '    ##sssssssss##   ',
  '      #########     ',
]
export function person(a, step = 0, npc = '', portrait = false) {
  const { hair, color, skin } = a,
    dir = portrait ? 0 : a.dir
  return art(['hero', hair, color, skin, dir, step, npc, portrait].join('/'), 36, 38, (p) => {
    const { r, l, e, box } = p,
      [aa, b, c, d] = hairs[hair],
      [t, s, f] = skins[skin],
      [u, v, w, q] = outfits[color]
    const y = step ? 1 : 0
    const metal = '#68738c',
      silver = '#ced5df'
    e(17, 26, 10, 8, ink)
    r(9, 20, 17, 13, u)
    for (const i of [0, 1]) {
      const x = 11 + i * 8,
        h = step === i + 1 ? 2 : 0
      box(x, 29 - h, 7, 8, '#492528', wood, ink)
      r(x + 1, 34 - h, 4, 1, oak)
    }
    box(10, 19 + y, 15, 13, v, w, ink)
    r(13, 23 + y, 8, 5, metal)
    r(14, 24 + y, 5, 3, silver)
    box(10, 28 + y, 15, 4, wood, oak, ink)
    box(15, 27 + y, 5, 5, oak, gold, ink)
    for (const x of [6, 22]) {
      box(x + 1, 23 + y, 6, 8, wood, oak, ink)
      box(x, 20 + y, 8, 7, npc ? v : metal, npc ? q : silver, ink)
      r(x + 1, 21 + y, 4, 2, npc ? w : '#f9ffff')
      box(x + 1, 27 + y, 6, 5, t, f, ink)
    }
    if (!npc && !portrait) {
      l(26, 28 + y, 33, 16 + y, ink, 3)
      l(26, 27 + y, 33, 15 + y, silver, 2)
      l(26, 27 + y, 33, 15 + y, '#fff')
      l(24, 25 + y, 31, 29 + y, ink, 2)
      l(24, 25 + y, 31, 29 + y, gold)
    }
    if (npc === 'Mira' || npc === 'Nela' || npc === 'Alda' || npc === 'Ida') {
      for (const x of [7, 24]) {
        box(x, 10 + y, 5, 16, b, c, ink)
        r(x + 1, 22 + y, 3, 2, w)
      }
    }
    stamp(p, 8 + (dir === 1 ? -2 : dir === 2 ? 2 : 0), 4 + y, face, {
      '#': ink,
      a: aa,
      b,
      c,
      d,
      t,
      s,
      f,
      w: '#fff',
    })
    if (dir === 3) {
      e(17, 15 + y, 9, 6, ink)
      e(17, 14 + y, 8, 6, aa)
      e(17, 12 + y, 8, 5, b)
      r(11, 21, 13, 10, v)
      r(14, 22, 2, 8, w)
    } else if (['Bruno', 'Sten', 'Erwin', 'Olek'].includes(npc)) {
      e(17, 19 + y, 6, 4, aa)
      e(17, 20 + y, 4, 2, b)
      r(16, 18 + y, 4, 1, ink)
    }
    l(10, 19 + y, 17, 22 + y, ink, 3)
    l(17, 22 + y, 23, 19 + y, ink, 3)
    l(10, 19 + y, 17, 22 + y, w, 2)
    l(17, 22 + y, 23, 19 + y, v, 2)
    r(12, 20 + y, 4, 1, q)
    if (npc === 'Mira' || npc === 'Nela') {
      l(10, 11 + y, 18, 8 + y, '#436434', 2)
      l(18, 8 + y, 25, 11 + y, '#458343', 2)
      for (const x of [10, 15, 22]) {
        e(x, (x === 15 ? 8 : 11) + y, 2, 2, '#fff0c7')
        r(x - 1, (x === 15 ? 8 : 11) + y, 2, 2, '#ffb431')
      }
    }
  })
}
export function beast(type, step) {
  return art('mob' + type + step, 40, 36, (p) => {
    const { e, r, l, box } = p
    const base = [
      '#56b82f',
      '#59627c',
      '#442b42',
      '#884f42',
      '#c5b8a2',
      '#786775',
      '#6f43b3',
      '#faf2c9',
      '#f49943',
    ][type]
    const hi = [
      '#b8f754',
      '#9ba6bc',
      '#926078',
      '#c9856e',
      '#fff4cc',
      '#ab9ca3',
      '#b583ef',
      '#fff',
      '#ffca68',
    ][type]
    const y = step
    if (type === 7) {
      e(18, 25 + y, 8, 6, ink)
      e(18, 24 + y, 7, 5, base)
      e(23, 20 + y, 5, 6, ink)
      e(23, 20 + y, 4, 5, hi)
      r(25, 19 + y, 2, 2, ink)
      r(28, 21 + y, 3, 2, gold)
      r(20, 12 + y, 6, 4, '#e53a27')
      r(16, 31, 2, 3, light)
      r(21, 31, 2, 3, light)
      return
    }
    if (type === 2)
      for (const d of [-1, 1])
        for (let i = 0; i < 4; i++) {
          l(18, 23, 17 + 15 * d, 11 + i * 5, ink, 3)
          l(17 + 15 * d, 11 + i * 5, 17 + 18 * d, 22 + i * 4 - y, ink, 2)
        }
    if ([1, 3, 8].includes(type)) {
      l(10, 25, 2, 13, ink, 4)
      l(11, 25, 3, 13, base, 2)
      for (const x of [13, 26]) {
        e(x, 16, 5, 6, ink)
        e(x, 16, 4, 5, base)
        if (type !== 3) l(x, 18, x - 2, 7, ink, 3)
        r(x - 1, 13, 2, 4, '#fb9579')
      }
    }
    if ([4, 5, 6].includes(type)) {
      box(9, 15, 22, 19, base, hi, ink)
      for (const x of [4, 28]) box(x, 17 + y, 8, 13, base, hi, ink)
    }
    const a = type === 4 ? 10 : type === 5 ? 14 : 11,
      b = type === 0 ? 9 : 10,
      h = type >= 4 && type <= 6 ? 12 + y : 23 + y
    e(20, h, a, b, ink)
    e(20, h - 1, a - 1, b - 1, base)
    e(18, h - 4, a - 4, b - 5, hi)
    for (const x of [14, 23]) {
      r(x, h, 4, 4, ink)
      r(x + 1, h + 1, 2, 2, type === 8 ? '#63dc64' : type ? '#ff643e' : '#fff')
      if (type !== 0 && type !== 6) e(x + 1, 32, 3, 2, ink)
    }
    if (type === 4) r(17, h + 6, 7, 2, ink)
    if ([1, 3, 8].includes(type)) {
      e(20, h + 5, 4, 3, hi)
      e(20, h + 4, 2, 1, ink)
    }
    if (type === 5) {
      r(12, 1, 16, 3, gold)
      r(18, 3, 4, 4, '#09edff')
    }
  })
}
export function icon(name) {
  return art('icon' + name, 24, 24, (p) => {
    const { e, l, r, box } = p
    const white = '#fff7de',
      silver = '#b8d7e8',
      blue = '#4dafff'
    switch (name) {
      case 'bow':
        for (const [w, c] of [[4, ink], [2, gold]]) {
          l(3, 5, 14, 8, c, w)
          l(14, 8, 18, 19, c, w)
        }
        l(3, 5, 18, 19, white)
        l(3, 20, 20, 3, silver, 2)
        r(16, 3, 6, 2, white)
        r(20, 3, 2, 6, white)
        break
      case 'trap':
        e(12, 14, 11, 6, ink)
        e(12, 14, 9, 4, silver)
        e(12, 14, 8, 3, ink)
        for (let x = 4; x < 22; x += 5) l(x, 17, x - 1, 11, white, 2)
        box(9, 8, 6, 5, wood, gold, ink)
        break
      case 'ring':
        e(12, 14, 9, 8, gold)
        e(12, 14, 6, 5, ink)
        box(7, 2, 11, 9, '#b757cb', white, ink)
        break
      case 'helm':
        e(12, 11, 10, 9, silver)
        box(2, 11, 21, 10, '#658ca7', silver, ink)
        r(4, 12, 17, 3, ink)
        r(11, 9, 3, 12, gold)
        break
      case 'boots':
      case 'gloves':
        for (const x of [1, 12]) {
          box(x, 4, 9, 16, oak, gold, ink)
          if (name === 'boots') box(x, 15, 12, 7, wood, light, ink)
          else for (let i = 0; i < 4; i++) r(x + i * 2, 1 + i % 2, 2, 9, i % 2 ? silver : stone)
          r(x + 1, 11, 7, 2, gold)
        }
        break
      case 'portal':
        e(12, 12, 10, 11, '#4d2575')
        e(12, 12, 8, 10, '#c891ff')
        e(12, 12, 6, 8, '#190d30')
        l(13, 6, 9, 12, '#d6a9ff', 2)
        l(14, 11, 10, 17, '#a265e0', 2)
        break
      case 'egg':
        e(12, 13, 8, 10, ink)
        e(12, 13, 7, 9, '#efc3ed')
        e(10, 10, 2, 3, white)
        e(15, 16, 2, 2, '#c1659d')
        break
      case 'blade':
      case 'sword':
        for (const [w, c, d] of [
          [6, ink, 0],
          [4, name === 'blade' ? blue : '#7694ad', 1],
          [2, white, 1],
        ]) {
          l(5 + d, 13 + d, 17 + d, 1 + d, c, w)
        }
        l(9, 14, 2, 21, ink, 3)
        l(9, 14, 2, 21, oak, 2)
        l(3, 11, 11, 19, ink, 3)
        l(3, 11, 11, 19, gold, 2)
        e(8, 16, 2, 2, wood)
        e(8, 15, 1, 1, blue)
        e(3, 21, 1, 1, gold)
        break
      case 'bolt':
        for (let i = 0; i < 5; i++) l(5 + i, 16, 12 + i * 2, 3 + i, '#bb3515', 3)
        e(10, 14, 9, 8, '#a32a17')
        e(10, 14, 8, 7, '#fc5b12')
        l(9, 14, 19, 6, '#ff8124', 3)
        e(10, 14, 6, 6, '#ffac1d')
        e(9, 15, 4, 4, '#ffe33a')
        e(8, 16, 2, 2, white)
        l(9, 15, 15, 10, white)
        r(19, 1, 3, 2, gold)
        r(5, 5, 2, 3, light)
        break
      case 'heal':
        for (const [w, c] of [
          [9, '#104133'],
          [7, '#199455'],
          [5, '#5bf393'],
          [3, '#c0ffad'],
        ]) {
          r(12 - (w >> 1), 3, w, 19, c)
          r(3, 12 - (w >> 1), 19, w, c)
        }
        r(4, 4, 3, 1, white)
        r(5, 3, 1, 3, white)
        r(19, 17, 1, 5, white)
        r(17, 19, 5, 1, white)
        break
      case 'red':
      case 'blue':
        e(12, 15, 8, 8, ink)
        e(12, 15, 7, 7, '#abc3d2')
        e(12, 15, 6, 6, '#423854')
        box(8, 2, 9, 9, '#738294', white, ink)
        r(9, 6, 7, 5, '#a3b8c5')
        box(7, 4, 11, 4, oak, gold, wood)
        r(10, 2, 5, 2, light)
        e(12, 16, 6, 5, name === 'red' ? '#920e39' : '#173eaf')
        e(12, 14, 6, 4, name === 'red' ? '#f32845' : '#1f79ff')
        r(8, 11, 9, 2, name === 'red' ? '#ff8680' : '#6deaff')
        r(7, 13, 2, 4, white)
        r(9, 11, 2, 2, white)
        r(12, 19, 4, 1, name === 'red' ? '#fd5861' : blue)
        break
      case 'bag':
        box(8, 2, 8, 8, wood, light, ink)
        box(1, 11, 22, 10, wood, oak, ink)
        box(4, 5, 16, 18, oak, light, ink)
        box(4, 5, 16, 8, '#bb6a2d', '#ffbf5d', wood)
        box(6, 14, 12, 7, wood, light, ink)
        box(10, 10, 4, 6, wood, gold, ink)
        r(6, 7, 2, 4, light)
        r(15, 7, 2, 4, light)
        r(8, 16, 7, 2, oak)
        break
      case 'book':
        box(4, 3, 16, 20, wood, light, ink)
        box(5, 5, 15, 17, '#e2b57d', white, ink)
        box(3, 2, 16, 17, '#9b3922', '#ed8253', wood)
        r(6, 3, 1, 15, light)
        r(11, 18, 3, 6, '#d4342d')
        r(9, 6, 7, 2, gold)
        r(9, 10, 6, 1, gold)
        r(9, 13, 4, 1, gold)
        break
      case 'armor':
      case 'cloak':
      case 'hero':
        box(4, 4, 16, 16, '#566078', silver, ink)
        box(7, 5, 10, 9, ink, white, ink)
        for (const x of [2, 16]) box(x, 6, 6, 9, '#768da0', silver, ink)
        r(11, 4, 2, 14, gold)
        r(4, 15, 16, 2, gold)
        r(8, 18, 8, 4, stone)
        r(9, 19, 6, 1, white)
        break
      case 'gem':
      case 'star':
        for (let i = 0; i < 10; i++) {
          r(12 - i, 2 + i, 1 + i * 2, 20 - i * 2, '#773c26')
          r(12 - i, 3 + i, 1 + i * 2, 18 - i * 2, gold)
        }
        e(12, 12, 5, 6, '#3076ad')
        e(12, 11, 3, 4, '#42eaf7')
        r(10, 8, 2, 3, white)
        break
      case 'shield':
        for (let i = 0; i <= 8; i++) {
          r(4 + i, 4, 17 - 2 * i, 10 + i, gold)
          r(5 + i, 5, 15 - 2 * i, 8 + i, '#218363')
        }
        l(8, 11, 11, 14, white, 2)
        l(11, 14, 16, 8, white, 2)
        break
      case 'coin':
        e(12, 12, 10, 10, wood)
        e(12, 11, 9, 9, '#ffcc2e')
        e(12, 11, 6, 7, '#c16b12')
        e(12, 12, 5, 6, '#ffa815')
        r(11, 8, 3, 8, gold)
        r(6, 4, 5, 2, white)
        break
      case 'heart':
        for (let i = 0; i < 2; i++) {
          e(7 + 9 * i, 9, 6, 6, ink)
          e(7 + 9 * i, 9, 5, 5, '#f44144')
        }
        for (let i = 0; i < 10; i++) r(2 + i, 11 + i, 20 - 2 * i, 1, i < 6 ? '#eb363e' : '#ba2732')
        r(5, 6, 4, 2, white)
        break
      case 'mana':
        e(12, 15, 7, 7, '#226de5')
        for (let i = 0; i < 7; i++) r(12 - i, 2 + i * 2, 1 + i * 2, 2, blue)
        l(8, 13, 11, 9, white, 2)
        break
      case 'help':
        e(12, 12, 10, 10, wood)
        e(12, 12, 9, 9, gold)
        e(12, 12, 8, 8, '#51321f')
        stamp(
          p,
          8,
          6,
          [
            ' ###### ',
            '##    ##',
            '##    ##',
            '     ###',
            '    ### ',
            '   ###  ',
            '   ##   ',
            '        ',
            '   ##   ',
            '   ##   ',
          ],
          { '#': gold },
        )
        break
    }
  })
}

// Silhouettes and ornaments are cached for each of the two animation frames.
export function guardian(z, type, color, step) {
  return art('guardian-' + z + '-' + step, 68, 54, ({ ctx, r, e, l, box }) => {
    const y = 8 + step
    function spike(x, top, size) {
      for (let i = 0; i <= size; i++) {
        const d = Math.floor(i / 3)
        r(x - d, top + i, 2 * d + 1, 1, ink)
        if (d) r(x - d + 1, top + i, 2 * d - 1, 1, color)
      }
    }
    for (const d of [-1, 1]) {
      const x = 34 + d * 22
      if (z === 13 || z === 15) {
        for (let i = 0; i < 21; i++) {
          const a = 34 + d * (12 + i)
          const b = y + 16 - i
          r(a, b, 1, 23 + i % 7, ink)
          r(a, b + 3, 1, 17 + i % 7, z === 13 ? '#a92f2a' : '#573584')
          r(a, b + 2, 1, 2, color)
        }
      }
      if ([3, 6, 8, 9, 12].includes(z)) {
        l(x, y + 9, x - d * 4, 50, ink, 5)
        l(x + 1, y + 9, x - d * 4 + 1, 49, z === 6 ? oak : gold, 2)
        if (z === 12) box(x - 6, y, 13, 18, '#b92324', gold, ink)
        else if (z === 6) {
          e(x, y + 6, 10, 8, '#285131')
          e(x - 3, y + 3, 7, 5, color)
        } else {
          for (const i of [-5, 0, 5]) spike(x + i, y + (i ? 5 : 0), 11)
        }
      }
      if ([2, 10, 11].includes(z)) {
        for (let i = 0; i < 4; i++) {
          l(34 + d * 9, 39, x + d * (5 - i * 2), y + 9 + i * 6, ink, 5)
          l(34 + d * 9, 39, x + d * (5 - i * 2), y + 9 + i * 6, color, 2)
        }
      }
      if (z === 5 || z === 7) box(x - 6, y + 16, 14, 24, stone, color, ink)
      if (z === 4) e(x, 47, 9, 5 + step, color)
    }
    if (z === 14) {
      for (let i = 0; i < 36; i++) {
        const x = 34 + Math.round(14 * Math.sin(i / 6 + step / 3))
        e(x, 48 - i, 8, 5, ink)
        e(x, 47 - i, 7, 4, i % 6 < 3 ? '#457437' : '#619a40')
      }
      e(26, 14, 13, 10, ink)
      e(26, 13, 12, 9, color)
      r(19, 13, 4, 4, ink)
      r(14, 21, 10, 2, '#ff4444')
      return
    }
    ctx.drawImage(beast(type, step), 8, 7, 52, 47)
    if (z === 1 || z === 4 || z === 8) {
      const top = z === 8 ? y - 7 : y + 6
      for (const x of [24, 34, 44]) spike(x, top, 12)
      box(21, top + 10, 27, 6, gold, '#fffcca', ink)
      r(32, top + 9, 5, 6, color)
    }
    if (z === 13 || z === 15 || z === 7) {
      for (const d of [-1, 1]) {
        l(34 + d * 12, 17, 34 + d * 21, y - 6, ink, 5)
        l(35 + d * 12, 17, 35 + d * 21, y - 5, color, 2)
      }
      if (z === 13) {
        box(22, y + 15, 25, 12, '#a63d22', color, ink)
        for (const x of [26, 39]) r(x, y + 18, 4, 4, ink)
      }
    }
    if (z === 11) for (let i = 0; i < 5; i++) e(24 + i * 5, y + 22, 1, 2, color)
    e(34, 42, 5, 5, ink)
    e(34, 41, 4, 4, color)
    r(33, 38, 2, 4, '#fff')
  })
}
