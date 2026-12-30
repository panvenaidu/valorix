'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { track } from '@/lib/analytics';
import type { LineupPicture } from './lineup';
import { Icon } from './Icons';
import { Sheet } from './Sheet';
import styles from './lineups.module.css';

/** One lineup on the whole screen: the clip plays, or the photos swipe as steps. */
export function Viewer({
  row,
  title,
  caption,
  note,
  urls,
  actions,
  onClose,
}: {
  row: LineupPicture;
  title: string;
  caption: string;
  note: string | null;
  urls: Record<string, string>;
  actions?: ReactNode;
  onClose: () => void;
}) {
  const steps = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const count = row.kind === 'photos' ? row.media.length : 1;

  function go(next: number) {
    const box = steps.current;
    box?.scrollTo({ left: Math.max(0, Math.min(count - 1, next)) * box.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  useEffect(() => {
    if (count < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(step + 1);
      if (event.key === 'ArrowLeft') go(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const clip = row.kind === 'video' ? urls[row.media[0]!] : undefined;
  return (
    <Sheet screen label={title} onClose={onClose}>
      <div className={styles.viewer}>
        <div className={styles.viewerBar}>
          <button type="button" className={styles.round} onClick={onClose} aria-label="Close"><Icon name="close" /></button>
          {count > 1 && <p className={styles.viewerStep} aria-live="polite">Step {step + 1} of {count}</p>}
          <div className={styles.viewerActions}>{actions}</div>
        </div>
        <div className={styles.viewerStage}>
          {row.kind === 'video' ? (
            clip ? (
              <video
                src={clip}
                poster={row.poster ? urls[row.poster] : undefined}
                controls
                autoPlay
                playsInline
                aria-label={`${title}, clip`}
                onPlay={(event) => {
                  if (event.currentTarget.currentTime < 0.2) track('video_play', { kind: 'lineup' });
                }}
              />
            ) : (
              <p className="text-ink-3">Loading clip…</p>
            )
          ) : (
            <>
              <div
                ref={steps}
                className={`${styles.steps} no-scrollbar`}
                onScroll={(event) => setStep(Math.round(event.currentTarget.scrollLeft / Math.max(1, event.currentTarget.clientWidth)))}
              >
                {row.media.map((path, index) => (
                  <div key={path} className={styles.step}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
                    {urls[path] ? <img src={urls[path]} alt={`Step ${index + 1} of ${count}`} /> : <p className="text-ink-3">Loading…</p>}
                  </div>
                ))}
              </div>
              {count > 1 && (
                <>
                  <button type="button" className={`${styles.round} ${styles.arrow}`} disabled={step === 0} onClick={() => go(step - 1)} aria-label="Previous step"><Icon name="back" /></button>
                  <button type="button" className={`${styles.round} ${styles.arrow} ${styles.arrowNext}`} disabled={step >= count - 1} onClick={() => go(step + 1)} aria-label="Next step"><Icon name="next" /></button>
                </>
              )}
            </>
          )}
        </div>
        <div className={styles.viewerText}>
          <h2>{title}</h2>
          <p>{caption}</p>
          {note && <p className={styles.viewerNote}>{note}</p>}
        </div>
      </div>
    </Sheet>
  );
}
