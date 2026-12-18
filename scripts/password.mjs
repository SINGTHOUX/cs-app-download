#!/usr/bin/env node
// สร้าง / ดู / ยกเลิก รหัสผ่านสำหรับดาวน์โหลด APK (รันบน internal server)
//
//   npm run password -- --channel uat --label "QA team"
//   npm run password -- --channel production --label "Branch A" --days 30
//   npm run password -- --channel all --label "IT"
//   npm run password -- --list
//   npm run password -- --revoke a1b2c3
//
// รหัสแสดงให้เห็นครั้งเดียวตอนสร้าง มีผลทันทีโดยไม่ต้อง restart server

import { parseArgs } from 'node:util'
import { createPassword, isExpired, loadPasswords, revokePassword } from '../server/passwords.mjs'
import { CHANNELS, fail, parseChannel } from './lib/common.mjs'

const USAGE = [
  'Usage:',
  '  npm run password -- --channel uat --label "QA team" [--days 30]',
  '  npm run password -- --list',
  '  npm run password -- --revoke <id>',
  '  --channel: production (or prod), uat, all',
].join('\n')

const { values } = parseArgs({
  options: {
    channel: { type: 'string', short: 'c' },
    label: { type: 'string', short: 'l' },
    days: { type: 'string', short: 'd' },
    list: { type: 'boolean' },
    revoke: { type: 'string' },
  },
})

const day = (iso) => (iso ? iso.slice(0, 10) : 'never')

if (values.list) {
  const { items } = loadPasswords()
  if (!items.length) console.log('\nNo passwords yet.\n')
  else {
    console.table(
      items.map((x) => ({
        id: x.id,
        label: x.label,
        channels: x.channels.join(', '),
        created: day(x.createdAt),
        expires: day(x.expiresAt) + (isExpired(x) ? ' (expired)' : ''),
      })),
    )
  }
} else if (values.revoke) {
  const item = revokePassword(values.revoke)
  if (!item) fail(`Password id "${values.revoke}" not found. See: npm run password -- --list`)
  console.log(`\n✓ Revoked "${item.label}" (${item.channels.join(', ')}). It can no longer be used.\n`)
} else {
  if (!values.channel) fail('Missing --channel (production, uat or all)', USAGE)
  const channel = parseChannel(values.channel)
  const channels = values.channel.toLowerCase() === 'all' ? CHANNELS : channel && [channel]
  if (!channels) fail(`Unknown channel "${values.channel}"`, USAGE)
  if (!values.label?.trim()) fail('Missing --label (who this password is for)', USAGE)
  const days = values.days === undefined ? null : Number(values.days)
  if (days !== null && (!Number.isInteger(days) || days < 1 || days > 3650)) {
    fail('--days must be a whole number from 1 to 3650')
  }

  const { password, item } = await createPassword({ label: values.label.trim(), channels, days })
  console.log(`\n  Password:  ${password}\n`)
  console.log(`  For:       ${item.label}`)
  console.log(`  Channel:   ${item.channels.join(', ')}`)
  console.log(`  Expires:   ${day(item.expiresAt)}`)
  console.log(`  ID:        ${item.id}  (to revoke: npm run password -- --revoke ${item.id})`)
  console.log('\n  Save it now. It is not shown again.\n')
}
