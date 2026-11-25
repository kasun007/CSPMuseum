import Image from 'next/image'
import styles from './csp.module.css'

/** Book with a true-colour cover (never grayscale), title, author and a meta line. */
export function BookCard({
  title,
  author,
  meta,
  cover,
  coverAlt,
  href,
}: {
  title: string
  author?: string
  meta?: React.ReactNode
  cover?: string | null
  coverAlt?: string
  href?: string
}) {
  const body = (
    <>
      <div className={styles.bookCover}>
        {cover ? (
          <Image src={cover} alt={coverAlt ?? ''} width={500} height={700} sizes="(max-width: 760px) 45vw, 200px" />
        ) : (
          <div className={styles.bookCoverEmpty} aria-hidden="true" />
        )}
      </div>
      <div className={styles.bookBody}>
        <h3 className={styles.bookTitle}>{title}</h3>
        {author ? <p className={styles.bookAuthor}>{author}</p> : null}
        {meta ? <p className={styles.bookMeta}>{meta}</p> : null}
      </div>
    </>
  )
  return (
    <article className={styles.book}>
      {href ? (
        <a href={href} className={styles.bookLink} target="_blank" rel="noopener noreferrer">
          {body}
        </a>
      ) : (
        body
      )}
    </article>
  )
}
