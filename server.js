import http from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { attachGame } from './multiplayer.js'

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
  const store = {
    get(token) {
      try {
        return readFileSync(dir + '/' + token + '.json', 'utf8')
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
        return null
      }
    },
    set(token, data) {
      const path = dir + '/' + token + '.json'
      writeFileSync(path + '.tmp', data)
      renameSync(path + '.tmp', path)
    },
  }
  const multiplayer = attachGame(server, store, addresses)
  server.listen(port, host, () => {
    console.log('Val Clermont • http://localhost:' + server.address().port)
    for (const address of addresses) console.log('LAN • http://' + address + ':' + server.address().port)
  })
  return { server, ...multiplayer }
}
if (import.meta.main) {
  const { server, shutdown } = start(Number(process.env.PORT || 3000), undefined, process.env.HOST)
  async function stop() {
    server.close()
    await shutdown()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
