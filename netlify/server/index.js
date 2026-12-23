import http from 'node:http'
import { getStore } from '@netlify/blobs'
import { onShutdown } from '@netlify/server'
import { attachGame } from '../../multiplayer.js'

const store = getStore({ name: 'players', region: 'eu-central-1', consistency: 'strong' })
const server = http.createServer((req, res) => {
  if (req.url === '/play') res.writeHead(426, { Upgrade: 'websocket' })
  else res.writeHead(404)
  res.end()
})
const { shutdown } = attachGame(server, store)
onShutdown(shutdown)
server.listen(Number(process.env.PORT), '0.0.0.0')
