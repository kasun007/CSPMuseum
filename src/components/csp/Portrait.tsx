import Image from 'next/image'
import { useTranslations } from 'next-intl'
import styles from './portrait.module.css'

export type PortraitImage = {
  url: string
  alt: string
  credit: string
  licence: string
  sourceUrl?: string | null
}

/**
 * A licensed portrait (grayscale, with credit and licence) or the labelled stand-in bust.
 * Never shows an unlicensed or generated image as authentic.
 */
export function Portrait({
  name,
  image,
  tone = 'paper',
  sizes = '300px',
  showCaption = true,
}: {
  name: string
  image?: PortraitImage | null
  tone?: 'paper' | 'ink'
  sizes?: string
  showCaption?: boolean
}) {
  const t = useTranslations('common')
  return (
    <figure className={`${styles.figure} ${tone === 'ink' ? styles.ink : ''}`}>
      <div className={styles.frame}>
        {image ? (
          <Image src={image.url} alt={image.alt} fill sizes={sizes} className={`photo ${styles.img}`} />
        ) : (
          <Image src="/brand/stand-in-bust.svg" alt={`${name} — ${t('standIn')}`} fill sizes={sizes} className={styles.img} unoptimized />
        )}
      </div>
      {showCaption ? (
        <figcaption className={styles.caption}>
          {image ? (
            <>
              {image.credit} · {image.licence}
            </>
          ) : (
            t('standIn')
          )}
        </figcaption>
      ) : null}
    </figure>
  )
}
