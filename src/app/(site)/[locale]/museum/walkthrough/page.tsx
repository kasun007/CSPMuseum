import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell } from '@/components/csp/PageShell'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { asLocale } from '@/lib/locale'
import s from '@/styles/page.module.css'

export async function generateMetadata({ params }: PageProps<'/[locale]/museum/walkthrough'>): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: 'walkthrough' })
  return { title: t('title') }
}

/** The design walkthrough (design/walkthrough, copied to public/walkthrough by scripts/sync-walkthrough.mjs), embedded. */
export default async function WalkthroughPage({ params }: PageProps<'/[locale]/museum/walkthrough'>) {
  setRequestLocale(asLocale((await params).locale))
  const t = await getTranslations('walkthrough')
  return (
    <PageShell className={s.page}>
      <div className={s.heroText}>
        <Tag>{t('tag')}</Tag>
        <SectionHeading as="h1" size="display" before={t('headingBefore')} hl={t('headingHl')} />
        <p className={s.lead}>{t('lead')}</p>
        <div className={s.actions}>
          <PillButton href="/walkthrough/index.html" external variant="ink" dot>
            {t('openFull')}
          </PillButton>
        </div>
      </div>
      <div className={s.sectionTight}>
        <iframe
          src="/walkthrough/index.html"
          title={t('frameTitle')}
          allow="fullscreen; autoplay"
          style={{ display: 'block', width: '100%', height: 'min(80vh, 860px)', border: '1px solid var(--color-line)', borderRadius: 'var(--radius-xl)', background: 'var(--color-ink)' }}
        />
        <p className={s.small} style={{ marginTop: 'var(--space-3)' }}>
          {t('note')}
        </p>
      </div>
    </PageShell>
  )
}
