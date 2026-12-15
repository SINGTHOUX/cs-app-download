import { useEffect, useState } from 'react'

// โหลด public/apk/releases.json ตอนเปิดหน้า
// ใช้ no-store เพื่อให้เห็นเวอร์ชันใหม่ทันทีโดยไม่ต้อง build ใหม่
export default function useReleases() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })

  useEffect(() => {
    let cancelled = false

    fetch(`${import.meta.env.BASE_URL}apk/releases.json`, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) {
          const error = new Error(`HTTP ${res.status}`)
          error.status = res.status
          throw error
        }
        return res.json()
      })
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data, error: null })
      })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', data: null, error })
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}
