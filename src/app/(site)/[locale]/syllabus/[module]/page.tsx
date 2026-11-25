import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Card } from '@/components/csp/Card'
import { ManuscriptBand } from '@/components/csp/ManuscriptBand'
import { PageShell } from '@/components/csp/PageShell'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { ToBeAdded } from '@/components/csp/ToBeAdded'
import { CompleteToggle, CompletedMark } from '@/components/syllabus/CompleteToggle'
import { ProgressBar } from '@/components/syllabus/ProgressBar'
import { VideoItem } from '@/components/syllabus/VideoItem'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { getStore } from '@/lib/content'
import { asLocale, splitHl } from '@/lib/locale'
import { itemKey } from '@/lib/progress-keys'
import s from '@/styles/page.module.css'

export async function generateStaticParams() {
  const store = await getStore(routing.defaultLocale)
  return store.periods().map((p) => ({ module: p.slug }))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/syllabus/[module]'>): Promise<Metadata> {
  const { locale, module } = await params
  const p = (await getStore(asLocale(locale))).period(module)
  return { title: p?.title ?? 'Module' }
}

const SECTIONS = ['intro', 'background', 'questions', 'movements', 'philosophers', 'terms', 'arguments', 'reading', 'videos', 'objectives', 'selfcheck', 'discussion'] as const

export default async function ModulePage({ params }: PageProps<'/[locale]/syllabus/[module]'>) {
  const { locale: l, module } = await params
  const locale = asLocale(l)
  setRequestLocale(locale)
  const store = await getStore(locale)
  const period = store.period(module)
  if (!period) notFound()
  const t = await getTranslations('syllabus')
  const tc = await getTranslations('common')
  const tv = await getTranslations('videos')
  const people = store.philosophersInPeriod(period.slug)
  const keys = [itemKey('module', period.slug), ...people.filter((p) => p.profiled).map((p) => itemKey('philosopher', p.slug))]
  const { prev, next } = store.periodNeighbours(period.slug)
  const halls = store.hallsForPeriod(period.slug)
  const heading = splitHl(period.title)
  const glossary = store.glossary()
  const videos = period.videos.map((v) => store.video(v)).filter((v) => v !== null)
  const empty = <ToBeAdded />

  return (
    <PageShell className={s.page}>
      <nav aria-label="Breadcrumb" className={s.crumbs}>
        <ol>
          <li>
            <Link href="/syllabus">{t('title')}</Link>
          </li>
          <li aria-current="page">{tc('module', { n: period.order })}</li>
        </ol>
      </nav>
      <div className={s.hero}>
        <div className={s.heroText}>
          <Tag>
            {tc('module', { n: period.order })} · {period.rangeLabel}
          </Tag>
          <SectionHeading as="h1" size="display" before={heading.before} hl={heading.hl} />
          <p className={s.lead} id="intro">
            {period.intro || empty}
          </p>
        </div>
        <aside className={s.side}>
          <Card>
            <div className={s.sideGrid}>
              <div>
                <p className={s.metaLabel}>{t('studyOrder')}</p>
                <ol className={s.list} style={{ marginTop: 'var(--space-2)' }}>
                  {store.periods().map((p) => (
                    <li key={p.slug}>
                      {p.slug === period.slug ? (
                        <strong aria-current="page">{p.title}</strong>
                      ) : (
                        <Link href={`/syllabus/${p.slug}`}>{p.title}</Link>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
              <ProgressBar keys={keys} />
              <div className={s.actions}>
                <CompleteToggle itemKey={itemKey('module', period.slug)} />
              </div>
              <div className={s.actions}>
                {halls.map((h) => (
                  <PillButton key={h.slug} href={`/museum/${h.slug}`} variant="outline" small>
                    {tc('hall', { n: h.number })} · {h.title}
                  </PillButton>
                ))}
                <PillButton href={`/timeline?period=${period.slug}`} variant="outline" small>
                  {t('onTimeline')}
                </PillButton>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <nav aria-label={t('sections')} className={s.sectionTight}>
        <ul className={s.sectionNav} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {SECTIONS.slice(1).map((k) => (
            <li key={k}>
              <a href={`#${k}`}>{t(k)}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section className={s.section} aria-labelledby="background">
        <SectionHeading id="background" before={t('background')} />
        <p className={s.body}>{period.background || empty}</p>
      </section>

      <div className={`${s.section} ${s.grid2}`}>
        <Card as="section" aria-labelledby="questions">
          <h2 id="questions" className={s.cardTitle}>
            {t('questions')}
          </h2>
          {period.questions.length ? (
            <ul className={s.list}>
              {period.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
        <Card as="section" aria-labelledby="objectives">
          <h2 id="objectives" className={s.cardTitle}>
            {t('objectives')}
          </h2>
          {period.objectives.length ? (
            <ul className={s.list}>
              {period.objectives.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
      </div>

      <section className={s.section} aria-labelledby="movements">
        <SectionHeading id="movements" before={t('movements')} />
        <div className={s.gridAuto}>
          {period.movements.map((m) => store.movement(m)).filter((m) => m !== null).map((m) => (
            <Card key={m.slug} label={m.span}>
              <h3 className={s.cardTitle}>{m.name}</h3>
              <p className={s.small} style={{ color: 'var(--color-text)' }}>
                {m.description || empty}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className={s.section} aria-labelledby="philosophers">
        <SectionHeading id="philosophers" before={t('philosophers')} />
        <ul className={`${s.listPlain} ${s.gridAuto}`}>
          {people.map((p) => (
            <li key={p.slug}>
              <Card label={p.datesLabel || tc('toBeAdded')}>
                <h3 className={s.cardTitle} style={{ marginBottom: 'var(--space-2)' }}>
                  <Link href={`/philosophers/${p.slug}`} style={{ color: 'inherit' }}>
                    {p.name}
                  </Link>
                  <CompletedMark itemKey={itemKey('philosopher', p.slug)} />
                </h3>
                <p className={s.small}>{p.profiled ? p.contributions[0] : tc('toBeAdded')}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.section} aria-labelledby="terms">
        <SectionHeading id="terms" before={t('terms')} />
        {period.terms.length ? (
          <ul className={s.chips}>
            {period.terms.map((term) => {
              const g = glossary.find((x) => x.term.toLowerCase().startsWith(term.toLowerCase().split(' (')[0]))
              return (
                <li key={term}>
                  {g ? (
                    <Link className={s.chip} href={`/glossary#${g.slug}`}>
                      {term}
                    </Link>
                  ) : (
                    <span className={s.chip}>{term}</span>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          empty
        )}
      </section>

      <ManuscriptBand className={s.section} aria-labelledby="arguments">
        <Tag tone="ink">{t('arguments')}</Tag>
        <div className={s.bandStack} style={{ marginTop: 'var(--space-6)' }}>
          <h2 id="arguments" className="sr-only">
            {t('arguments')}
          </h2>
          {period.arguments.length
            ? period.arguments.map((a) => (
                <div key={a.name} className={s.bandBlock}>
                  <h3 className={s.bandRowTitle}>{a.name}</h3>
                  <p className={s.bandText} style={{ maxWidth: '48rem' }}>
                    {a.text}
                  </p>
                </div>
              ))
            : empty}
        </div>
      </ManuscriptBand>

      <div className={`${s.section} ${s.grid2}`}>
        <Card as="section" aria-labelledby="reading">
          <h2 id="reading" className={s.cardTitle}>
            {t('reading')}
          </h2>
          {period.reading.length ? (
            <ul className={s.list}>
              {period.reading.map((r) => (
                <li key={r.title}>
                  <em>{r.title}</em>
                  {r.author ? ` — ${r.author}` : ''}
                  {r.note ? <span className={s.small}> · {r.note}</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            empty
          )}
          <Link href="/reading" className={s.linkMore}>
            {t('reading')}
          </Link>
        </Card>
        <Card as="section" aria-labelledby="videos">
          <h2 id="videos" className={s.cardTitle}>
            {t('videos')}
          </h2>
          <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
            {videos.map((v) => (
              <VideoItem key={v.slug} video={v} names={v.philosophers.map((x) => store.philosopher(x)?.name ?? x)} compact />
            ))}
            {videos.length === 0 && period.videoSearches.length === 0 ? empty : null}
          </div>
          {period.videoSearches.length ? (
            <>
              <p className={s.metaLabel} style={{ marginTop: 'var(--space-6)' }}>
                {tv('searchFurther')} — {tv('searchFurtherLead')}
              </p>
              <ul className={s.list}>
                {period.videoSearches.map((v) => (
                  <li key={v.url}>
                    <a href={v.url} target="_blank" rel="noopener noreferrer">
                      {v.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Card>
      </div>

      <section className={s.section} aria-labelledby="selfcheck">
        <SectionHeading id="selfcheck" before={t('selfcheck')} />
        <p className={s.small}>{t('selfcheckHint')}</p>
        <div className="measure" style={{ maxWidth: '48rem' }}>
          {period.selfcheck.length
            ? period.selfcheck.map((q, i) => (
                <details key={q.q} className={s.details}>
                  <summary>
                    <span className={s.question}>
                      {i + 1}. {q.q}
                    </span>
                  </summary>
                  <p className={s.body} style={{ marginTop: 'var(--space-3)' }}>
                    {q.a}
                  </p>
                </details>
              ))
            : empty}
        </div>
      </section>

      <section className={s.section} aria-labelledby="discussion">
        <Card>
          <h2 id="discussion" className={s.cardTitle}>
            {t('discussion')}
          </h2>
          {period.discussion.length ? (
            <ul className={s.list}>
              {period.discussion.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
      </section>

      <nav className={s.pager} aria-label={t('studyOrder')}>
        {prev ? (
          <PillButton href={`/syllabus/${prev.slug}`} variant="outline">
            ← {t('prevModule')}: {prev.title}
          </PillButton>
        ) : (
          <span />
        )}
        {next ? (
          <PillButton href={`/syllabus/${next.slug}`} variant="ink" dot>
            {t('nextModule')}: {next.title} →
          </PillButton>
        ) : null}
      </nav>
    </PageShell>
  )
}
