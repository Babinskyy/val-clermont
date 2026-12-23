import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { WebSocket } from 'ws'
import { createPlayer } from '../game.js'
import { trophyId } from '../public/rpg.js'
import { attachGame } from '../multiplayer.js'
import { start } from '../server.js'

function wait(ws, check) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Brak wiadomości od serwera')), 2500)
    function listen(raw) {
      const msg = JSON.parse(raw)
      if (check(msg)) {
        clearTimeout(timer)
        ws.off('message', listen)
        resolve(msg)
      }
    }
    ws.on('message', listen)
  })
}
async function connect(addr, token, resume = false) {
  const ws = new WebSocket('ws://' + addr + '/play', { origin: 'http://' + addr })
  await once(ws, 'open')
  ws.send(JSON.stringify({ action: 'hello', token, resume }))
  const welcome = await wait(ws, (m) => m.type === 'welcome')
  return { ws, token: welcome.token }
}

test('Serwer pomija stare zapisy, zapisuje nowe postacie i obsługuje wspólną grę', async (t) => {
  mkdirSync('.data', { recursive: true })
  const dir = mkdtempSync('.data/test-')
  const { server, sockets } = start(0, dir, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    for (const ws of sockets.clients) ws.terminate()
    await new Promise((resolve) => sockets.close(resolve))
    await new Promise((resolve) => server.close(resolve))
    rmSync(dir, { recursive: true })
  })
  const addr = '127.0.0.1:' + server.address().port
  assert.equal((await fetch('http://' + addr + '/')).status, 200)
  assert.equal((await fetch('http://' + addr + '/server.js')).status, 404)
  const oldToken = randomUUID()
  const old = { ...createPlayer(0), level: 8, xp: 75, kills: 120, gold: 300, quest: 3, visited: [1, 2] }
  writeFileSync(dir + '/' + oldToken + '.json', JSON.stringify(old))
  const a = await connect(addr, oldToken)
  assert.notEqual(a.token, oldToken)
  const fresh = await wait(a.ws, (m) => m.type === 'state')
  assert.deepEqual(fresh.me, createPlayer(0))
  const b = await connect(addr, a.token)
  assert.notEqual(a.token, b.token)
  a.ws.send(JSON.stringify({ action: 'edit', value: { name: 'Żbik', skin: 1, hair: 0, color: 3 } }))
  a.ws.send(JSON.stringify({ action: 'move', value: [0, 1] }))
  a.ws.send(JSON.stringify({ action: 'move', value: [0, 0] }))
  const state = await wait(b.ws, (m) => m.players?.some((p) => p.name === 'Żbik' && p.y === 1))
  assert.equal(state.players.length, 2)
  assert.ok(!JSON.stringify(state).includes(a.token))
  a.ws.send(JSON.stringify({ action: 'chat', value: 'Cześć!' }))
  assert.equal((await wait(b.ws, (m) => m.type === 'chat')).text, 'Cześć!')
  a.ws.close()
  await once(a.ws, 'close')
  const back = await connect(addr, a.token)
  assert.equal(back.token, a.token)
  const { me } = await wait(back.ws, (m) => m.type === 'state')
  assert.deepEqual([me.name, me.y, me.color], ['Żbik', 1, 3])
})

async function serve(t, store) {
  const server = http.createServer()
  const multiplayer = attachGame(server, store)
  t.after(async () => {
    for (const ws of multiplayer.sockets.clients) ws.terminate()
    await multiplayer.shutdown()
    await new Promise((resolve) => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { ...multiplayer, addr: '127.0.0.1:' + server.address().port }
}

test('Wznowienie czeka na zapis, a po restarcie postać wraca do nowego świata', async (t) => {
  const data = new Map()
  const writing = Promise.withResolvers()
  const finish = Promise.withResolvers()
  const store = {
    get: (key) => data.get(key),
    async set(key, value) {
      writing.resolve()
      await finish.promise
      data.set(key, value)
    },
  }
  t.after(() => finish.resolve())
  const first = await serve(t, store)
  const { ws, token } = await connect(first.addr)
  ws.send(JSON.stringify({ action: 'edit', value: { name: 'Jagoda' } }))
  await wait(ws, (m) => m.me?.name === 'Jagoda')
  ws.close()
  await writing.promise
  const returning = connect(first.addr, token, true)
  const [reconnecting] = await once(first.sockets, 'connection')
  await once(reconnecting, 'message')
  finish.resolve()
  const back = await returning
  assert.equal(back.token, token)
  assert.equal((await wait(back.ws, (m) => m.me)).me.name, 'Jagoda')
  back.ws.send(JSON.stringify({ action: 'edit', value: { name: 'Kalina' } }))
  await wait(back.ws, (m) => m.me?.name === 'Kalina')
  await first.shutdown()
  assert.equal(JSON.parse(data.get(token)).player.name, 'Kalina')
  const second = await serve(t, store)
  const next = await connect(second.addr, token, true)
  assert.equal(next.token, token)
  assert.equal((await wait(next.ws, (m) => m.me)).me.name, 'Kalina')
})

test('Zajęta postać i błąd odczytu nie zamieniają powracającego gracza w gościa', async (t) => {
  const token = randomUUID()
  let unavailable = true
  const store = {
    get() {
      if (unavailable) throw new Error('offline')
      return JSON.stringify({ version: 1, player: createPlayer(0) })
    },
    set() {},
  }
  const { addr, game } = await serve(t, store)
  async function resume() {
    const ws = new WebSocket('ws://' + addr + '/play')
    await once(ws, 'open')
    ws.send(JSON.stringify({ action: 'hello', token, resume: true }))
    const [code] = await once(ws, 'close')
    assert.equal(code, 1013)
  }
  await resume()
  assert.equal(game.players.size, 0)
  unavailable = false
  const back = await connect(addr, token, true)
  assert.equal(back.token, token)
  await resume()
  assert.equal(game.players.size, 1)
})

test('Zapis v1 bez specjalizacji zachowuje relikty, nową klasę i trofeum po restarcie', async (t) => {
  const token = randomUUID()
  const player = { ...createPlayer(0), level: 5, items: [0, 1, 12], equip: [0, 1, 12], chests: [12] }
  delete player.spec
  const data = new Map([[token, JSON.stringify({ version: 1, player })]])
  const store = { get: (key) => data.get(key), set: (key, value) => data.set(key, value) }
  const first = await serve(t, store)
  const { ws } = await connect(first.addr, token, true)
  const old = await wait(ws, (m) => m.me)
  assert.equal(old.me.spec, null)
  assert.deepEqual(old.me.equip, player.equip)
  const id = trophyId(1, true)
  first.game.item(first.game.players.get(old.id), id)
  ws.send(JSON.stringify({ action: 'spec', value: 2 }))
  ws.send(JSON.stringify({ action: 'equip', value: id }))
  await wait(ws, (m) => m.me?.spec === 2 && m.me.equip.includes(id))
  await first.shutdown()
  const second = await serve(t, store)
  const back = await connect(second.addr, token, true)
  const { me } = await wait(back.ws, (m) => m.me)
  assert.equal(me.spec, 2)
  assert.deepEqual(me.equip, [...player.equip, id])
  assert.deepEqual(me.chests, [12])
})

test('Postać sprzed aktualizacji zapisuje zlecenia, liczniki, premie, ulepszenia i drzewko', async (t) => {
  const token = randomUUID()
  const player = { ...createPlayer(0), level: 8, x: -5, y: 1, gold: 500, spec: 3, kills: 155 }
  for (const key of ['jobs', 'track', 'bestiary', 'trophies', 'upgrades', 'bonuses', 'tree']) delete player[key]
  const trophy = trophyId(3, false)
  player.items.push(trophy)
  const data = new Map([[token, JSON.stringify({ version: 1, player })]])
  const store = { get: (key) => data.get(key), set: (key, value) => data.set(key, value) }
  const first = await serve(t, store)
  const { ws } = await connect(first.addr, token, true)
  const old = await wait(ws, (m) => m.me)
  assert.deepEqual(old.me.trophies, [trophy])
  assert.equal(old.me.kills, 155)
  assert.deepEqual(old.me.bonuses, {})
  const session = first.game.players.get(old.id)
  const item = trophyId(4, true)
  first.game.item(session, item)
  first.game.reward(session, { type: 0, name: 'Szlam', z: 0, rank: 1 })
  for (const [action, value] of [['accept', 4], ['upgrade', item], ['train', 0], ['train', 3]])
    ws.send(JSON.stringify({ action, value }))
  const state = await wait(ws, (m) => m.me?.tree[3] === 1)
  await first.shutdown()
  const second = await serve(t, store)
  const back = await connect(second.addr, token, true)
  const { me } = await wait(back.ws, (m) => m.me)
  assert.equal(me.track, 4)
  assert.equal(me.jobs[4], 0)
  assert.equal(me.upgrades[item], 1)
  assert.ok(me.bonuses[item].value > 0)
  assert.deepEqual(me.bonuses, state.me.bonuses)
  assert.deepEqual(me.tree, [1, 0, 0, 1, 0, 0])
  assert.equal(me.bestiary[0], 1)
  assert.equal(me.kills, 156)
})
