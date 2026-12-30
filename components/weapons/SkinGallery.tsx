'use client';

import { useState } from 'react';
import { QuickLink } from '@/components/ui/QuickLink';
import { Stage, kit } from '@/components/catalog/kit';
import { artSet } from '@/lib/art';
import type { SkinTier } from '@/lib/game';
import styles from './weapons.module.css';

export type Skin = { uuid: string; name: string; image: string; chromas: number; levels: number; tier?: SkinTier };

const STEP = 24;

export function SkinGallery({ skins }: { skins: Skin[] }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [tier, setTier] = useState('All');
  const term = query.trim().toLowerCase();
  const tiers = [...new Map(skins.flatMap((skin) => (skin.tier ? [[skin.tier.name, skin.tier] as const] : []))).values()].sort((a, b) => b.rank - a.rank);
  const visible = skins
    .filter((skin) => !term || skin.name.toLowerCase().includes(term))
    .filter((skin) => tier === 'All' || skin.tier?.name === tier)
    .sort((a, b) => (b.tier?.rank ?? -1) - (a.tier?.rank ?? -1) || a.name.localeCompare(b.name));
  const count = (name: string) => (name === 'All' ? skins.length : skins.filter((skin) => skin.tier?.name === name).length);

  return (
    <div>
      <div className={styles.skinBar}>
        {tiers.length > 1 && (
          <div className="glass rail">
            <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by edition">
              {[{ name: 'All', color: '' }, ...tiers].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className="chip"
                  aria-pressed={tier === item.name}
                  onClick={() => {
                    setTier(item.name);
                    setLimit(STEP);
                  }}
                >
                  {item.name !== 'All' && <i className={styles.dot} style={{ background: item.color }} aria-hidden="true" />}
                  {item.name}
                  <span className={styles.count}>{count(item.name)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <input
          className={`field ${styles.skinSearch}`}
          type="search"
          placeholder={`Search ${skins.length} skins`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(STEP);
          }}
          aria-label="Search skins"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length} skins found
      </p>
      {visible.length ? (
        <ul className={styles.skins}>
          {visible.slice(0, limit).map((skin) => (
            <li key={skin.uuid}>
              <QuickLink href={`/catalog/weapons/${skin.uuid}?source=weapon-skins`} className={kit.item}>
                <Stage shape="wide" {...artSet(skin.image, [320, 640], '(max-width:760px) 44vw, 300px')} />
                <span className={kit.caption}>
                  <b>{skin.name}</b>
                  <small className={styles.skinMeta}>
                    {skin.tier && (
                      <span>
                        <i className={styles.dot} style={{ background: skin.tier.color }} aria-hidden="true" />
                        {skin.tier.name}
                      </span>
                    )}
                    {skin.levels > 1 && <span>{skin.levels} levels</span>}
                    {skin.chromas > 1 && <span>{skin.chromas} colors</span>}
                  </small>
                </span>
              </QuickLink>
            </li>
          ))}
        </ul>
      ) : (
        <div className={kit.empty}>
          <b>No skins found</b>
          Try another name or edition.
        </div>
      )}
      {visible.length > limit && (
        <div className="mt-12 flex justify-center">
          <button type="button" className="btn btn-ghost" onClick={() => setLimit((value) => value + STEP)}>
            Show more skins
          </button>
        </div>
      )}
    </div>
  );
}
