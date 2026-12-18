import DownloadButton from '@/components/DownloadButton'
import useI18n from '@/hooks/useI18n'
import { formatBytes, formatDate } from '@/utils/format'

// รายการเวอร์ชันเก่า เผื่อต้องย้อนกลับไปใช้
function ReleaseHistory({ releases, channel }) {
  const { t, locale, localize } = useI18n()

  if (releases.length === 0) return null

  return (
    <section className="history" aria-labelledby="history-title">
      <h2 id="history-title">{t.previousVersions}</h2>
      <p className="history__hint">{t.previousHint}</p>
      <ul className="history__list">
        {releases.map((r) => (
          <li key={r.version} className="history__row">
            <span className="history__version">{r.version}</span>
            <span className="history__date">{formatDate(r.date, locale)}</span>
            <span className="history__notes">{localize(r.notes?.[0]) ?? ''}</span>
            <DownloadButton className="history__link" release={r} channel={channel}>
              {t.downloadSize(formatBytes(r.size))}
            </DownloadButton>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ReleaseHistory
