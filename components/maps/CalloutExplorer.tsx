'use client';

import { useMemo, useRef, useState } from 'react';
import { artSet } from '@/lib/art';
import type { GameMap } from '@/lib/game';
import styles from './maps.module.css';

type Place = { name: string; region: string; left: number; top: number };

function point(map: GameMap, location: { x: number; y: number }) {
  const { xMultiplier, yMultiplier, xScalarToAdd, yScalarToAdd } = map;
  if (!xMultiplier || !yMultiplier || xScalarToAdd === undefined || yScalarToAdd === undefined) return null;
  const left = location.y * xMultiplier + xScalarToAdd;
  const top = location.x * yMultiplier + yScalarToAdd;
  if (left < 0 || left > 1 || top < 0 || top > 1) return null;
  return { left: left * 100, top: top * 100 };
}

export function CalloutExplorer({ map }: { map: GameMap }) {
  const places = useMemo(() => {
    const list: Place[] = [];
    for (const callout of map.callouts ?? []) {
      const at = callout.location && point(map, callout.location);
      if (!at) continue;
      list.push({ name: callout.regionName, region: callout.superRegionName, ...at });
    }
    return list;
  }, [map]);
  const regions = useMemo(() => [...new Set(places.map((place) => place.region))], [places]);
  const [region, setRegion] = useState<string>('All');
  /** Under the pointer or focused right now. */
  const [near, setNear] = useState<number | null>(null);
  /** Clicked or tapped. Stays on the map until another one is picked. */
  const [picked, setPicked] = useState<number | null>(null);
  const minimap = useRef<HTMLDivElement>(null);
  if (!places.length || !map.displayIcon) return null;
  const shown = places.map((place, index) => ({ ...place, index })).filter((place) => region === 'All' || place.region === region);
  const active = near ?? picked;
  const focus = active !== null ? places[active] : null;
  const follow = (index: number) => ({
    'aria-pressed': picked === index,
    'data-active': active === index,
    onMouseEnter: () => setNear(index),
    onMouseLeave: () => setNear(null),
    onFocus: () => setNear(index),
    onBlur: () => setNear(null),
  });

  return (
    <div className={styles.explorer}>
      <div className={styles.minimap} ref={minimap}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small copies from /art */}
        <img {...artSet(map.displayIcon, [480, 960, 1280], '(max-width:980px) 88vw, 700px')} alt={`${map.displayName} minimap`} loading="lazy" />
        {shown.map((place) => (
          <button
            key={place.index}
            type="button"
            className={styles.pin}
            // Near an edge the label grows inward, so it is never cut off.
            data-edge={place.left < 25 ? 'left' : place.left > 75 ? 'right' : undefined}
            data-below={place.top < 12 ? '' : undefined}
            style={{ left: `${place.left}%`, top: `${place.top}%` }}
            aria-label={`${place.region} ${place.name}`}
            {...follow(place.index)}
            onClick={() => setPicked(place.index)}
          >
            <span aria-hidden="true">{place.name}</span>
          </button>
        ))}
      </div>
      <div className={styles.side}>
        <p className={styles.focus} aria-live="polite">
          <b>{focus ? focus.name : `${shown.length} callouts`}</b>
          <small>{focus ? focus.region : region === 'All' ? 'All regions' : region}</small>
        </p>
        <div className="rail glass">
          <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter callouts by region">
            {['All', ...regions].map((name) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed={region === name}
                onClick={() => {
                  setRegion(name);
                  setPicked(null);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <ul className={styles.list} key={region}>
          {shown.map((place) => (
            <li key={place.index}>
              <button
                type="button"
                {...follow(place.index)}
                onClick={() => {
                  setPicked(place.index);
                  // On a phone the map sits above the list and may have scrolled away.
                  minimap.current?.scrollIntoView({ block: 'nearest' });
                }}
              >
                {place.name}
                {region === 'All' && <small>{place.region}</small>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
