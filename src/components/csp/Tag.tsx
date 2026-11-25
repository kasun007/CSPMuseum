import styles from './csp.module.css'

export function Tag({ children, tone = 'paper' }: { children: React.ReactNode; tone?: 'paper' | 'ink' }) {
  return <span className={`${styles.tag} ${tone === 'ink' ? styles.tagInk : ''}`}>{children}</span>
}
