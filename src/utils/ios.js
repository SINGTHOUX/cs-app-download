// ลิงก์ติดตั้งบน iPhone (TestFlight หรือ App Store) ของแต่ละช่อง จาก releases.json
//   คืนค่า { url, version?, kind } หรือ { locked: true, version?, kind } บน internal server
//   (locked = server ซ่อนลิงก์ไว้ ต้องใส่รหัสผ่านก่อนถึงจะได้)
//   "ios": { "uat": { "url": "https://testflight.apple.com/join/...", "version": "1.0.6 (41)" } }
// ตั้งค่าด้วย: npm run ios -- --channel uat --url <ลิงก์> --version "1.0.6 (41)"
export function getIos(data, channelId) {
  const entry = data?.ios?.[channelId]
  if (!entry) return null
  const value = typeof entry === 'string' ? { url: entry } : entry
  if (value.locked) return value
  if (!/^https:\/\//i.test(value.url ?? '')) return null
  return { ...value, kind: iosKind(value.url) }
}

// 'appstore' = App Store แบบ unlisted (ไม่หมดอายุ), 'testflight' = TestFlight (build หมดอายุ 90 วัน)
export function iosKind(url) {
  return /^https:\/\/apps\.apple\.com\//i.test(url) ? 'appstore' : 'testflight'
}

// เลขเวอร์ชัน iPhone ของทุกช่องที่ตั้งไว้ { uat: '1.0.7 (42)' }
export function iosVersions(data) {
  const out = {}
  for (const id of Object.keys(data?.ios ?? {})) {
    const ios = getIos(data, id)
    if (ios?.version) out[id] = ios.version
  }
  return out
}
