import { Link } from '@/i18n/navigation'
import styles from './csp.module.css'

type Variant = 'ink' | 'paper' | 'outline'
type Common = { variant?: Variant; dot?: boolean; children: React.ReactNode; className?: string; small?: boolean }
type AsLink = Common & { href: string; external?: boolean; onClick?: never; type?: never } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>
type AsButton = Common & { href?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>

/** Every control is a pill: ink (navy), paper (light) or outline. `dot` adds the gold dot. */
export function PillButton(props: AsLink | AsButton) {
  const { variant = 'outline', dot, children, className, small, ...rest } = props
  const cls = `${styles.pill} ${styles[`pill_${variant}`]} ${small ? styles.pillSmall : ''} ${className ?? ''}`
  const inner = (
    <>
      <span>{children}</span>
      {dot ? <span className={styles.dot} aria-hidden="true" /> : null}
    </>
  )
  if ('href' in rest && typeof rest.href === 'string') {
    const { href, external, ...a } = rest as AsLink
    if (external || /^https?:/.test(href)) {
      return (
        <a className={cls} href={href} target="_blank" rel="noopener noreferrer" {...a}>
          {inner}
        </a>
      )
    }
    return (
      <Link className={cls} href={href} {...a}>
        {inner}
      </Link>
    )
  }
  const b = rest as Omit<AsButton, keyof Common>
  return (
    <button type="button" className={cls} {...b}>
      {inner}
    </button>
  )
}
