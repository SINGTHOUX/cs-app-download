#!/usr/bin/env node
// อัปโหลด APK ขึ้น GitHub Releases แล้วเพิ่มเวอร์ชันนี้ใน public/apk/releases.json
//
// วิธีใช้:
//   npm run release -- <ไฟล์.apk> --channel uat --version 1.2.0 --notes "แก้บัค A"
//   npm run release -- <ไฟล์.apk> --channel production --version 1.2.0 --notes "แก้บัค A" --notes "เพิ่ม B"
//   npm run release -- <ไฟล์.apk> --channel production --version 1.2.0 --notes-file notes.txt
//
// notes.txt: 1 บรรทัด = 1 ข้อใน "What's new" (บรรทัดว่างและเครื่องหมาย - หรือ • ข้างหน้าจะถูกตัดออก)
//
// --channel ต้องใส่ทุกครั้ง (production หรือ uat) กันการปล่อยไฟล์ผิดช่อง
// เสร็จแล้ว script จะ commit + push releases.json ให้ หน้าเว็บอัปเดตเองใน ~1 นาที
// ใส่ --no-push ถ้าอยาก commit เอง
//
// ใส่ --internal เมื่อรันบน internal server: เก็บ APK ใน storage/ และต้องใส่รหัสก่อนโหลด (ไม่ใช้ GitHub)

import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'
import {
  CHANNEL_LABELS,
  VERSION_PATTERN,
  apkDir,
  appSlug,
  assetUrl,
  commitAndPush,
  createRelease,
  fail,
  fileInfo,
  githubRepo,
  internal,
  loadManifest,
  mb,
  parseChannel,
  releaseExists,
  releaseTag,
  saveManifest,
} from './lib/common.mjs'

const USAGE = [
  'Usage: npm run release -- <file.apk> --channel uat --version 1.2.0 --notes "What changed"',
  '       npm run release -- <file.apk> --channel uat --version 1.2.0 --notes-file notes.txt',
  '       --channel: production (or prod), uat',
].join('\n')

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    channel: { type: 'string', short: 'c' },
    version: { type: 'string', short: 'v' },
    notes: { type: 'string', short: 'n', multiple: true },
    'notes-file': { type: 'string', short: 'f' },
    date: { type: 'string' },
    'no-push': { type: 'boolean' },
    internal: { type: 'boolean' },
  },
})

const source = positionals[0]
if (!source) fail('No APK file given', USAGE)
if (!existsSync(source)) fail(`File not found: ${source}`, USAGE)
if (!source.toLowerCase().endsWith('.apk')) fail('The file must be an .apk', USAGE)
if (!values.channel) fail('Missing --channel (production or uat)', USAGE)
const channel = parseChannel(values.channel)
if (!channel) fail(`Unknown channel "${values.channel}"`, USAGE)
if (!values.version) fail('Missing --version', USAGE)
if (!VERSION_PATTERN.test(values.version)) {
  fail('--version may only contain letters, numbers, dots, dashes, plus and underscore (e.g. 1.2.0 or 1.2.0-rc1)')
}

const manifest = loadManifest()
const releases = manifest.channels[channel]
if (releases.some((r) => r.version === values.version)) {
  fail(`Version ${values.version} already exists in ${channel}`)
}

const label = CHANNEL_LABELS[channel]
const tag = releaseTag(channel, values.version)
const assetName = `${appSlug(manifest)}${channel === 'uat' ? '-uat' : ''}-${values.version}.apk`
// รวม notes จาก --notes และ --notes-file
const notes = [...(values.notes ?? [])]
if (values['notes-file']) {
  if (!existsSync(values['notes-file'])) fail(`Notes file not found: ${values['notes-file']}`)
  const lines = readFileSync(values['notes-file'], 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*•]\s*/, '').trim())
    .filter(Boolean)
  notes.push(...lines)
}

// เก็บไฟล์ใน storage/apk/<channel>/ ของ server นี้
function storeInternal() {
  const file = `${channel}/${assetName}`
  const target = join(apkDir, file)
  mkdirSync(join(apkDir, channel), { recursive: true })
  copyFileSync(source, target)
  return { file, locked: true, ...fileInfo(target) }
}

// อัปโหลดขึ้น GitHub Releases
function uploadToGithub() {
  const repo = githubRepo()
  if (releaseExists(tag)) fail(`GitHub release ${tag} already exists in ${repo}`)

  // copy เป็นชื่อไฟล์ที่ต้องการก่อนอัปโหลด (ชื่อไฟล์บน GitHub = ชื่อไฟล์ที่ส่งขึ้นไป)
  const workDir = mkdtempSync(join(tmpdir(), 'apk-release-'))
  const upload = join(workDir, assetName)
  copyFileSync(source, upload)
  const { size, sha256 } = fileInfo(upload)

  console.log(`\nUploading ${assetName} (${mb(size)}) to ${repo} as ${tag}…\n`)
  createRelease({
    tag,
    filePath: upload,
    title: `${manifest.app.name} ${values.version} (${label})`,
    notes: [...notes.map((n) => `- ${n}`), '', `SHA-256: \`${sha256}\``].join('\n').trim(),
    prerelease: channel === 'uat',
  })
  rmSync(workDir, { recursive: true, force: true })
  return { file: assetUrl(repo, tag, assetName), tag, size, sha256 }
}

try {
  const stored = internal ? storeInternal() : uploadToGithub()
  releases.unshift({
    version: values.version,
    date: values.date ?? new Date().toISOString().slice(0, 10),
    ...stored,
    notes,
  })
  saveManifest(manifest)

  console.log(`\n✓ Added ${manifest.app.name} ${values.version} to ${label}`)
  console.log(`  ${internal ? 'File:    ' : 'Download:'} ${stored.file}`)
  console.log(`  SHA-256:  ${stored.sha256}`)
  console.log(`  Source:   ${basename(source)}\n`)

  if (values['no-push']) {
    console.log('Skipped push. Commit and push public/apk/releases.json to update the website.\n')
  } else {
    commitAndPush(`release: ${label} ${values.version}`)
    console.log('')
  }
} catch (error) {
  fail(error.message)
}
