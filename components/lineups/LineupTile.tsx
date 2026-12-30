import type { ReactNode } from 'react';
import { type LineupPicture, mediaLabel } from './lineup';
import { PlayIcon } from './Icons';
import styles from './lineups.module.css';

/** The picture of a lineup. Nothing but this picture downloads until the lineup is opened. */
export function LineupTile({ row, title, urls, onOpen, children }: { row: LineupPicture; title: string; urls: Record<string, string>; onOpen: () => void; children?: ReactNode }) {
  const cover = row.kind === 'video' ? row.poster : row.media[0];
  const src = cover ? urls[cover] : undefined;
  return (
    <div className={`${styles.tile} tone-dark`}>
      <button type="button" className={styles.tileOpen} onClick={onOpen} aria-label={`Open ${title}, ${mediaLabel(row).toLowerCase()}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
        {src && <img src={src} alt="" loading="lazy" decoding="async" />}
        {row.kind === 'video' ? (
          <span className={styles.play}><PlayIcon size={22} /></span>
        ) : (
          row.media.length > 1 && <span className={styles.count}>{mediaLabel(row)}</span>
        )}
      </button>
      {children}
    </div>
  );
}
