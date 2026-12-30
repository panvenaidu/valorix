'use client';

import { useState } from 'react';
import type { LineupMap } from '@/lib/lineup-maps';
import styles from './lineups.module.css';

function Picture({ map }: { map: LineupMap }) {
  // eslint-disable-next-line @next/next/no-img-element -- small copy of map art
  return map.picture ? <img src={map.picture} alt="" loading="lazy" decoding="async" /> : null;
}

/** Picks the one map a lineup belongs to. The current pool shows first, the rest sit behind one tile. */
export function MapPicker({ maps, value, onChange, disabled }: { maps: LineupMap[]; value: string; onChange: (name: string) => void; disabled?: boolean }) {
  const pool = maps.filter((map) => map.pool);
  const rest = maps.filter((map) => !map.pool);
  const [all, setAll] = useState(!pool.length || rest.some((map) => map.name === value));
  const listed = all ? maps : pool;
  // A saved lineup can sit on a map that has since left the list.
  const shown = value && !maps.some((map) => map.name === value) ? [{ name: value, pool: false }, ...listed] : listed;
  return (
    <div role="radiogroup" aria-label="Map" className={styles.maps}>
      {shown.map((map) => (
        <label key={map.name} className={`${styles.map} tone-dark`}>
          <input type="radio" name="map" value={map.name} checked={value === map.name} disabled={disabled} onChange={() => onChange(map.name)} />
          <Picture map={map} />
          <span>{map.name}</span>
        </label>
      ))}
      {!all && rest.length > 0 && (
        <button type="button" className={styles.mapMore} onClick={() => setAll(true)} disabled={disabled}>More maps</button>
      )}
    </div>
  );
}

/** Filters by map. Tapping the chosen map again shows every map. */
export function MapShelf({ maps, value, onChange }: { maps: LineupMap[]; value: string; onChange: (name: string) => void }) {
  return (
    <div role="group" aria-label="Filter by map" className={`${styles.shelf} no-scrollbar`}>
      <button type="button" className={`${styles.map} ${styles.mapAll}`} aria-pressed={!value} onClick={() => onChange('')}><span>All maps</span></button>
      {maps.map((map) => (
        <button key={map.name} type="button" className={`${styles.map} tone-dark`} aria-pressed={value === map.name} onClick={() => onChange(value === map.name ? '' : map.name)}>
          <Picture map={map} />
          <span>{map.name}</span>
        </button>
      ))}
    </div>
  );
}
