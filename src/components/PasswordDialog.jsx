import { useEffect, useId, useRef, useState } from 'react'
import useI18n from '@/hooks/useI18n'

const API = `${import.meta.env.BASE_URL}api/download`

// ส่งรหัสให้ server ตรวจ ถ้าถูกจะได้ลิงก์โหลด APK ชั่วคราว หรือลิงก์ TestFlight / App Store
async function requestLink(body) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    return res.ok ? { url: data.url ?? `${API}/${data.token}` } : { error: data.error, minutes: data.minutes }
  } catch {
    return { error: 'offline' }
  }
}

// release = เวอร์ชัน APK ที่จะโหลด หรือส่ง ios แทนถ้าเป็นการติดตั้งบน iPhone
function PasswordDialog({ release, ios, channel, onClose }) {
  const { t } = useI18n()
  const id = useId()
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const [password, setPassword] = useState('')
  const [checking, setChecking] = useState(false)
  const [failure, setFailure] = useState(null)
  const [url, setUrl] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  async function onSubmit(event) {
    event.preventDefault()
    if (checking) return
    setChecking(true)
    setFailure(null)
    const result = await requestLink(
      ios
        ? { channel: channel.id, platform: 'ios', password }
        : { channel: channel.id, version: release.version, password },
    )
    setChecking(false)
    // ปิดหน้าต่างไประหว่างรอ ไม่ต้องโหลด
    if (!dialogRef.current?.open) return

    if (result.error) {
      setFailure(result)
      inputRef.current?.select()
    } else {
      setUrl(result.url)
      // Android: เริ่มโหลด APK ทันที / iPhone: เปิด TestFlight หรือ App Store ทันที
      // ถ้าเบราว์เซอร์ไม่เปิดให้ ยังมีปุ่มสำรองในหน้าต่างนี้
      window.location.assign(result.url)
    }
  }

  const errorText = failure && (t.passwordErrors[failure.error] ?? t.passwordErrors.offline)(channel.label, failure.minutes)
  const close = () => dialogRef.current?.close()

  return (
    <dialog ref={dialogRef} className="password-dialog" aria-labelledby={`${id}-title`} onClose={onClose}>
      {url && ios ? (
        <div role="status">
          <h2 id={`${id}-title`}>{ios.kind === 'appstore' ? t.openingAppStore : t.openingTestflight}</h2>
          <p className="password-dialog__hint">{t.openingHint}</p>
          <div className="password-dialog__actions">
            <button type="button" className="password-dialog__btn" onClick={close}>
              {t.close}
            </button>
            <a
              ref={(link) => link?.focus()}
              className="password-dialog__btn password-dialog__btn--primary"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {ios.kind === 'appstore' ? t.openAppStore : t.openTestflight}
            </a>
          </div>
        </div>
      ) : url ? (
        <div role="status">
          <h2 id={`${id}-title`}>{t.downloadStarted}</h2>
          <p className="password-dialog__hint">{t.downloadStartedBody}</p>
          <a className="password-dialog__retry" href={url}>
            {t.downloadRetry}
          </a>
          <div className="password-dialog__actions">
            <button type="button" className="password-dialog__btn" onClick={close}>
              {t.close}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <h2 id={`${id}-title`}>{ios ? t.passwordTitleIos : t.passwordTitle}</h2>
          <p className="password-dialog__hint">{ios ? t.passwordHintIos(channel.label) : t.passwordHint(channel.label, release.version)}</p>
          <label htmlFor={`${id}-input`}>{t.passwordLabel}</label>
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="text"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="XXXX-XXXX"
            maxLength={40}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            aria-invalid={Boolean(failure)}
            aria-describedby={failure ? `${id}-error` : undefined}
          />
          {errorText && (
            <p id={`${id}-error`} className="password-dialog__error" role="alert">
              {errorText}
            </p>
          )}
          <div className="password-dialog__actions">
            <button type="button" className="password-dialog__btn" onClick={close}>
              {t.passwordCancel}
            </button>
            <button
              type="submit"
              className="password-dialog__btn password-dialog__btn--primary"
              disabled={checking || !password.trim()}
            >
              {checking ? t.passwordChecking : ios ? t.passwordSubmitIos : t.passwordSubmit}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}

export default PasswordDialog
