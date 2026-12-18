import DownloadButton from '@/components/DownloadButton'
import IosButton from '@/components/IosButton'
import QrTag from '@/components/QrTag'
import useI18n from '@/hooks/useI18n'
import { apkAbsoluteUrl, formatBytes, formatDate, isAbsoluteUrl, pageUrl } from '@/utils/format'

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
  </svg>
)

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
  </svg>
)

// เวอร์ชันล่าสุดของช่องที่เลือก: เลขเวอร์ชัน ปุ่มดาวน์โหลด และ QR
// ios = ลิงก์ iPhone ของช่องนี้ จาก getIos() (null ถ้ายังไม่ได้ตั้ง)
function LatestRelease({ release, channel, minAndroid, platform, ios }) {
  const { t, locale, localize } = useI18n()
  const isUat = channel.id === 'uat'
  const notes = (release.notes ?? []).map(localize).filter(Boolean)
  const iosLabel = isUat ? t.installOnIphoneUat : t.installOnIphone

  // เปิดจาก iPhone และมีลิงก์ iPhone: แสดงเฉพาะของ iPhone
  const iphoneMode = platform.isIOS && ios

  // ต้องใส่รหัส: QR เปิดหน้านี้บนมือถือ แทนที่จะโหลดไฟล์ทันที
  const qrTargets = [
    { id: 'android', url: release.locked ? pageUrl(channel.id) : apkAbsoluteUrl(release.file), locked: release.locked },
  ]
  if (ios) qrTargets.push({ id: 'ios', url: ios.locked ? pageUrl(channel.id) : ios.url, kind: ios.kind, locked: ios.locked })

  return (
    <section className={`latest ${platform.isMobile ? 'latest--mobile' : ''}`}>
      <div className="latest__info">
        <p className="latest__label">
          {t.latestVersion(channel.label)}
          {isUat && <span className="latest__tag">{t.testBuild}</span>}
        </p>

        {iphoneMode ? (
          <>
            <p className="latest__version">{ios.version || release.version}</p>
            <p className="latest__meta">
              <span>{t.iphoneBuild}</span>
              <span>{ios.kind === 'appstore' ? t.viaAppStore : t.viaTestflight}</span>
            </p>
            <IosButton className="download-btn" ios={ios} channel={channel}>
              <PhoneIcon />
              {iosLabel}
            </IosButton>
          </>
        ) : (
          <>
            <p className="latest__version">{release.version}</p>
            <p className="latest__meta">
              <span>{t.updated(formatDate(release.date, locale))}</span>
              <span>{formatBytes(release.size)}</span>
              <span>{t.androidMin(minAndroid)}</span>
            </p>

            {platform.isIOS && <p className="latest__ios">{t.iosOnly}</p>}

            <div className="latest__actions">
              <DownloadButton className="download-btn" release={release} channel={channel}>
                <DownloadIcon />
                {isUat ? t.downloadUat : t.download}
              </DownloadButton>
              {/* บนคอมแสดงปุ่ม iPhone เป็นปุ่มรอง (บน Android ไม่ต้องแสดง) */}
              {ios && !platform.isMobile && (
                <IosButton className="download-btn download-btn--secondary" ios={ios} channel={channel} newTab>
                  <PhoneIcon />
                  {iosLabel}
                </IosButton>
              )}
            </div>
          </>
        )}

        {notes.length > 0 && (
          <div className="latest__notes">
            <h2>{t.whatsNew}</h2>
            <ul>
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!platform.isMobile && (
        <QrTag
          // key: เปลี่ยนช่องแล้วให้ QR กลับไปเริ่มที่ Android
          key={channel.id}
          targets={qrTargets}
          version={release.version}
          stamp={isUat ? 'UAT' : null}
          // เตือนเรื่อง localhost เฉพาะไฟล์ที่อยู่ในเครื่อง ลิงก์ GitHub มือถือเปิดได้เสมอ
          isLocalhost={platform.isLocalhost && !isAbsoluteUrl(release.file)}
        />
      )}
    </section>
  )
}

export default LatestRelease
