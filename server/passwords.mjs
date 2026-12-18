// รหัสผ่านสำหรับดาวน์โหลด: สร้าง ตรวจ และยกเลิก
// เก็บใน storage/passwords.json เป็น hash เท่านั้น (เปิดไฟล์ดูแล้วไม่รู้รหัสจริง)
import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { storageDir } from '../scripts/lib/common.mjs'

const scryptAsync = promisify(scrypt)
const passwordsPath = join(storageDir, 'passwords.json')

// ตัดตัวที่อ่านสับสนออก (0/O, 1/I/L)
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const LENGTH = 8

// พิมพ์เล็ก/ใหญ่ หรือใส่/ไม่ใส่ขีด ก็ถือว่าเป็นรหัสเดียวกัน
const normalize = (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, '')
const hashOf = (password, salt) => scryptAsync(normalize(password), Buffer.from(salt, 'hex'), 32)

export function loadPasswords() {
  if (!existsSync(passwordsPath)) return { salt: randomBytes(16).toString('hex'), items: [] }
  return JSON.parse(readFileSync(passwordsPath, 'utf8'))
}

function savePasswords(store) {
  mkdirSync(storageDir, { recursive: true })
  const temp = `${passwordsPath}.tmp`
  writeFileSync(temp, `${JSON.stringify(store, null, 2)}\n`, { mode: 0o600 })
  renameSync(temp, passwordsPath)
}

export const isExpired = (item) => Boolean(item.expiresAt) && Date.parse(item.expiresAt) <= Date.now()

// คืนรหัสจริงให้ครั้งเดียวตอนสร้าง
export async function createPassword({ label, channels, days }) {
  const store = loadPasswords()
  const raw = Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
  let id
  do id = randomBytes(3).toString('hex')
  while (store.items.some((x) => x.id === id))

  const item = {
    id,
    label,
    channels,
    createdAt: new Date().toISOString(),
    expiresAt: days ? new Date(Date.now() + days * 86_400_000).toISOString() : null,
    hash: (await hashOf(raw, store.salt)).toString('hex'),
  }
  store.items.push(item)
  savePasswords(store)
  return { password: `${raw.slice(0, 4)}-${raw.slice(4)}`, item }
}

export function revokePassword(id) {
  const store = loadPasswords()
  const item = store.items.find((x) => x.id === id)
  if (!item) return null
  store.items = store.items.filter((x) => x !== item)
  savePasswords(store)
  return item
}

// คืนรายการที่รหัสตรงและใช้กับช่องนี้ได้ (อาจหมดอายุแล้ว ให้ผู้เรียกเช็ก isExpired) หรือ null
export async function findPassword(password, channel) {
  const store = loadPasswords()
  const hash = await hashOf(password, store.salt)
  const item = store.items.find((x) => timingSafeEqual(Buffer.from(x.hash, 'hex'), hash))
  return item?.channels.includes(channel) ? item : null
}
