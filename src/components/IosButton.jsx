import { useState } from 'react'
import PasswordDialog from '@/components/PasswordDialog'

// ปุ่มติดตั้งบน iPhone
// - ios.locked (internal server): กดแล้วต้องใส่รหัสผ่านก่อนถึงจะได้ลิงก์
// - อื่น ๆ: เปิด TestFlight / App Store ได้ทันที
function IosButton({ ios, channel, className, newTab, children }) {
  const [open, setOpen] = useState(false)

  if (!ios.locked) {
    return (
      <a className={className} href={ios.url} {...(newTab && { target: '_blank', rel: 'noreferrer' })}>
        {children}
      </a>
    )
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <PasswordDialog ios={ios} channel={channel} onClose={() => setOpen(false)} />}
    </>
  )
}

export default IosButton
