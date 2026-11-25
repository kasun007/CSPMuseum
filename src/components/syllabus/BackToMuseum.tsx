'use client'

import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { PillButton } from '../csp/PillButton'

/** Returns to ?from=<hall>&pos=<x,z,yaw>, or to the philosopher's own hall. */
export function museumReturnHref(params: URLSearchParams | null, fallbackHall: string | null): string {
  const from = params?.get('from')
  const pos = params?.get('pos')
  const hall = from && /^[a-z0-9-]+$/.test(from) ? from : fallbackHall
  if (!hall) return '/museum'
  return pos && /^-?[\d.]+,-?[\d.]+,-?[\d.]+$/.test(pos) ? `/museum/${hall}?pos=${pos}` : `/museum/${hall}`
}

function Inner({ hall, variant }: { hall: string | null; variant: 'ink' | 'outline' | 'paper' }) {
  const t = useTranslations('common')
  const params = useSearchParams()
  return (
    <PillButton href={museumReturnHref(params, hall)} variant={variant}>
      {t('backToMuseum')}
    </PillButton>
  )
}

export function BackToMuseum({ hall, variant = 'outline' }: { hall: string | null; variant?: 'ink' | 'outline' | 'paper' }) {
  const t = useTranslations('common')
  return (
    <Suspense
      fallback={
        <PillButton href={hall ? `/museum/${hall}` : '/museum'} variant={variant}>
          {t('backToMuseum')}
        </PillButton>
      }
    >
      <Inner hall={hall} variant={variant} />
    </Suspense>
  )
}
