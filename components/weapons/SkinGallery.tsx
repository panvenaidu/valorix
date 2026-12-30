'use client';

import { useState } from 'react';
import type { SkinTier } from '@/lib/game';
import styles from './weapons.module.css';

export type Skin = { uuid: string; name: string; image: string; chromas: number; levels: number; tier?: SkinTier };

export function SkinGallery({ skins }: { skins: Skin[] }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(24);
  const [tier, setTier] = useState('All');
  const term = query.trim().toLowerCase();
  const tiers = [...new Map(skins.flatMap((skin) => (skin.tier ? [[skin.tier.name, skin.tier] as const] : []))).values()].sort((a, b) => b.rank - a.rank);
  const visible = skins
    .filter((skin) => !term || skin.name.toLowerCase().includes(term))
    .filter((skin) => tier === 'All' || skin.tier?.name === tier)
    .sort((a, b) => (b.tier?.rank ?? -1) - (a.tier?.rank ?? -1) || a.name.localeCompare(b.name));
  return (
    <div>
      <div className={styles.skinBar}>
        <input
          className="field"
          type="search"
          placeholder={`Search ${skins.length} skins`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(24);
          }}
          aria-label="Search skins"
          style={{ maxWidth: 320 }}
        />
        <span className="font-mono-hud text-xs text-[#8b94a1]">{visible.length} shown</span>
      </div>
      {tiers.length > 1 && (
        <div className="glass rail mb-5">
        <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by edition">
          {[{ name: 'All', color: '#ff4655' }, ...tiers].map((item) => (
            <button
              key={item.name}
              type="button"
              className="chip shrink-0 cursor-pointer"
              aria-pressed={tier === item.name}
              style={{ ['--chip' as string]: item.color }}
              onClick={() => {
                setTier(item.name);
                setLimit(24);
              }}
            >
              {item.name}
              {item.name !== 'All' && <span className="ml-1.5 opacity-60">{skins.filter((skin) => skin.tier?.name === item.name).length}</span>}
            </button>
          ))}
        </div>
        </div>
      )}
      <ul className={styles.skins}>
        {visible.slice(0, limit).map((skin) => (
          <li key={skin.uuid} className={styles.skin} style={skin.tier ? { borderTop: `2px solid ${skin.tier.color}` } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- remote skin art */}
            <img src={skin.image} alt="" loading="lazy" />
            <span className={styles.skinName}>{skin.name}</span>
            <span className={styles.skinMeta}>
              {skin.tier && (
                <span className="inline-flex items-center gap-1.5" style={{ color: skin.tier.color }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote tier icon */}
                  {skin.tier.icon && <img src={skin.tier.icon} alt="" className="!m-0 !h-3.5 !w-3.5" />}
                  {skin.tier.name}
                </span>
              )}
              {skin.levels > 1 && <span>{skin.levels} levels</span>}
              {skin.chromas > 1 && <span>{skin.chromas} variants</span>}
            </span>
          </li>
        ))}
      </ul>
      {visible.length > limit && (
        <div className="mt-8 flex justify-center">
          <button type="button" className="btn btn-ghost" onClick={() => setLimit((value) => value + 24)}>
            Show more skins
          </button>
        </div>
      )}
      {!visible.length && <p className="py-12 text-center text-[#8a93a1]">No skins match “{query}”.</p>}
    </div>
  );
}
