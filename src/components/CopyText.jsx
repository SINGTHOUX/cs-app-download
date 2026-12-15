import { useState } from 'react'
import useI18n from '@/hooks/useI18n'

// แสดงข้อความยาว ๆ (เช่น SHA-256) พร้อมปุ่มคัดลอก
function CopyText({ text, label }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="copy-text">
      <span className="copy-text__label">{label}</span>
      <code className="copy-text__value">{text}</code>
      <button type="button" className="copy-text__btn" onClick={copy}>
        {copied ? t.copied : t.copy}
      </button>
    </div>
  )
}

export default CopyText
