import { useCallback, useEffect, useMemo, useState } from 'react'
import { I18nContext } from '@/i18n/context'
import { DEFAULT_LANGUAGE, LANGUAGES, MESSAGES } from '@/i18n/messages'

const STORAGE_KEY = 'apk-hosting-lang'
const isLanguage = (id) => LANGUAGES.some((l) => l.id === id)

// ภาษาเริ่มต้น: ?lang=th ใน URL > ภาษาที่เคยเลือกไว้ > ภาษาอังกฤษ
function initialLanguage() {
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (isLanguage(fromUrl)) return fromUrl
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // บางเบราว์เซอร์ปิด localStorage ไว้ ใช้ค่าเริ่มต้นแทน
  }
  return DEFAULT_LANGUAGE
}

function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage)

  const setLang = useCallback((next) => {
    if (!isLanguage(next)) return
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ไม่เป็นไรถ้าจำไม่ได้
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => {
    const language = LANGUAGES.find((l) => l.id === lang)
    // ข้อความจาก releases.json เขียนได้ทั้งแบบ "ข้อความ" หรือ { "en": "...", "th": "..." }
    const localize = (text) => {
      if (text == null || typeof text === 'string') return text
      return text[lang] ?? text[DEFAULT_LANGUAGE] ?? Object.values(text)[0]
    }
    return { lang, setLang, locale: language.locale, t: MESSAGES[lang], localize }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export default LanguageProvider
