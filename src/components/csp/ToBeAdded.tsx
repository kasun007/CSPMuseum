import { useTranslations } from 'next-intl'

/** Visible placeholder for content not yet supplied. Never replaced by invented text. */
export function ToBeAdded({ as: As = 'span' }: { as?: 'p' | 'span' | 'li' }) {
  const t = useTranslations('common')
  return <As className="to-be-added">{t('toBeAdded')}</As>
}
