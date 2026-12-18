export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// locale เช่น 'en-GB' (14 Dec 2026) หรือ 'th-TH' (14 ธ.ค. 2569)
export function formatDate(isoDate, locale = 'en-GB') {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

export const isAbsoluteUrl = (value) => /^https?:\/\//i.test(value)

// path ของไฟล์ใน public/ เช่น '/logo.png' → '/<repo>/logo.png' ตอนอยู่บน GitHub Pages
export function publicUrl(path) {
  if (!path || isAbsoluteUrl(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}

// ลิงก์ดาวน์โหลด APK
// - เวอร์ชันบน GitHub Releases เก็บเป็น URL เต็ม (https://github.com/.../releases/download/...)
// - เวอร์ชันเก่าที่อยู่ใน public/apk เก็บเป็น path เช่น 'uat/cs-app-uat-1.0.6.apk'
export function apkPath(file) {
  if (isAbsoluteUrl(file)) return file
  return publicUrl(`apk/${file}`)
}

// URL เต็ม ใช้ทำ QR code ให้มือถือสแกน
export function apkAbsoluteUrl(file) {
  return new URL(apkPath(file), window.location.origin).href
}

// URL ของหน้านี้ในช่องที่เลือก ใช้ทำ QR เมื่อต้องใส่รหัสก่อนโหลด
export function pageUrl(channelId) {
  const url = new URL(import.meta.env.BASE_URL, window.location.origin)
  url.searchParams.set('channel', channelId)
  return url.href
}

// ชื่อไฟล์จาก path หรือ URL
export function fileName(file) {
  return file.split('/').pop()
}
