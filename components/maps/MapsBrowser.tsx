import { QuickLink } from '@/components/ui/QuickLink';
import { SCENE_WIDTHS, art, artSet } from '@/lib/art';
import { MAP_POOL_PATCH, inPool, isStandardMap, mapSites, type GameMap } from '@/lib/game';
import styles from './maps.module.css';

export function MapsBrowser({ maps }: { maps: GameMap[] }) {
  const all = maps.filter(isStandardMap).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const groups = [
    { id: 'pool', eyebrow: `Competitive · ${MAP_POOL_PATCH}`, title: 'Current map pool', list: all.filter(inPool) },
    { id: 'out', eyebrow: 'Unrated, Swiftplay and customs', title: 'Out of rotation', list: all.filter((map) => !inPool(map)) },
  ].filter((group) => group.list.length);
  const other = maps
    .filter((map) => !isStandardMap(map) && (map.listViewIcon || map.splash))
    .filter((map, index, list) => list.findIndex((item) => item.displayName === map.displayName) === index)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
  return (
    <div className="grid gap-16">
      {groups.map((group) => (
      <section key={group.id} aria-labelledby={`maps-${group.id}`}>
      <span className="eyebrow">{group.eyebrow}</span>
      <h2 id={`maps-${group.id}`} className="display mt-3 mb-6 text-5xl text-[#f3f1ec]">{group.title}</h2>
      <ul className={`${styles.grid} stagger`}>
        {group.list.map((map, index) => {
          const sites = mapSites(map);
          return (
            <li key={map.uuid}>
              <QuickLink href={`/catalog/maps/${map.uuid}`} data-fx="" className={styles.card}>
                {/* eslint-disable-next-line @next/next/no-img-element -- remote map art */}
                <img
                  {...artSet(map.splash || map.listViewIcon || '', SCENE_WIDTHS, '(max-width:760px) 104vw, 520px')}
                  alt=""
                  loading={group.id === 'pool' && index < 2 ? 'eager' : 'lazy'}
                  fetchPriority={group.id === 'pool' && index === 0 ? 'high' : 'auto'}
                />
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
              </QuickLink>
            </li>
          );
        })}
      </ul>
      </section>
      ))}
      {other.length > 0 && (
        <section aria-labelledby="modes-title">
          <span className="eyebrow">Other modes</span>
          <h2 id="modes-title" className="display mt-3 text-5xl text-[#f3f1ec]">
            Practice and modes
          </h2>
          <ul className={styles.modes}>
            {other.map((map) => (
              <li key={map.uuid} data-reveal="">
                <QuickLink href={`/catalog/maps/${map.uuid}`} className={styles.mode}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote map art */}
                  <img src={art(map.listViewIcon || map.splash || '', 480)} alt="" loading="lazy" />
                  <span className="display">{map.displayName}</span>
                </QuickLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
