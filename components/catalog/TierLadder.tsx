import { artSet } from '@/lib/art';
import { Crumbs } from './kit';
import styles from './collections.module.css';

type Tier = { tier: number; tierName: string; divisionName?: string; color?: string; largeIcon?: string | null; smallIcon?: string | null };
export type TierSet = { uuid: string; assetObjectName?: string; tiers?: Tier[] };

function title(value: string) {
  return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* eslint-disable @next/next/no-img-element -- small copies of the rank badges */

/** The top rank big, then every division on a row of its own, highest first. */
export function TierLadder({ set, name }: { set: TierSet; name: string }) {
  const tiers = (set.tiers ?? []).filter((tier) => tier.largeIcon && !/unused/i.test(tier.tierName));
  const top = tiers.at(-1);
  const divisions = [...new Set(tiers.map((tier) => tier.divisionName ?? ''))].reverse();
  return (
    <article>
      <Crumbs items={[['Ranks', '/catalog/competitive-tiers']]} current={name} />
      <header className={`tone-dark ${styles.summit}`}>
        {top?.largeIcon && (
          <img {...artSet(top.largeIcon, [240, 320], '300px')} width={256} height={256} alt={`${title(top.tierName)} badge`} fetchPriority="high" />
        )}
        <h1 className={styles.title}>Ranks</h1>
        <p className={styles.lead}>Every rank from Iron to Radiant. Most ranks have three tiers, and you climb by winning competitive matches.</p>
      </header>
      <div className={styles.ladder}>
        {divisions.map((division) => (
          <section key={division} className={styles.division}>
            <h2>{title(division)}</h2>
            <ul>
              {tiers
                .filter((tier) => (tier.divisionName ?? '') === division)
                .map((tier) => (
                  <li key={tier.tier}>
                    <img {...artSet(tier.largeIcon!, [160, 240], '116px')} width={116} height={116} alt="" loading="lazy" />
                    {title(tier.tierName)}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
