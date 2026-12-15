import useI18n from '@/hooks/useI18n'
import { CHANNELS } from '@/utils/channels'

// ปุ่มสลับระหว่าง Production / UAT พร้อมบอกเวอร์ชันล่าสุดของแต่ละช่อง
// versions: เลขเวอร์ชันที่จะแสดงแทนของ APK เช่นตอนเปิดจาก iPhone { uat: '1.0.7 (42)' }
function ChannelSwitch({ value, onChange, channels, versions = {} }) {
  const { t } = useI18n()

  return (
    <div className="channel-switch" role="group" aria-label={t.chooseChannel}>
      {CHANNELS.map((c) => {
        const latest = channels[c.id]?.[0]
        const version = versions[c.id] ?? latest?.version
        const active = c.id === value
        return (
          <button
            key={c.id}
            type="button"
            className={`channel-switch__btn channel-switch__btn--${c.id}`}
            aria-pressed={active}
            onClick={() => onChange(c.id)}
          >
            <span className="channel-switch__label">{c.label}</span>
            <span className="channel-switch__version">{version ?? t.noneYet}</span>
          </button>
        )
      })}
    </div>
  )
}

export default ChannelSwitch
