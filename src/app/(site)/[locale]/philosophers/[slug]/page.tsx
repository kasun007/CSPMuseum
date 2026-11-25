import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Card } from '@/components/csp/Card'
import { ManuscriptBand } from '@/components/csp/ManuscriptBand'
import { PageShell } from '@/components/csp/PageShell'
import { PillButton } from '@/components/csp/PillButton'
import { Portrait } from '@/components/csp/Portrait'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { Tag } from '@/components/csp/Tag'
import { ToBeAdded } from '@/components/csp/ToBeAdded'
import { BackToMuseum } from '@/components/syllabus/BackToMuseum'
import { CompleteToggle } from '@/components/syllabus/CompleteToggle'
import { VideoItem } from '@/components/syllabus/VideoItem'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { getStore } from '@/lib/content'
import { asLocale, mentions, splitAround } from '@/lib/locale'
import { itemKey } from '@/lib/progress-keys'
import s from '@/styles/page.module.css'

export async function generateStaticParams() {
  const store = await getStore(routing.defaultLocale)
  return store.philosophers().map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps<'/[locale]/philosophers/[slug]'>): Promise<Metadata> {
  const { locale, slug } = await params
  const p = (await getStore(asLocale(locale))).philosopher(slug)
  return { title: p ? p.name : 'Philosopher', description: p?.bio.slice(0, 160) || undefined }
}

export default async function StudyPage({ params }: PageProps<'/[locale]/philosophers/[slug]'>) {
  const { locale: l, slug } = await params
  const locale = asLocale(l)
  setRequestLocale(locale)
  const store = await getStore(locale)
  const p = store.philosopher(slug)
  if (!p) notFound()
  const t = await getTranslations('study')
  const tc = await getTranslations('common')
  const tt = await getTranslations('texts')
  const tx = await getTranslations('exhibit')

  const period = p.period ? store.period(p.period) : null
  const prevModule = period ? store.periodNeighbours(period.slug).prev : null
  const hall = store.hallOf(p.slug)
  const unit = store.unitNumber(p.slug)
  const related = store.related(p.slug)
  const movements = store.movementsFor(p)
  const books = store.booksBy(p.slug)
  const videos = store.videosFor(p.slug)
  const args = period?.arguments.filter((a) => mentions(`${a.name} ${a.text}`, p.name)) ?? []
  const discussion = period?.discussion.filter((q) => mentions(q, p.name)) ?? []
  const objectives = period?.objectives.filter((q) => mentions(q, p.name)) ?? []
  const heading = splitAround(p.fullName || p.name, p.name)
  const empty = <ToBeAdded />
  const emptyInk = <ToBeAdded />

  return (
    <PageShell className={s.page}>
      <nav aria-label="Breadcrumb" className={s.crumbs}>
        <ol>
          <li>
            <Link href="/museum">{t('breadcrumbMuseum')}</Link>
          </li>
          {hall ? (
            <li>
              <Link href={`/museum/${hall.slug}`}>{tc('hall', { n: hall.number })}</Link>
            </li>
          ) : null}
          <li aria-current="page">{p.name}</li>
          <li>
            → <Link href={period ? `/syllabus/${period.slug}` : '/syllabus'}>{t('breadcrumbSyllabus')}</Link>
          </li>
        </ol>
      </nav>

      <div className={s.hero}>
        <div className={s.heroText}>
          <Tag>
            {period ? t('tag', { name: p.name, n: period.order }) : p.name}
            {unit ? ` · ${t('unit', { n: unit })}` : ''}
          </Tag>
          <SectionHeading as="h1" size="display" before={heading.before} hl={heading.hl} after={heading.after} />
          <p className={s.small}>
            {[p.datesLabel || tc('toBeAdded'), p.place, movements.map((m) => m.name).join(', ')].filter(Boolean).join(' · ')}
          </p>
          <p className={s.lead}>{p.bio || (p.note ? p.note : t('notProfiled'))}</p>
          {!p.profiled && p.note ? <p className={s.lead}>{t('notProfiled')}</p> : null}
        </div>
        <aside className={s.side}>
          <Card>
            <div className={s.sideGrid}>
              <div>
                <p className={s.metaLabel}>{t('commitment')}</p>
                <p className={s.metaValue}>{period ? `${tc('module', { n: period.order })} · ${period.title}` : tc('toBeAdded')}</p>
              </div>
              <div>
                <p className={s.metaLabel}>{t('prerequisite')}</p>
                <p className={s.body}>
                  {prevModule ? (
                    <Link href={`/syllabus/${prevModule.slug}`}>{t('prerequisiteModule', { n: prevModule.order, title: prevModule.title })}</Link>
                  ) : (
                    t('prerequisiteNone')
                  )}
                </p>
              </div>
              {p.difficulty ? (
                <div>
                  <p className={s.metaLabel}>{tc('difficulty')}</p>
                  <p className={s.body}>{tc(`difficulty${p.difficulty}`)}</p>
                </div>
              ) : null}
              <div className={s.actions}>
                <PillButton href="#objectives" variant="ink" dot>
                  {t('beginUnit')}
                </PillButton>
                <BackToMuseum hall={hall?.slug ?? null} />
              </div>
              {p.profiled ? <CompleteToggle itemKey={itemKey('philosopher', p.slug)} /> : null}
            </div>
          </Card>
          <div style={{ marginTop: 'var(--space-6)', maxWidth: 220 }}>
            <Portrait name={p.name} image={p.portrait} sizes="220px" />
          </div>
        </aside>
      </div>

      <div className={`${s.section} ${s.grid3}`}>
        <Card as="section" label={`1 · ${t('objectives')}`} aria-labelledby="objectives">
          <h2 id="objectives" className={s.cardTitle}>
            {t('objectivesHeading')}
          </h2>
          {objectives.length ? (
            <ul className={s.list}>
              {objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
        <Card as="section" label={`2 · ${t('background')}`} aria-labelledby="background">
          <h2 id="background" className={s.cardTitle}>
            {[p.place.split(',')[0], p.datesLabel].filter(Boolean).join(', ') || tc('toBeAdded')}
          </h2>
          {movements.length ? (
            <ul className={s.listPlain}>
              {movements.map((m) => (
                <li key={m.slug} className={s.small} style={{ color: 'var(--color-text)' }}>
                  <strong>{m.name}</strong> ({m.span}). {m.description}
                </li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
        <Card as="section" label={`3 · ${t('method')}`} aria-labelledby="method">
          <h2 id="method" className={s.cardTitle}>
            {t('contributions')}
          </h2>
          {p.contributions.length ? (
            <ul className={s.list}>
              {p.contributions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
          {p.concepts.length ? (
            <ul className={s.chips} style={{ marginTop: 'var(--space-4)' }}>
              {p.concepts.map((c) => (
                <li key={c}>
                  <span className={s.chip}>{c}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      </div>

      <ManuscriptBand className={s.section} aria-labelledby="works">
        <div className={s.bandGrid}>
          <div>
            <Tag tone="ink">{t('readOriginals')}</Tag>
            <SectionHeading id="works" tone="ink" before={t('worksHeadingBefore')} hl={t('worksHeadingHl')} />
            {p.works.length ? (
              <ul className={s.bandRows}>
                {p.works.map((w) => (
                  <li key={w.title}>
                    <span className={s.bandRowTitle}>{w.title}</span>
                    {w.year ? <span className={s.bandRowMeta}>{w.year}</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <div style={{ marginTop: 'var(--space-6)' }}>{emptyInk}</div>
            )}
          </div>
          <div className={s.bandStack}>
            <div className={s.bandBlock}>
              <p className={s.bandLabel}>{t('primaryReading')}</p>
              {books.length ? (
                <ul className={s.bandList}>
                  {books.map((b) => (
                    <li key={b.slug}>
                      <Link href={`/texts?book=${b.slug}`}>
                        <em>{b.title}</em>
                      </Link>
                      {b.firstPublished ? ` (${b.firstPublished})` : ''} —{' '}
                      {b.legalTexts.length
                        ? b.legalTexts.map((x) => (
                            <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer">
                              {x.label} ({x.licence})
                            </a>
                          ))
                        : tt('noLegalText')}
                    </li>
                  ))}
                </ul>
              ) : (
                emptyInk
              )}
            </div>
            <div className={s.bandBlock}>
              <p className={s.bandLabel}>{t('arguments')}</p>
              {args.length ? (
                <ul className={s.bandList}>
                  {args.map((a) => (
                    <li key={a.name}>
                      <strong>{a.name}.</strong> {a.text}
                    </li>
                  ))}
                </ul>
              ) : (
                emptyInk
              )}
            </div>
            <div className={s.bandBlock}>
              <p className={s.bandLabel}>{t('watch')}</p>
              {videos.length ? (
                <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                  {videos.map((v) => (
                    <VideoItem key={v.slug} video={v} names={[]} compact />
                  ))}
                </div>
              ) : (
                emptyInk
              )}
            </div>
          </div>
        </div>
      </ManuscriptBand>

      <div className={`${s.section} ${s.grid2}`}>
        <Card as="section" aria-labelledby="understand">
          <h2 id="understand" className={s.cardTitle}>
            {t('understand')}
          </h2>
          <p className={s.body}>{p.understand || empty}</p>
        </Card>
        <Card as="section" aria-labelledby="criticisms">
          <h2 id="criticisms" className={s.cardTitle}>
            {t('criticisms')}
          </h2>
          <p className={s.body}>{p.criticisms || empty}</p>
        </Card>
      </div>

      <div className={`${s.section} ${s.grid3}`}>
        <Card as="section" label={t('discussion')} aria-labelledby="discussion">
          <h2 id="discussion" className="sr-only">
            {t('discussion')}
          </h2>
          {discussion.length ? (
            <ul className={s.list}>
              {discussion.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          ) : (
            empty
          )}
        </Card>
        <Card as="section" label={t('related')} aria-labelledby="related">
          <h2 id="related" className="sr-only">
            {t('related')}
          </h2>
          {related.length ? (
            <ul className={s.listPlain}>
              {related.map((r) => (
                <li key={`${r.philosopher.slug}-${r.kind}-${r.direction}`}>
                  <Link className={s.chip} href={`/philosophers/${r.philosopher.slug}`}>
                    {r.philosopher.name}
                    <span className={s.chipKind}>· {tc(`kind_${r.kind}`)}</span>
                  </Link>
                  <p className={s.small} style={{ marginTop: 'var(--space-1)' }}>
                    {r.note}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            empty
          )}
          <Link href={`/network?focus=${p.slug}`} className={s.linkMore}>
            {tx('followConnections')}
          </Link>
        </Card>
        <Card as="section" label={t('furtherReading')} aria-labelledby="further">
          <h2 id="further" className="sr-only">
            {t('furtherReading')}
          </h2>
          {p.reading.length ? (
            <ul className={s.list}>
              {p.reading.map((r) => (
                <li key={r.title}>
                  {r.author ? `${r.author}, ` : ''}
                  <em>{r.title}</em>
                </li>
              ))}
            </ul>
          ) : (
            empty
          )}
          {p.referenceUrl ? (
            <a href={p.referenceUrl} target="_blank" rel="noopener noreferrer" className={s.linkMore} style={{ marginTop: 'var(--space-2)' }}>
              {t('reference')}
            </a>
          ) : null}
          <Link href="/reading" className={s.linkMore}>
            {t('openReadingList')}
          </Link>
        </Card>
      </div>
    </PageShell>
  )
}
