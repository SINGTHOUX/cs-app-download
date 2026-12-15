import useI18n from '@/hooks/useI18n'
import { LANGUAGES } from '@/i18n/messages'

// ปุ่มสลับภาษาเล็ก ๆ: EN / TH
function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()

  return (
    <div className="lang-switch" role="group" aria-label={t.language}>
      {LANGUAGES.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          title={l.name}
          aria-pressed={l.id === lang}
          onClick={() => setLang(l.id)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

export default LanguageSwitch
