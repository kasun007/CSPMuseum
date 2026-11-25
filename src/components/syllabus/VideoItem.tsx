import type { Video } from '@/lib/types'
import styles from './video.module.css'

/** Generated thumbnail (navy block, gold play disc, names) + verified links. */
export function VideoThumb({ names }: { names: string[] }) {
  return (
    <div className={styles.thumb} aria-hidden="true">
      <span className={styles.disc} />
      <span className={styles.thumbNames}>{names.join(' · ')}</span>
    </div>
  )
}

export function VideoItem({ video, names, compact = false }: { video: Video; names: string[]; compact?: boolean }) {
  return (
    <div className={compact ? styles.compact : styles.item}>
      {compact ? <span className={styles.miniThumb} aria-hidden="true"><span className={styles.disc} /></span> : <VideoThumb names={names} />}
      <div className={styles.body}>
        <p className={styles.title}>{video.title}</p>
        <p className={styles.meta}>
          {[video.series, video.length].filter(Boolean).join(' · ')}
        </p>
        <ul className={styles.links}>
          {video.links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
              {l.source ? <span className={styles.source}> · {l.source}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
