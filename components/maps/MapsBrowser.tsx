import { SectionHead } from '@/components/catalog/kit';
import { QuickLink } from '@/components/ui/QuickLink';
import { SCENE_WIDTHS, art, artSet } from '@/lib/art';
import { MAP_POOL_PATCH, inPool, isStandardMap, mapSites, type GameMap } from '@/lib/game';
import styles from './maps.module.css';

const FIRST = '(max-width:639px) 88vw, min(88vw, 1440px)';
const HALF = '(max-width:639px) 88vw, min(49vw, 800px)';
const THIRD = '(max-width:639px) 50vw, min(33vw, 540px)';

export function MapsBrowser({ maps }: { maps: GameMap[] }) {
  const all = maps.filter(isStandardMap).sort((a, b) => a.displayName.localeCompare(b.displayName));
  const pool = all.filter(inPool);
  const out = all.filter((map) => !inPool(map));
  const other = maps
    .filter((map) => !isStandardMap(map) && (map.listViewIcon || map.splash))
    .filter((map, index, list) => list.findIndex((item) => item.displayName === map.displayName) === index)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
  return (
    <div className={styles.groups}>
      {pool.length > 0 && (
        <section aria-labelledby="maps-pool">
          <SectionHead id="maps-pool" title="In the pool" text={`What Competitive is playing as of ${MAP_POOL_PATCH}.`} />
          <ul className={`${styles.pool} stagger`}>
            {pool.map((map, index) => (
              <li key={map.uuid}>
                <MapTile map={map} sizes={index ? HALF : FIRST} eager={index === 0} first={index === 0} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {out.length > 0 && (
        <section aria-labelledby="maps-out">
          <SectionHead id="maps-out" title="Out of rotation" text="Still played in Unrated, Swiftplay and custom games." />
          <ul className={`${styles.out} stagger`}>
            {out.map((map) => (
              <li key={map.uuid}>
                <MapTile map={map} sizes={THIRD} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {other.length > 0 && (
        <section aria-labelledby="modes-title">
          <SectionHead id="modes-title" title="Practice and modes" text="Warm-up grounds and maps made for other modes." />
          <ul className={`${styles.modes} stagger`}>
            {other.map((map) => (
              <li key={map.uuid}>
                <QuickLink href={`/catalog/maps/${map.uuid}`} className={`tone-dark ${styles.tile}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
                  <img src={art(map.listViewIcon || map.splash || '', 480)} alt="" loading="lazy" />
                  <span className={styles.words}>
                    <b>{map.displayName}</b>
                  </span>
                </QuickLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function MapTile({ map, sizes, eager = false, first = false }: { map: GameMap; sizes: string; eager?: boolean; first?: boolean }) {
  const sites = mapSites(map);
  const callouts = map.callouts?.length ?? 0;
  const facts = [sites && `${sites} sites`, callouts > 0 && `${callouts} callouts`].filter(Boolean).join(', ');
  return (
    <QuickLink href={`/catalog/maps/${map.uuid}`} className={`tone-dark ${styles.tile}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small copies from /art */}
      <img {...artSet(map.splash || map.listViewIcon || '', SCENE_WIDTHS, sizes)} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
      <span className={styles.words}>
        <b>{map.displayName}</b>
        {facts && <small>{facts}</small>}
      </span>
    </QuickLink>
  );
}
