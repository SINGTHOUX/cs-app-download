#!/usr/bin/env node
// ลบ APK เวอร์ชันเก่า: ลบ GitHub release + รายการใน releases.json แล้ว push ขึ้น GitHub
//
// ลบทีละเวอร์ชัน:
//   npm run remove -- --channel uat --version 1.0.6
//
// เก็บไว้แค่ N เวอร์ชันล่าสุด (ลบที่เก่ากว่านั้น):
//   npm run prune -- --keep 10                  (ทุกช่อง)
//   npm run prune -- --keep 5 --channel uat     (เฉพาะช่อง uat)
//
// --dry-run  ดูว่าจะลบอะไรโดยยังไม่ลบจริง
// --yes      ข้ามการถามยืนยัน
// --no-push  ไม่ต้อง commit + push releases.json ให้
// --internal ลบจาก storage/ ของ internal server แทน GitHub

import { existsSync, unlinkSync } from 'node:fs'
import { join, relative } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import {
  CHANNELS,
  apkDir,
  commitAndPush,
  deleteRelease,
  fail,
  githubRepo,
  isUrl,
  loadManifest,
  mb,
  parseChannel,
  root,
  saveManifest,
} from './lib/common.mjs'

const USAGE = [
  'Usage:',
  '  npm run remove -- --channel uat --version 1.0.6',
  '  npm run prune -- --keep 10 [--channel uat] [--dry-run]',
].join('\n')

const { values } = parseArgs({
  options: {
    channel: { type: 'string', short: 'c' },
    version: { type: 'string', short: 'v' },
    keep: { type: 'string', short: 'k' },
    'dry-run': { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' },
    'no-push': { type: 'boolean' },
    internal: { type: 'boolean' },
  },
})

let channel = null
if (values.channel) {
  channel = parseChannel(values.channel)
  if (!channel) fail(`Unknown channel "${values.channel}"`, USAGE)
}

if (values.version && values.keep) fail('Use either --version or --keep, not both', USAGE)
if (!values.version && !values.keep) fail('Missing --version or --keep', USAGE)
if (values.version && !channel) fail('Missing --channel (production or uat)', USAGE)

const keep = values.keep === undefined ? null : Number(values.keep)
if (keep !== null && (!Number.isInteger(keep) || keep < 1)) {
  fail('--keep must be a whole number of 1 or more (the latest version is always kept)', USAGE)
}

const manifest = loadManifest()

// รวบรวมรายการที่จะลบ (releases เรียงจากใหม่ไปเก่า)
const targets = []
for (const c of channel ? [channel] : CHANNELS) {
  const releases = manifest.channels[c]
  if (values.version) {
    const release = releases.find((r) => r.version === values.version)
    if (!release) fail(`Version ${values.version} not found in ${c}`)
    targets.push({ channel: c, release, isLatest: releases[0] === release })
  } else {
    for (const release of releases.slice(keep)) targets.push({ channel: c, release, isLatest: false })
  }
}

if (targets.length === 0) {
  console.log(`\nNothing to remove. Each channel already has ${keep} or fewer versions.\n`)
  process.exit(0)
}

const where = (release) => (release.tag ? `GitHub release ${release.tag}` : relative(root, join(apkDir, release.file)))
const totalBytes = targets.reduce((sum, t) => sum + (t.release.size ?? 0), 0)

console.log(`\nThese ${targets.length} version(s) will be removed (${mb(totalBytes)}):\n`)
for (const { channel: c, release, isLatest } of targets) {
  const note = isLatest ? '  ← latest; the previous version becomes the latest' : ''
  console.log(`  ${c.padEnd(10)} ${release.version.padEnd(14)} ${release.date}  ${where(release)}${note}`)
}
console.log('')

if (values['dry-run']) {
  console.log('Dry run: nothing was removed.\n')
  process.exit(0)
}

if (!values.yes) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question('Delete these permanently? (y/N) ')
  rl.close()
  if (answer.trim().toLowerCase() !== 'y') {
    console.log('\nCancelled. Nothing was removed.\n')
    process.exit(0)
  }
}

try {
  if (targets.some((t) => t.release.tag)) githubRepo()

  for (const { channel: c, release } of targets) {
    if (release.tag) {
      deleteRelease(release.tag)
    } else if (!isUrl(release.file)) {
      const filePath = join(apkDir, release.file)
      if (existsSync(filePath)) unlinkSync(filePath)
    }
    manifest.channels[c] = manifest.channels[c].filter((r) => r !== release)
  }
  saveManifest(manifest)
  console.log(`\n✓ Removed ${targets.length} version(s).`)

  if (values['no-push']) {
    console.log('Skipped push. Commit and push public/apk/releases.json to update the website.\n')
  } else {
    const names = targets.map((t) => `${t.channel} ${t.release.version}`).join(', ')
    commitAndPush(`remove: ${names}`)
    console.log('')
  }
} catch (error) {
  fail(error.message)
}
