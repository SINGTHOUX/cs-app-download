import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_CHANNEL, isChannel } from '@/utils/channels'

// เก็บ channel ที่เลือกไว้ใน URL (?channel=uat) เพื่อส่งลิงก์ตรงไปหน้า UAT ได้
function readFromUrl() {
  const value = new URLSearchParams(window.location.search).get('channel')
  return isChannel(value) ? value : DEFAULT_CHANNEL
}

export default function useChannel() {
  const [channel, setChannelState] = useState(readFromUrl)

  const setChannel = useCallback((next) => {
    const url = new URL(window.location.href)
    if (next === DEFAULT_CHANNEL) url.searchParams.delete('channel')
    else url.searchParams.set('channel', next)
    window.history.replaceState(null, '', url)
    setChannelState(next)
  }, [])

  useEffect(() => {
    const onPop = () => setChannelState(readFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  return [channel, setChannel]
}
