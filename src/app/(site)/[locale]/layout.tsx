import type { Metadata } from 'next'
import Script from 'next/script'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { notoSinhala, workSans } from '@/app/fonts'
import { routing } from '@/i18n/routing'
import { motionBootScript } from '@/lib/preferences'
import '@/styles/globals.css'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home' })
  const b = await getTranslations({ locale, namespace: 'brand' })
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
    title: { default: `${t('title')} · ${b('name')}`, template: `%s · ${b('name')}` },
    description: t('tagline').replace(/[“”]/g, ''),
    icons: { icon: '/brand/logo-owl.jpg' },
  }
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'header' })
  return (
    <html lang={locale} className={`${workSans.variable} ${notoSinhala.variable}`} suppressHydrationWarning>
      <body>
        <Script id="motion-boot" strategy="beforeInteractive">
          {motionBootScript}
        </Script>
        <a href="#main" className="skip-link">
          {t('skip')}
        </a>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
