import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { BookCard } from '@/components/csp/BookCard'
import { Card } from '@/components/csp/Card'
import { FooterColophon } from '@/components/csp/FooterColophon'
import { ManuscriptBand } from '@/components/csp/ManuscriptBand'
import { Portrait } from '@/components/csp/Portrait'
import { PillButton } from '@/components/csp/PillButton'
import { SectionHeading } from '@/components/csp/SectionHeading'
import { SiteHeader } from '@/components/csp/SiteHeader'
import { Tag } from '@/components/csp/Tag'
import { ToBeAdded } from '@/components/csp/ToBeAdded'
import styles from './styleguide.module.css'

export const metadata: Metadata = { title: 'Style guide', robots: { index: false } }

const COLOURS = [
  'ink',
  'ink-soft',
  'text',
  'muted',
  'paper',
  'surface',
  'line',
  'accent',
  'accent-deep',
  'tint',
]

const TYPE = ['display', 'heading', 'title', 'lead', 'body', 'small', 'tag']

/* Review page for the design system. Sample text below is UI chrome for review only. */
export default async function Styleguide({ params }: PageProps<'/[locale]/styleguide'>) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <>
      <SiteHeader />
      <main id="main" className={`container ${styles.page}`}>
        <Tag>Style guide</Tag>
        <SectionHeading as="h1" size="display" before="CSP design" hl="system" />

        <section className={styles.section}>
          <SectionHeading before="Colour" hl="tokens" />
          <ul className={styles.swatches}>
            {COLOURS.map((c) => (
              <li key={c}>
                <span className={styles.swatch} style={{ background: `var(--color-${c})` }} />
                <code>--color-{c}</code>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <SectionHeading before="Type" hl="scale" />
          {TYPE.map((t) => (
            <p key={t} className={styles.typeRow} style={{ font: `var(--type-${t})`, letterSpacing: `var(--type-${t}-tracking, normal)`, textTransform: t === 'tag' ? 'uppercase' : undefined }}>
              <code>{t}</code> Colombo School of Philosophy
            </p>
          ))}
          <p lang="si" style={{ font: 'var(--type-si-heading)' }}>
            කොළඹ දර්ශන ගුරුකුලය
          </p>
          <p lang="si" style={{ font: 'var(--type-si-body)' }}>
            කොළඹ දර්ශන ගුරුකුලය — si-body, Noto Sans Sinhala
          </p>
        </section>

        <section className={styles.section}>
          <SectionHeading before="Pills and" hl="tags" />
          <div className={styles.row}>
            <PillButton variant="ink" dot>
              Explore this philosopher
            </PillButton>
            <PillButton variant="paper" dot>
              Enter the museum
            </PillButton>
            <PillButton variant="outline">Read the texts</PillButton>
            <PillButton variant="outline" aria-pressed="true">
              Pressed
            </PillButton>
            <Tag>Hall 1 · Ancient philosophy</Tag>
          </div>
        </section>

        <section className={styles.section}>
          <SectionHeading before="Card in" hl="card" />
          <div className={styles.grid3}>
            <Card label="1 · Learning objectives">
              <h3 className={styles.cardTitle}>Card title</h3>
              <p>Card text sits on the paper inner panel.</p>
            </Card>
            <Card label="Placeholder">
              <ToBeAdded />
            </Card>
            <Card label="Stand-in">
              <div style={{ width: 160 }}>
                <Portrait name="Stand-in" />
              </div>
            </Card>
          </div>
        </section>

        <ManuscriptBand className={styles.section}>
          <Tag tone="ink">Read the originals first</Tag>
          <SectionHeading tone="ink" before="Manuscript" hl="band" />
          <div className={styles.row}>
            <PillButton variant="paper" dot>
              Paper pill on navy
            </PillButton>
            <PillButton variant="outline">Outline on navy</PillButton>
          </div>
        </ManuscriptBand>

        <section className={styles.section}>
          <SectionHeading before="Book" hl="cards" />
          <div className={styles.books}>
            <BookCard title="Being and Thought" author="Vangeesa Sumanasekara" meta="Rs. 950" cover="/brand/covers/book-being-and-thought.jpg" coverAlt="Cover of Being and Thought" />
            <BookCard title="Philosophical Papers" author="ed. Ranga Manupriya" meta="Rs. 1,650" cover="/brand/covers/book-philosophical-papers.jpg" coverAlt="Cover of Philosophical Papers" />
            <BookCard title="Untitled" />
          </div>
        </section>
      </main>
      <FooterColophon />
    </>
  )
}
