import { useEffect } from 'react'
import AppIcon from '@/components/AppIcon'
import AppPreview from '@/components/AppPreview'
import ChannelSwitch from '@/components/ChannelSwitch'
import CopyText from '@/components/CopyText'
import InstallSteps from '@/components/InstallSteps'
import LanguageSwitch from '@/components/LanguageSwitch'
import LatestRelease from '@/components/LatestRelease'
import ReleaseHistory from '@/components/ReleaseHistory'
import useChannel from '@/hooks/useChannel'
import useI18n from '@/hooks/useI18n'
import usePlatform from '@/hooks/usePlatform'
import useReleases from '@/hooks/useReleases'
import { getChannel } from '@/utils/channels'
import { fileName } from '@/utils/format'
import { getIos, iosVersions } from '@/utils/ios'
import './DownloadPage.css'

function DownloadPage() {
  const { status, data, error } = useReleases()
  const [channelId, setChannel] = useChannel()
  const { t, localize } = useI18n()
  const platform = usePlatform()
  const channel = getChannel(channelId)
  const appName = localize(data?.app?.name) ?? 'App'

  useEffect(() => {
    document.title = t.pageTitle(appName, channel.id === 'uat')
  }, [appName, channel.id, t])

  if (status === 'loading') {
    return <main className="page page--center">{t.loading}</main>
  }

  if (status === 'error') {
    return (
      <main className="page page--center">
        <div className="notice">
          <h1>{t.loadErrorTitle}</h1>
          <p>{error.status ? t.loadErrorHttp(error.status) : error.message}</p>
          <p>{t.loadErrorHint}</p>
        </div>
      </main>
    )
  }

  const { app } = data
  const channels = data.channels ?? {}
  const [latest, ...older] = channels[channel.id] ?? []
  const ios = getIos(data, channel.id)

  return (
    <main className="page" data-channel={channel.id}>
      <header className="masthead">
        <AppIcon src={app.icon} name={appName} />
        <div className="masthead__text">
          <h1 className="masthead__name">
            {appName}
            <span className="masthead__badge">{t.internalOnly}</span>
          </h1>
          <p className="masthead__desc">{localize(app.description)}</p>
        </div>
        <LanguageSwitch />
        <ChannelSwitch
          value={channel.id}
          onChange={setChannel}
          channels={channels}
          versions={platform.isIOS ? iosVersions(data) : undefined}
        />
      </header>

      {!latest ? (
        <section className="notice">
          <h2>{t.emptyTitle(channel.label)}</h2>
          <p>{t.emptyBody}</p>
          <pre>
            npm run release -- path/to/app.apk --channel {channel.id} --version 1.0.0 --notes "{t.emptyNotes}"
            {data.internal && ' --internal'}
          </pre>
        </section>
      ) : (
        <>
          <LatestRelease release={latest} channel={channel} minAndroid={app.minAndroid} platform={platform} ios={ios} />
          <AppPreview screenshots={app.screenshots} />
          <InstallSteps key={channel.id} hasIos={Boolean(ios)} iosKind={ios?.kind} defaultTab={platform.isIOS ? 'ios' : 'android'} />
          <ReleaseHistory releases={older} channel={channel} />

          {latest.sha256 && (
            <footer className="footer">
              <CopyText label={t.sha256Of(fileName(latest.file))} text={latest.sha256} />
            </footer>
          )}
        </>
      )}
    </main>
  )
}

export default DownloadPage
