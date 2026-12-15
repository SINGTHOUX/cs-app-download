import { useContext } from 'react'
import { I18nContext } from '@/i18n/context'

// ใช้ใน component: const { t, lang, setLang, locale, localize } = useI18n()
export default function useI18n() {
  return useContext(I18nContext)
}
