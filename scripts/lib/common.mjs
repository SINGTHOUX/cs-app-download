// ของที่ script release / remove / migrate ใช้ร่วมกัน
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const CHANNELS = ['production', 'uat']
export const CHANNEL_LABELS = { production: 'Production', uat: 'UAT' }
export const VERSION_PATTERN = /^[0-9A-Za-z][0-9A-Za-z.+_-]*$/
const ALIASES = { prod: 'production', production: 'production', uat: 'uat' }

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

// --internal = ทำกับไฟล์ใน storage/ ของ internal server แทน GitHub
export const internal = process.argv.includes('--internal')
export const storageDir = resolve(root, process.env.STORAGE_DIR || 'storage')
export const storageManifestPath = join(storageDir, 'releases.json')

const publicManifestPath = join(root, 'public', 'apk', 'releases.json')
export const apkDir = internal ? join(storageDir, 'apk') : join(root, 'public', 'apk')
export const manifestPath = internal ? storageManifestPath : publicManifestPath

export function parseChannel(value) {
  return value ? (ALIASES[value.toLowerCase()] ?? null) : null
}

// ครั้งแรก: สร้าง storage/releases.json จากข้อมูลแอปใน public/apk/releases.json
// ไม่เอารายการเวอร์ชันมาด้วย เพราะเป็นลิงก์ GitHub ที่โหลดได้โดยไม่ต้องใส่รหัส
export function ensureStorage() {
  if (existsSync(storageManifestPath)) return
  const { app, ios } = JSON.parse(readFileSync(publicManifestPath, 'utf8'))
  const channels = Object.fromEntries(CHANNELS.map((c) => [c, []]))
  mkdirSync(storageDir, { recursive: true })
  writeJson(storageManifestPath, { internal: true, app, channels, ios })
}

// เขียนไฟล์ชั่วคราวก่อนแล้วค่อยเปลี่ยนชื่อ server จะไม่อ่านเจอไฟล์ที่เขียนค้างอยู่
function writeJson(path, data) {
  writeFileSync(`${path}.tmp`, `${JSON.stringify(data, null, 2)}\n`)
  renameSync(`${path}.tmp`, path)
}

export function loadManifest() {
  if (internal) ensureStorage()
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  manifest.channels ??= {}
  for (const c of CHANNELS) manifest.channels[c] ??= []
  return manifest
}

export function saveManifest(manifest) {
  writeJson(manifestPath, manifest)
}

export function appSlug(manifest) {
  const name = typeof manifest.app.name === 'string' ? manifest.app.name : 'app'
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app'
}

export const isUrl = (value) => /^https?:\/\//i.test(value)
export const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

export function fileInfo(path) {
  return {
    size: statSync(path).size,
    sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
  }
}

// เรียกคำสั่งโดยไม่ผ่าน shell (ข้อความ notes ที่มีเครื่องหมายพิเศษจะไม่พัง)
export function run(cmd, args, { capture = false, allowFail = false } = {}) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  })
  if (result.error?.code === 'ENOENT') {
    throw new Error(`"${cmd}" is not installed. See README → GitHub setup.`)
  }
  if (result.status !== 0 && !allowFail) {
    const detail = capture ? `\n${(result.stderr || result.stdout || '').trim()}` : ''
    throw new Error(`Command failed: ${cmd} ${args.join(' ')}${detail}`)
  }
  return { ok: result.status === 0, stdout: (result.stdout ?? '').trim() }
}

export function fail(message, usage) {
  console.error(`\n✗ ${message}\n`)
  if (usage) console.error(`${usage}\n`)
  process.exit(1)
}

// ---------- GitHub (ผ่าน gh CLI) ----------

export function githubRepo() {
  if (!run('gh', ['auth', 'status'], { capture: true, allowFail: true }).ok) {
    throw new Error('GitHub CLI is not signed in. Run: gh auth login')
  }
  const repo = run('gh', ['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner'], {
    capture: true,
    allowFail: true,
  })
  if (!repo.ok || !repo.stdout) {
    throw new Error('This folder is not linked to a GitHub repository yet. See README → GitHub setup.')
  }
  return repo.stdout
}

export function releaseTag(channel, version) {
  return `${channel}-v${version}`
}

export function releaseExists(tag) {
  return run('gh', ['release', 'view', tag], { capture: true, allowFail: true }).ok
}

export function createRelease({ tag, filePath, title, notes, prerelease }) {
  const args = ['release', 'create', tag, filePath, '--title', title, '--notes', notes || title]
  // UAT = pre-release, Production = ป้าย Latest บนหน้า Releases
  args.push(prerelease ? '--prerelease' : '--latest')
  run('gh', args)
}

export function deleteRelease(tag) {
  const result = run('gh', ['release', 'delete', tag, '--yes', '--cleanup-tag'], { capture: true, allowFail: true })
  if (!result.ok) console.warn(`  (GitHub release ${tag} not found, skipped)`)
}

export function assetUrl(repo, tag, name) {
  return `https://github.com/${repo}/releases/download/${tag}/${name}`
}

// ---------- git: ส่ง releases.json ขึ้น GitHub เพื่อให้หน้าเว็บอัปเดต ----------

export function commitAndPush(message) {
  if (internal) {
    console.log('  The internal website is updated. Refresh the page to see it.')
    return
  }
  const file = relative(root, manifestPath)
  run('git', ['add', file])
  const staged = run('git', ['diff', '--cached', '--quiet', '--', file], { capture: true, allowFail: true })
  if (staged.ok) {
    console.log('  releases.json has no changes to commit.')
    return
  }
  run('git', ['commit', '-m', message, '--', file])
  run('git', ['push'])
  console.log('  Pushed releases.json. The website updates in about 1 minute.')
}
