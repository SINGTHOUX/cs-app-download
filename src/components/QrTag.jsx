import { QRCodeSVG } from 'qrcode.react'
import useI18n from '@/hooks/useI18n'

// QR code ในรูปป้ายแขวนกล่องพัสดุ ให้สแกนจากมือถือเพื่อโหลด APK
function QrTag({ url, version, stamp, isLocalhost }) {
  const { t } = useI18n()

  return (
    <figure className="qr-tag">
      <span className="qr-tag__hole" aria-hidden="true" />
      {stamp && <span className="qr-tag__stamp">{stamp}</span>}
      <div className="qr-tag__code">
        <QRCodeSVG
          value={url}
          size={176}
          level="M"
          marginSize={0}
          fgColor="#241B1B"
          bgColor="#FFFFFF"
          title={t.qrTitle(version)}
        />
      </div>
      <figcaption>
        <strong>{t.scanTitle}</strong>
        <span>{t.scanBody}</span>
      </figcaption>
      {isLocalhost && <p className="qr-tag__warn">{t.localhostWarn}</p>}
    </figure>
  )
}

export default QrTag
