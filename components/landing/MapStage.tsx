'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SCENE_WIDTHS, artSet } from '@/lib/art';
import styles from './landing.module.css';

type StageMap = { id: string; name: string; splash: string; sites: number | null; callouts: number };

/** One map at a time, as wide as the screen. It opens out from a card as it is scrolled to. */
export function MapStage({ maps, patch }: { maps: StageMap[]; patch: string }) {
  const [at, setAt] = useState(0);
  // Pictures are asked for the first time their map is picked.
  const [seen, setSeen] = useState(() => new Set([0]));
  const map = maps[at]!;
  const pick = (index: number) => {
    setSeen((current) => new Set(current).add(index));
    setAt(index);
  };
  return (
    <section className={`tone-dark ${styles.stage}`} data-band="" data-scrub="" aria-label="Maps in rotation">
      <div className={styles.stageFrame}>
        {maps.map((item, index) =>
          seen.has(index) ? (
            // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
            <img key={item.id} {...artSet(item.splash, SCENE_WIDTHS, '(max-width:760px) 178vh, 112vw')} alt="" loading="lazy" className={styles.stageArt} data-on={index === at} />
          ) : null,
        )}
        <div className={`wrap ${styles.stageInner}`}>
          <h2 className="t-body text-ink">In rotation now, {patch}</h2>
          <div className={styles.stageName} key={map.id}>
            <p className="t-hero">{map.name}</p>
            <p className="t-lead mt-1">
              {map.sites ?? '?'} sites, {map.callouts} callouts
            </p>
          </div>
          <div className={styles.stageFoot}>
            <div className="glass rail">
              <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Choose a map">
                {maps.map((item, index) => (
                  <button key={item.id} type="button" className="chip" aria-pressed={index === at} onClick={() => pick(index)}>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
            <Link href={`/catalog/maps/${map.id}`} className="btn btn-ghost">Explore {map.name}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
