import Link from 'next/link';
import { CalloutExplorer } from './CalloutExplorer';
import { Crumbs, Facts, SectionHead } from '@/components/catalog/kit';
import { SCENE_WIDTHS, artSet } from '@/lib/art';
import { mapSites, type GameMap } from '@/lib/game';
import styles from './maps.module.css';

export function MapProfile({ map }: { map: GameMap }) {
  const sites = mapSites(map);
  const callouts = map.callouts?.length ?? 0;
  const regions = new Set((map.callouts ?? []).map((callout) => callout.superRegionName)).size;
  const layout = map.tacticalDescription?.replace(/\s*sites?$/i, '').replaceAll('/', ' / ');
  const facts = Boolean(sites || callouts || regions || layout);
  return (
    <article>
      <section className={`tone-dark ${styles.hero}`} data-band="" aria-label={`${map.displayName} overview`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small copies from /art */}
        {map.splash && <img className={styles.heroImg} data-depth="0.3" {...artSet(map.splash, SCENE_WIDTHS, '(max-width:760px) 640px, max(100vw, 153vh)')} alt="" fetchPriority="high" />}
        <header className={`rise ${styles.heroWords}`}>
          <Crumbs items={[['Maps', '/catalog/maps']]} current={map.displayName} />
          <h1>{map.displayName}</h1>
          {map.narrativeDescription && <p>{map.narrativeDescription}</p>}
          <Link href={`/lineups/global?map=${encodeURIComponent(map.displayName)}`} className="btn btn-primary">
            {map.displayName} lineups
          </Link>
        </header>
      </section>
      {(facts || map.coordinates) && (
        <section className={`wrap ${styles.facts}`} aria-label={`${map.displayName} facts`}>
          <Facts
            items={[
              layout ? { label: 'Spike sites', value: layout } : sites ? { label: 'Spike sites', value: sites } : null,
              callouts > 0 && { label: 'Callouts', value: callouts },
              regions > 0 && { label: 'Regions', value: regions },
            ]}
          />
          {map.coordinates && <p>Found at {map.coordinates}</p>}
        </section>
      )}
      {callouts > 0 && map.displayIcon ? (
        <section className="tone-dark bg-canvas" data-band="" aria-labelledby="callouts-title">
          <div className="wrap section">
            <SectionHead id="callouts-title" title="Callouts" text="Pick a name to find it on the map." />
            <CalloutExplorer map={map} />
          </div>
        </section>
      ) : null}
    </article>
  );
}
