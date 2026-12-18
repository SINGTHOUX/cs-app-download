#!/usr/bin/env node
// เว็บเซิร์ฟเวอร์สำหรับ internal server: แสดงหน้าเว็บจาก dist/ และตรวจรหัสก่อนให้โหลด APK
//
//   npm run build && npm start
//
// ตั้งค่าผ่าน environment:
//   PORT=8080          พอร์ต
//   HOST=0.0.0.0       ใช้ 127.0.0.1 ถ้ามี nginx อยู่ข้างหน้า
//   TRUST_PROXY=1      อ่าน IP จริงจาก X-Forwarded-For (ใช้เฉพาะเมื่ออยู่หลัง nginx)
//   STORAGE_DIR=...    ที่เก็บ APK, releases.json และรหัสผ่าน (ค่าเริ่มต้น storage/)

import { randomBytes } from 'node:crypto'
import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { basename, extname, join, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { CHANNELS, ensureStorage, root, storageDir, storageManifestPath } from '../scripts/lib/common.mjs'
import { findPassword, isExpired } from './passwords.mjs'

const PORT = Number(process.env.PORT ?? 8080)
const HOST = process.env.HOST ?? '0.0.0.0'
const TRUST_PROXY = process.env.TRUST_PROXY === '1'

const distDir = join(root, 'dist')
const apkRoot = join(storageDir, 'apk')

const TICKET_MS = 30 * 60_000 // ลิงก์โหลดชั่วคราวใช้ได้ 30 นาที (เผื่อเน็ตหลุดแล้วโหลดต่อ)
const MAX_FAILS = 10 // ใส่รหัสผิดได้กี่ครั้งต่อ IP
const FAIL_WINDOW_MS = 10 * 60_000 // ภายในกี่นาที

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const tickets = new Map() // token → { path, sha256, expiresAt }
const fails = new Map() // ip → { count, resetAt }

setInterval(() => {
  const now = Date.now()
  for (const [key, x] of tickets) if (x.expiresAt <= now) tickets.delete(key)
  for (const [key, x] of fails) if (x.resetAt <= now) fails.delete(key)
}, 60_000).unref()

const log = (...parts) => console.log(new Date().toISOString(), ...parts)

function clientIp(req) {
  const forwarded = TRUST_PROXY && req.headers['x-forwarded-for']
  // ตัวท้ายสุดคือค่าที่ nginx ใส่ให้ ตัวก่อนหน้าผู้ใช้ปลอมเองได้
  return forwarded ? forwarded.split(',').pop().trim() : req.socket.remoteAddress
}

function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(text)
}

async function readBody(req, limit = 2048) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) return null
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return null
  }
}

const loadManifest = () => JSON.parse(readFileSync(storageManifestPath, 'utf8'))

// ลิงก์ TestFlight / App Store ของช่องนี้ (null ถ้ายังไม่ได้ตั้ง)
function iosUrl(manifest, channel) {
  const entry = manifest.ios?.[channel]
  const url = typeof entry === 'string' ? entry : entry?.url
  return /^https:\/\//i.test(url ?? '') ? url : null
}

// releases.json ที่ส่งให้หน้าเว็บ: ซ่อนลิงก์ iPhone ไว้ จะได้ก็ต่อเมื่อใส่รหัสถูก
function publicManifest() {
  const manifest = loadManifest()
  const ios = {}
  for (const channel of CHANNELS) {
    const url = iosUrl(manifest, channel)
    if (!url) continue
    const kind = /^https:\/\/apps\.apple\.com\//i.test(url) ? 'appstore' : 'testflight'
    ios[channel] = { locked: true, kind, version: manifest.ios[channel].version }
  }
  return { ...manifest, ios }
}

// ---------- ตรวจรหัส → ออกลิงก์โหลดชั่วคราว (Android) หรือลิงก์ TestFlight (iPhone) ----------

async function checkPassword(req, res) {
  const body = await readBody(req)
  const { channel, platform, password } = body ?? {}
  const isIos = platform === 'ios'
  const version = isIos ? 'iPhone' : body?.version
  if (!CHANNELS.includes(channel) || typeof version !== 'string' || typeof password !== 'string') {
    return sendJson(res, 400, { error: 'bad_request' })
  }

  const ip = clientIp(req)
  const now = Date.now()
  let entry = fails.get(ip)
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + FAIL_WINDOW_MS }
    fails.set(ip, entry)
  }
  if (entry.count >= MAX_FAILS) {
    const seconds = Math.ceil((entry.resetAt - now) / 1000)
    return sendJson(res, 429, { error: 'too_many', minutes: Math.ceil(seconds / 60) }, { 'Retry-After': seconds })
  }

  // นับก่อนตรวจ กันการยิงพร้อมกันหลาย request แล้วคืนให้ถ้ารหัสถูก
  entry.count += 1
  const match = await findPassword(password, channel)
  if (!match) {
    log('DENIED ', ip, `${channel} ${JSON.stringify(version)}`)
    return sendJson(res, 401, { error: 'wrong_password' })
  }
  entry.count -= 1
  if (isExpired(match)) {
    log('EXPIRED', ip, channel, `"${match.label}"`)
    return sendJson(res, 403, { error: 'expired' })
  }

  const manifest = loadManifest()
  if (isIos) {
    const url = iosUrl(manifest, channel)
    if (!url) return sendJson(res, 404, { error: 'not_found' })
    log('ALLOWED', ip, channel, version, `"${match.label}"`)
    return sendJson(res, 200, { url })
  }

  const release = manifest.channels?.[channel]?.find((r) => r.version === version)
  const path = release && resolve(apkRoot, release.file)
  if (!path?.startsWith(apkRoot + sep) || !existsSync(path)) return sendJson(res, 404, { error: 'not_found' })

  const token = randomBytes(24).toString('hex')
  tickets.set(token, { path, sha256: release.sha256, expiresAt: now + TICKET_MS })
  log('ALLOWED', ip, channel, version, `"${match.label}"`)
  sendJson(res, 200, { token })
}

// ---------- ส่งไฟล์ APK (รองรับการโหลดต่อด้วย Range) ----------

async function sendApk(req, res, token) {
  const ticket = tickets.get(token)
  if (!ticket || ticket.expiresAt <= Date.now()) {
    return sendText(res, 410, 'This download link has expired. Go back and enter the password again.')
  }

  const { size } = await stat(ticket.path)
  const etag = `"${ticket.sha256}"`
  const headers = {
    'Content-Type': 'application/vnd.android.package-archive',
    'Content-Disposition': `attachment; filename="${basename(ticket.path)}"`,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
    ETag: etag,
  }

  let start = 0
  let end = size - 1
  let status = 200
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '')
  const sameFile = !req.headers['if-range'] || req.headers['if-range'] === etag
  if (range && (range[1] || range[2]) && sameFile) {
    if (range[1]) {
      start = Number(range[1])
      if (range[2]) end = Math.min(Number(range[2]), end)
    } else {
      start = Math.max(0, size - Number(range[2]))
    }
    if (start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` })
      return res.end()
    }
    status = 206
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  }

  res.writeHead(status, { ...headers, 'Content-Length': end - start + 1 })
  if (req.method === 'HEAD') return res.end()
  await pipeline(createReadStream(ticket.path, { start, end }), res)
}

// ---------- ไฟล์หน้าเว็บใน dist/ ----------

async function sendStatic(req, res, pathname) {
  const path = resolve(distDir, `.${pathname === '/' ? '/index.html' : pathname}`)
  const info = path.startsWith(distDir + sep) ? await stat(path).catch(() => null) : null
  if (!info?.isFile()) return sendText(res, 404, 'Not found')

  res.writeHead(200, {
    'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size,
    // ไฟล์ใน assets/ มี hash ในชื่อ เก็บ cache ได้ยาว
    'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  if (req.method === 'HEAD') return res.end()
  await pipeline(createReadStream(path), res)
}

async function handle(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  let pathname
  try {
    pathname = decodeURIComponent(req.url.split('?')[0])
  } catch {
    return sendText(res, 400, 'Bad request')
  }
  if (pathname.includes('\0')) return sendText(res, 400, 'Bad request')

  if (pathname === '/api/download') {
    if (req.method !== 'POST') return sendText(res, 405, 'Method not allowed')
    return checkPassword(req, res)
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed')

  const ticket = /^\/api\/download\/([0-9a-f]{48})$/.exec(pathname)
  if (ticket) return sendApk(req, res, ticket[1])

  if (pathname === '/apk/releases.json') {
    return sendJson(res, 200, publicManifest())
  }
  // ห้ามโหลดไฟล์ APK ตรง ๆ ไม่ว่าจะอยู่โฟลเดอร์ไหน
  if (/^\/+apk(\/|$)/i.test(pathname) || /\.apk$/i.test(pathname)) return sendText(res, 404, 'Not found')

  return sendStatic(req, res, pathname)
}

if (!existsSync(join(distDir, 'index.html'))) {
  console.error('\n✗ dist/ not found. Run: npm run build\n')
  process.exit(1)
}
ensureStorage()

const server = createServer((req, res) => {
  handle(req, res).catch((error) => {
    // ผู้ใช้กดยกเลิกระหว่างโหลด ไม่ใช่ error ของเรา
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') log('ERROR', req.method, error.message)
    if (res.headersSent) res.destroy()
    else sendJson(res, 500, { error: 'server_error' })
  })
})

server.on('error', (error) => {
  console.error(`\n✗ ${error.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Try PORT=8081 npm start` : error.message}\n`)
  process.exit(1)
})

server.listen(PORT, HOST, () => {
  console.log(`\nCS App download page is running\n  Local:   http://localhost:${PORT}/`)
  // ใน Docker จะเห็นแต่ IP ภายในของ container ซึ่งเครื่องอื่นเปิดไม่ได้ จึงไม่แสดง
  if (HOST === '0.0.0.0' && !existsSync('/.dockerenv')) {
    for (const net of Object.values(networkInterfaces()).flat()) {
      if (net.family === 'IPv4' && !net.internal) console.log(`  Network: http://${net.address}:${PORT}/`)
    }
  }
  console.log(`  Storage: ${storageDir}\n`)
})
