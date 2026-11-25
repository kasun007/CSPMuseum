import { FooterColophon } from './FooterColophon'
import { SiteHeader } from './SiteHeader'
import { SearchSlot } from './SearchSlot'

/** Paper reading page: CSP header, main landmark, footer colophon. */
export function PageShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <>
      <SiteHeader search={<SearchSlot />} />
      <main id="main" className={`container ${className ?? ''}`} tabIndex={-1}>
        {children}
      </main>
      <FooterColophon />
    </>
  )
}
