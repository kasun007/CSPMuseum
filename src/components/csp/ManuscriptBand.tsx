import styles from './csp.module.css'

/** Navy panel ("manuscript band") for the most important reading block on a page. */
export function ManuscriptBand({ children, className, ...rest }: { children: React.ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`${styles.band} on-ink ${className ?? ''}`} {...rest}>
      {children}
    </section>
  )
}
