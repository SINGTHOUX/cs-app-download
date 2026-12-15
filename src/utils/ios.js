// ลิงก์ติดตั้งบน iPhone (TestFlight หรือ App Store) ของแต่ละช่อง จาก releases.json
//   "ios": { "uat": { "url": "https://testflight.apple.com/join/...", "version": "1.0.6 (41)" } }
// ตั้งค่าด้วย: npm run ios -- --channel uat --url <ลิงก์> --version "1.0.6 (41)"
export function getIos(data, channelId) {
  const entry = data?.ios?.[channelId]
  if (!entry) return null
  const value = typeof entry === 'string' ? { url: entry } : entry
  return /^https:\/\//i.test(value.url ?? '') ? value : null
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
