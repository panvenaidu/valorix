'use client';

import { useMemo, useState } from 'react';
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
  const [hover, setHover] = useState<number | null>(null);
  if (!places.length || !map.displayIcon) return null;
  const shown = places.map((place, index) => ({ ...place, index })).filter((place) => region === 'All' || place.region === region);
  const focus = hover !== null ? places[hover] : null;

  return (
    <div className={styles.explorer}>
      <div className={styles.minimap}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote minimap */}
        <img src={map.displayIcon} alt={`${map.displayName} minimap`} />
        {shown.map((place) => (
          <button
            key={place.index}
            type="button"
            className={styles.pin}
            data-active={hover === place.index}
            style={{ left: `${place.left}%`, top: `${place.top}%` }}
            onMouseEnter={() => setHover(place.index)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(place.index)}
            onBlur={() => setHover(null)}
            aria-label={`${place.region} ${place.name}`}
          >
            <span>{place.name}</span>
          </button>
        ))}
      </div>
      <div className={`panel ${styles.side}`}>
        <div className={styles.focus} aria-live="polite">
          <small>{focus ? focus.region : region === 'All' ? 'All regions' : region}</small>
          <b className="display">{focus ? focus.name : `${shown.length} callouts`}</b>
        </div>
        <div className="rail glass">
          <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter callouts by region">
          {['All', ...regions].map((name) => (
            <button key={name} type="button" className="chip" aria-pressed={region === name} onClick={() => setRegion(name)}>
              {name}
            </button>
          ))}
          </div>
        </div>
        <ul className={styles.calloutList}>
          {shown.map((place) => (
            <li key={place.index}>
              <button
                type="button"
                data-active={hover === place.index}
                onMouseEnter={() => setHover(place.index)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(place.index)}
                onBlur={() => setHover(null)}
              >
                <span>{place.name}</span>
                <small>{place.region}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
