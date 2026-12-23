import http from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { WebSocketServer } from 'ws'
import { Game, createPlayer } from './game.js'

const saveVersion = 1

export function start(port = 3000, dir = '.data/players', host = '0.0.0.0') {
  mkdirSync(dir, { recursive: true })
  const addresses =
    host === '0.0.0.0'
      ? Object.values(networkInterfaces())
          .flat()
          .filter(
            (n) =>
              n.family === 'IPv4' &&
              !n.internal &&
              /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(n.address),
          )
          .map((n) => n.address)
      : []
  const game = new Game()
  const server = http.createServer((req, res) => {
    const file = req.url.split('?')[0].replace(/^\/$/, '/index.html')
    const match = file.match(/^\/[a-z]+\.(js|html|css)$/)
    if (!match || !existsSync('public' + file)) {
      res.writeHead(404)
      res.end()
      return
    }
    const type = { html: 'text/html', js: 'text/javascript', css: 'text/css' }[match[1]]
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-cache' })
    res.end(readFileSync('public' + file))
  })
  const sockets = new WebSocketServer({ server, path: '/play', maxPayload: 2048 })
  function save(t) {
    const path = dir + '/' + t.token + '.json'
    writeFileSync(path + '.tmp', JSON.stringify({ version: saveVersion, player: t.p }))
    renameSync(path + '.tmp', path)
  }
  sockets.on('connection', (ws, req) => {
    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) return ws.close()
      } catch {
        return ws.close()
      }
    }
    let t,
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
    ws.on('message', (raw) => {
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
      let token = msg.token,
        p
      const busy = [...game.players.values()].some((other) => other.token === token)
      if (!busy && typeof token === 'string' && /^[a-f0-9-]{36}$/.test(token)) {
        try {
          const save = JSON.parse(readFileSync(dir + '/' + token + '.json', 'utf8'))
          if (save.version === saveVersion) p = save.player
        } catch {}
      }
      if (!p) {
        token = randomUUID()
        p = createPlayer(game.players.size)
      }
      game.now = Date.now()
      t = game.join(p, send)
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
      if (t) {
        game.players.delete(t.id)
        save(t)
      }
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
  server.on('close', () => {
    clearInterval(tick)
    clearInterval(persist)
  })
  server.on('error', () => {
    clearInterval(tick)
    clearInterval(persist)
  })
  server.listen(port, host, () => {
    console.log('Val Clermont • http://localhost:' + server.address().port)
    for (const address of addresses) console.log('LAN • http://' + address + ':' + server.address().port)
  })
  return { server, sockets, game }
}
if (import.meta.main) {
  const { server, sockets } = start(Number(process.env.PORT || 3000), undefined, process.env.HOST)
  function stop() {
    for (const ws of sockets.clients) ws.terminate()
    server.close()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
