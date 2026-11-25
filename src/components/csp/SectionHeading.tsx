import styles from './csp.module.css'

type Props = {
  /** Text before the gold word */
  before?: React.ReactNode
  /** The single highlighted (gold) word */
  hl?: React.ReactNode
  /** Text after the gold word */
  after?: React.ReactNode
  children?: React.ReactNode
  as?: 'h1' | 'h2' | 'h3'
  size?: 'display' | 'heading' | 'title'
  id?: string
  tone?: 'paper' | 'ink'
  className?: string
}

/** Heading with at most one gold word: <SectionHeading before="Read the" hl="originals" /> */
export function SectionHeading({ before, hl, after, children, as: As = 'h2', size = 'heading', id, tone = 'paper', className }: Props) {
  return (
    <As id={id} className={`${styles[size]} ${tone === 'ink' ? styles.headingInk : ''} ${className ?? ''}`}>
      {children ?? (
        <>
          {before}
          {before && hl ? ' ' : null}
          {hl ? <em className="hl">{hl}</em> : null}
          {after}
        </>
      )}
    </As>
  )
}
