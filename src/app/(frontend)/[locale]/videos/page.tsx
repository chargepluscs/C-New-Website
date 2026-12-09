import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { FinalCta } from '@/components/home/final-cta'
import { ButtonAnchor } from '@/components/ui/button'
import { Section } from '@/components/ui/section'
import { VideoGrid } from '@/components/video/video-grid'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import { getSettings } from '@/lib/settings'
import { getSiteVideos } from '@/lib/youtube/site-videos'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'Videos' })
  return pageMetadata({ locale, path: routes.videos, title: t('title'), description: t('lede') })
}

/** /videos (§8.1 D): pinned videos, then the channel's latest uploads. 404 while switched off. */
export default async function VideosPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const settings = await getSettings(locale)
  if (!settings.youtube.enabled) notFound()
  const t = await getTranslations({ locale, namespace: 'Videos' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const videos = await getSiteVideos(locale)
  const channel = settings.youtube.channelUrl || settings.socials.youtube

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
        actions={
          channel ? (
            <ButtonAnchor href={channel} target="_blank" rel="noopener" variant="outline">
              {t('youtube')}
            </ButtonAnchor>
          ) : null
        }
      />
      <Section tone="light">
        <h2 className="sr-only">{t('title')}</h2>
        {videos.length ? (
          <VideoGrid videos={videos} locale={locale} />
        ) : (
          <p className="text-slate-600">{t('empty')}</p>
        )}
      </Section>
      <FinalCta locale={locale} />
    </>
  )
}
