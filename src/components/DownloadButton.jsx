import { useState } from 'react'
import PasswordDialog from '@/components/PasswordDialog'
import { apkPath } from '@/utils/format'

// ปุ่มโหลด APK
// - release.locked (อยู่บน internal server): กดแล้วต้องใส่รหัสผ่านก่อน
// - อื่น ๆ (GitHub Releases): โหลดได้ทันที
function DownloadButton({ release, channel, className, children }) {
  const [open, setOpen] = useState(false)

  if (!release.locked) {
    return (
      <a className={className} href={apkPath(release.file)} download>
        {children}
      </a>
    )
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <PasswordDialog release={release} channel={channel} onClose={() => setOpen(false)} />}
    </>
  )
}

export default DownloadButton
