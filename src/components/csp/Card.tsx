import styles from './csp.module.css'

/** Card-in-card: white card with a border and 8px padding around a paper inner panel. */
export function Card({
  children,
  label,
  className,
  innerClassName,
  as: As = 'div',
  ...rest
}: {
  children: React.ReactNode
  label?: React.ReactNode
  className?: string
  innerClassName?: string
  as?: 'div' | 'section' | 'article' | 'aside'
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <As className={`${styles.card} ${className ?? ''}`} {...rest}>
      <div className={`${styles.cardInner} ${innerClassName ?? ''}`}>
        {label ? <p className={styles.cardLabel}>{label}</p> : null}
        {children}
      </div>
    </As>
  )
}
