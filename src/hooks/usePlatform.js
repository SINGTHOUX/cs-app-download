// ดูว่าเปิดหน้านี้จากอุปกรณ์อะไร เพื่อเลือกว่าจะเน้นปุ่มหรือ QR
export default function usePlatform() {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
  const isAndroid = /Android/i.test(ua)
  const isIOS = /iPhone|iPad|iPod/i.test(ua)
  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  return { isAndroid, isIOS, isMobile: isAndroid || isIOS, isLocalhost }
}
