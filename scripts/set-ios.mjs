#!/usr/bin/env node
// ตั้งลิงก์ติดตั้งบน iPhone (TestFlight public link หรือ App Store) ของแต่ละช่อง
//
//   npm run ios -- --channel uat --url https://testflight.apple.com/join/AbCd1234 --version "1.0.6 (41)"
//   npm run ios -- --channel production --url https://testflight.apple.com/join/XyZ98765
//   npm run ios -- --channel uat --remove          (เอาปุ่ม iPhone ของช่องนี้ออก)
//
// --version ไม่บังคับ: เลขเวอร์ชันที่แสดงบน iPhone (ไม่ใส่ = ใช้เลขเวอร์ชันของ APK ล่าสุด)
// เสร็จแล้ว commit + push releases.json ให้ (ใส่ --no-push ถ้าจะทำเอง)
// ใส่ --internal เมื่อรันบน internal server

import { parseArgs } from 'node:util'
import { CHANNEL_LABELS, commitAndPush, fail, loadManifest, parseChannel, saveManifest } from './lib/common.mjs'

const USAGE = [
  'Usage:',
  '  npm run ios -- --channel uat --url https://testflight.apple.com/join/AbCd1234 [--version "1.0.6 (41)"]',
  '  npm run ios -- --channel uat --remove',
].join('\n')

const { values } = parseArgs({
  options: {
    channel: { type: 'string', short: 'c' },
    url: { type: 'string', short: 'u' },
    version: { type: 'string', short: 'v' },
    remove: { type: 'boolean' },
    'no-push': { type: 'boolean' },
    internal: { type: 'boolean' },
  },
})

if (!values.channel) fail('Missing --channel (production or uat)', USAGE)
const channel = parseChannel(values.channel)
if (!channel) fail(`Unknown channel "${values.channel}"`, USAGE)
if (!values.remove && !values.url) fail('Missing --url (or use --remove)', USAGE)

const LINK = /^https:\/\/(testflight\.apple\.com\/join\/[A-Za-z0-9]+|apps\.apple\.com\/\S+)$/
if (values.url && !LINK.test(values.url.trim())) {
  fail('--url must be a TestFlight public link (https://testflight.apple.com/join/...) or an App Store link (https://apps.apple.com/...)')
}

const manifest = loadManifest()
const label = CHANNEL_LABELS[channel]
manifest.ios ??= {}

if (values.remove) {
  delete manifest.ios[channel]
  console.log(`\n✓ Removed the iPhone link for ${label}.`)
} else {
  manifest.ios[channel] = { url: values.url.trim(), ...(values.version ? { version: values.version } : {}) }
  console.log(`\n✓ ${label} iPhone link: ${manifest.ios[channel].url}`)
  if (values.version) console.log(`  iPhone version: ${values.version}`)
}
saveManifest(manifest)

try {
  if (values['no-push']) {
    console.log('Skipped push. Commit and push public/apk/releases.json to update the website.\n')
  } else {
    commitAndPush(values.remove ? `ios: remove ${label} link` : `ios: set ${label} link`)
    console.log('')
  }
} catch (error) {
  fail(error.message)
}
