import QrTag from '@/components/QrTag'
import useI18n from '@/hooks/useI18n'
import { apkAbsoluteUrl, apkPath, formatBytes, formatDate, isAbsoluteUrl } from '@/utils/format'

// เวอร์ชันล่าสุดของช่องที่เลือก: เลขเวอร์ชัน ปุ่มดาวน์โหลด และ QR
function LatestRelease({ release, channel, minAndroid, platform }) {
  const { t, locale, localize } = useI18n()
  const isUat = channel.id === 'uat'
  const notes = (release.notes ?? []).map(localize).filter(Boolean)

  return (
    <section className={`latest ${platform.isMobile ? 'latest--mobile' : ''}`}>
      <div className="latest__info">
        <p className="latest__label">
          {t.latestVersion(channel.label)}
          {isUat && <span className="latest__tag">{t.testBuild}</span>}
        </p>
        <p className="latest__version">{release.version}</p>
        <p className="latest__meta">
          <span>{t.updated(formatDate(release.date, locale))}</span>
          <span>{formatBytes(release.size)}</span>
          <span>{t.androidMin(minAndroid)}</span>
        </p>

        {platform.isIOS && <p className="latest__ios">{t.iosOnly}</p>}

        <a className="download-btn" href={apkPath(release.file)} download>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
          </svg>
          {isUat ? t.downloadUat : t.download}
        </a>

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
          url={apkAbsoluteUrl(release.file)}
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
