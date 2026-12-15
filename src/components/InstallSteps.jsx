import { useState } from 'react'
import useI18n from '@/hooks/useI18n'

// ขั้นตอนติดตั้ง: ถ้ามีลิงก์ iPhone จะมีแท็บ Android / iPhone และเปิดแท็บที่ตรงกับเครื่องให้
// iosKind: 'testflight' | 'appstore' เลือกขั้นตอนของ iPhone ให้ตรงกับลิงก์
function InstallSteps({ hasIos, iosKind = 'testflight', defaultTab = 'android' }) {
  const { t } = useI18n()
  const [tab, setTab] = useState(hasIos ? defaultTab : 'android')
  const iosSteps = iosKind === 'appstore' ? t.iosStoreSteps : t.iosSteps
  const steps = tab === 'ios' ? iosSteps : t.steps

  return (
    <section className="install" aria-labelledby="install-title">
      <div className="install__head">
        <h2 id="install-title">{hasIos ? t.installTitleAll : t.installTitle}</h2>
        {hasIos && (
          <div className="install__tabs" role="group" aria-label={t.qrTargets}>
            {['android', 'ios'].map((id) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
                {id === 'ios' ? t.qrIphone : t.qrAndroid}
              </button>
            ))}
          </div>
        )}
      </div>
      <ol className="install__steps">
        {steps.map((step) => (
          <li key={step.title}>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default InstallSteps
