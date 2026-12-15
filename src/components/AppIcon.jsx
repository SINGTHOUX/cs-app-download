import useI18n from '@/hooks/useI18n'
import { publicUrl } from '@/utils/format'

// ไอคอนแอป: ถ้าใส่ "icon" ใน releases.json จะใช้รูปนั้น ไม่งั้นใช้ไอคอนหูฟังเริ่มต้น
function AppIcon({ src, name }) {
  const { t } = useI18n()

  if (src) {
    return <img className="app-icon" src={publicUrl(src)} alt={t.iconAlt(name)} width="56" height="56" />
  }

  return (
    <svg className="app-icon" viewBox="0 0 56 56" role="img" aria-label={t.iconAlt(name)}>
      <rect width="56" height="56" rx="14" fill="var(--go)" />
      <path
        d="M16 31v-4a12 12 0 0 1 24 0v4"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="13" y="29" width="7" height="11" rx="3" fill="#fff" />
      <rect x="36" y="29" width="7" height="11" rx="3" fill="#fff" />
      <path d="M39.5 40c0 3-3 4.5-7.5 4.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="31" cy="44.5" r="2.2" fill="#fff" />
    </svg>
  )
}

export default AppIcon
