import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { WebSocket } from 'ws'
import { createPlayer } from '../game.js'
import { start } from '../server.js'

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
  async function connect(token) {
    const ws = new WebSocket('ws://' + addr + '/play')
    await once(ws, 'open')
    ws.send(JSON.stringify({ action: 'hello', token }))
    const welcome = await wait(ws, (m) => m.type === 'welcome')
    return { ws, token: welcome.token }
  }
  const oldToken = randomUUID()
  const old = { ...createPlayer(0), level: 8, xp: 75, kills: 120, gold: 300, quest: 3, visited: [1, 2] }
  writeFileSync(dir + '/' + oldToken + '.json', JSON.stringify(old))
  const a = await connect(oldToken)
  assert.notEqual(a.token, oldToken)
  const fresh = await wait(a.ws, (m) => m.type === 'state')
  assert.deepEqual(fresh.me, createPlayer(0))
  const b = await connect(a.token)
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
  const back = await connect(a.token)
  assert.equal(back.token, a.token)
  const { me } = await wait(back.ws, (m) => m.type === 'state')
  assert.deepEqual([me.name, me.y, me.color], ['Żbik', 1, 3])
})
