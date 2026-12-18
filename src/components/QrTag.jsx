import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import useI18n from '@/hooks/useI18n'

// QR code ในรูปป้ายแขวนกล่องพัสดุ ให้สแกนจากมือถือ
// targets: [{ id: 'android' | 'ios', url, kind?, locked? }] ถ้ามีมากกว่า 1 จะมีปุ่มสลับ Android / iPhone
function QrTag({ targets, version, stamp, isLocalhost }) {
  const { t } = useI18n()
  const [targetId, setTargetId] = useState(targets[0].id)
  const target = targets.find((x) => x.id === targetId) ?? targets[0]
  const isIos = target.id === 'ios'

  let body = isIos ? t.scanBodyIos : t.scanBody
  if (target.locked) body = isIos ? t.scanBodyIosLocked : t.scanBodyLocked
  else if (target.kind === 'appstore') body = t.scanBodyIosStore

  return (
    <figure className="qr-tag">
      <span className="qr-tag__hole" aria-hidden="true" />
      {stamp && <span className="qr-tag__stamp">{stamp}</span>}

      {targets.length > 1 && (
        <div className="qr-tag__switch" role="group" aria-label={t.qrTargets}>
          {targets.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={x.id === target.id}
              onClick={() => setTargetId(x.id)}
            >
              {x.id === 'ios' ? t.qrIphone : t.qrAndroid}
            </button>
          ))}
        </div>
      )}

      <div className="qr-tag__code">
        <QRCodeSVG
          value={target.url}
          size={176}
          level="M"
          marginSize={0}
          fgColor="#241B1B"
          bgColor="#FFFFFF"
          title={t.qrTitle(version)}
        />
      </div>
      <figcaption>
        <strong>{isIos ? t.scanTitleIos : t.scanTitle}</strong>
        <span>{body}</span>
      </figcaption>
      {isLocalhost && (!isIos || target.locked) && <p className="qr-tag__warn">{t.localhostWarn}</p>}
    </figure>
  )
}

export default QrTag
