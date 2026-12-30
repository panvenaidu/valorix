import Link from 'next/link';
import { CalloutExplorer } from './CalloutExplorer';
import { SCENE_WIDTHS, artSet } from '@/lib/art';
import { mapSites, type GameMap } from '@/lib/game';
import styles from './maps.module.css';

export function MapProfile({ map }: { map: GameMap }) {
  const sites = mapSites(map);
  const regions = new Set((map.callouts ?? []).map((callout) => callout.superRegionName)).size;
  return (
    <article>
      <section className={`${styles.hero} grain`} aria-label={`${map.displayName} overview`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote map splash */}
        {map.splash && <img className={styles.heroImg} data-depth="0.3" {...artSet(map.splash, SCENE_WIDTHS, '(max-width:760px) 640px, max(100vw, 146vh)')} alt="" fetchPriority="high" />}
        <div className={styles.heroInner}>
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <Link href="/catalog/maps">Maps</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{map.displayName}</span>
          </nav>
          {map.coordinates && <span className={`${styles.coordsBig} font-mono-hud`}>{map.coordinates}</span>}
          <h1 className={`${styles.heroName} display`}>{map.displayName}</h1>
          {map.narrativeDescription && <p className={styles.heroText}>{map.narrativeDescription}</p>}
          <dl className={`glass ${styles.facts}`}>
            {sites && (
              <div>
                <dt>Spike sites</dt>
                <dd>{sites}</dd>
              </div>
            )}
            {map.callouts?.length ? (
              <div>
                <dt>Callouts</dt>
                <dd>{map.callouts.length}</dd>
              </div>
            ) : null}
            {regions > 0 && (
              <div>
                <dt>Regions</dt>
                <dd>{regions}</dd>
              </div>
            )}
            {map.tacticalDescription && (
              <div>
                <dt>Layout</dt>
                <dd>{map.tacticalDescription}</dd>
              </div>
            )}
          </dl>
          <Link href={`/lineups/global?map=${encodeURIComponent(map.displayName)}`} className="btn btn-primary mt-6 inline-flex">
            {map.displayName} lineups
          </Link>
        </div>
      </section>
      {map.callouts?.length && map.displayIcon ? (
        <section className={styles.section} aria-labelledby="callouts-title">
          <span className="eyebrow">Learn the map</span>
          <h2 id="callouts-title" className="display">
            Callouts
          </h2>
          <p className={styles.sectionText}>Hover or tap a callout to find it on the minimap. Filter by region to learn one area at a time.</p>
          <CalloutExplorer map={map} />
        </section>
      ) : null}
    </article>
  );
}
