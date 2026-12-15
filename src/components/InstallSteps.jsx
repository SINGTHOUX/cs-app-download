import useI18n from '@/hooks/useI18n'

function InstallSteps() {
  const { t } = useI18n()

  return (
    <section className="install" aria-labelledby="install-title">
      <h2 id="install-title">{t.installTitle}</h2>
      <ol className="install__steps">
        {t.steps.map((step) => (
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
