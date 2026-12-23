import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { WebSocketServer } from 'ws'
import { Game, createPlayer } from './game.js'

const saveVersion = 1

export function attachGame(server, store, addresses = []) {
  const game = new Game()
  const loading = new Set()
  const pending = new Map()
  let stopping = false
  const sockets = new WebSocketServer({ server, path: '/play', maxPayload: 2048 })
  // Poczekaj na poprzedni zapis, zanim zapiszesz lub odczytasz tę samą postać.
  function save(t, final = false) {
    const previous = pending.get(t.token)
    if (previous && !final) return
    const data = JSON.stringify({ version: saveVersion, player: t.p })
    const write = Promise.resolve(previous)
      .then(async () => {
        if (t.saved === data) return
        try {
          await store.set(t.token, data)
        } catch (error) {
          if (!final) throw error
          await delay(500)
          await store.set(t.token, data)
        }
        t.saved = data
      })
      .catch(() => {
        console.error('Nie udało się zapisać postaci.')
        t.send({ type: 'note', text: 'Błąd zapisu postaci. Serwer ponowi próbę.' })
      })
      .finally(() => {
        if (pending.get(t.token) === write) pending.delete(t.token)
      })
    pending.set(t.token, write)
  }
  sockets.on('connection', (ws, req) => {
    if (stopping) return ws.close(1012)
    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) return ws.close()
      } catch {
        return ws.close()
      }
    }
    let t,
      joining = false,
      budget = 60,
      last = Date.now()
    const send = (data) => {
      if (ws.readyState === 1 && ws.bufferedAmount < 131072) ws.send(JSON.stringify(data))
    }
    ws.alive = true
    ws.on('pong', () => {
      ws.alive = true
    })
    ws.on('error', () => ws.terminate())
    ws.on('message', async (raw) => {
      if (joining || stopping) return
      const now = Date.now()
      budget = Math.min(60, budget + (now - last) * 0.04)
      last = now
      if (--budget < 0) return
      let msg
      try {
        msg = JSON.parse(raw)
      } catch {
        return
      }
      if (t) return game.act(t, msg)
      if (msg?.action !== 'hello') return
      joining = true
      let token = msg.token
      let p
      const busy = loading.has(token) || [...game.players.values()].some((other) => other.token === token)
      if (busy && msg.resume) return ws.close(1013)
      if (!busy && typeof token === 'string' && /^[a-f0-9-]{36}$/.test(token)) {
        loading.add(token)
        try {
          await pending.get(token)
          const data = await store.get(token)
          const saved = data && JSON.parse(data)
          if (saved?.version === saveVersion) p = saved.player
        } catch {
          console.error('Nie udało się odczytać postaci.')
          return ws.close(1013)
        } finally {
          loading.delete(token)
        }
        if (ws.readyState !== 1 || stopping) return
      }
      if (!p && msg.resume) return ws.close(1013)
      if (!p) {
        token = randomUUID()
        p = createPlayer(game.players.size)
      }
      game.now = Date.now()
      t = game.join(p, send)
      joining = false
      t.token = token
      const lan =
        req.socket.remoteAddress === '127.0.0.1' && /^localhost:|^127\.0\.0\.1:/.test(req.headers.host)
          ? addresses
          : []
      send({ type: 'welcome', token, busy, lan })
      game.tick(Date.now())
      game.broadcast()
    })
    ws.on('close', () => {
      if (t && game.players.delete(t.id)) save(t, true)
    })
  })
  const tick = setInterval(() => {
    if (game.players.size) {
      game.tick(Date.now())
      game.broadcast()
    }
  }, 50)
  const persist = setInterval(() => {
    for (const t of game.players.values()) save(t)
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate()
      else {
        ws.alive = false
        ws.ping()
      }
    }
  }, 15000)
  function clearTimers() {
    clearInterval(tick)
    clearInterval(persist)
  }
  server.on('close', clearTimers)
  server.on('error', clearTimers)

  async function shutdown() {
    stopping = true
    clearTimers()
    for (const t of game.players.values()) save(t, true)
    game.players.clear()
    await Promise.all(pending.values())
    for (const ws of sockets.clients) ws.close(1012)
  }
  return { sockets, game, shutdown }
}
