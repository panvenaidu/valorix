import Link from 'next/link';
import { isStandardMap, mapSites, type GameMap } from '@/lib/game';
import styles from './maps.module.css';

export function MapsBrowser({ maps }: { maps: GameMap[] }) {
  const standard = maps.filter(isStandardMap).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const other = maps
    .filter((map) => !isStandardMap(map) && (map.listViewIcon || map.splash))
    .filter((map, index, list) => list.findIndex((item) => item.displayName === map.displayName) === index)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
  return (
    <div className="grid gap-16">
      <ul className={`${styles.grid} stagger`}>
        {standard.map((map) => {
          const sites = mapSites(map);
          return (
            <li key={map.uuid}>
              <Link href={`/catalog/maps/${map.uuid}`} className={styles.card}>
                {/* eslint-disable-next-line @next/next/no-img-element -- remote map art */}
                <img src={map.splash || map.listViewIcon || ''} alt="" loading="lazy" />
                {map.coordinates && <span className={`${styles.cardCoords} font-mono-hud`}>{map.coordinates}</span>}
                <span className={styles.cardBody}>
                  <span className={`${styles.cardName} display`}>{map.displayName}</span>
                  <span className={styles.cardMeta}>
                    {sites && <span>{sites} sites</span>}
                    {map.callouts?.length ? <span>{map.callouts.length} callouts</span> : null}
                  </span>
                </span>
                <span className={styles.cardGo} aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 12h15m-6-6 6 6-6 6" />
                  </svg>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {other.length > 0 && (
        <section aria-labelledby="modes-title">
          <span className="eyebrow">Other modes</span>
          <h2 id="modes-title" className="display mt-3 text-5xl text-[#f3f1ec]">
            Practice and modes
          </h2>
          <ul className={styles.modes}>
            {other.map((map) => (
              <li key={map.uuid}>
                <Link href={`/catalog/maps/${map.uuid}`} className={styles.mode}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote map art */}
                  <img src={map.listViewIcon || map.splash || ''} alt="" loading="lazy" />
                  <span className="display">{map.displayName}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
