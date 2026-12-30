'use client';

import { useState } from 'react';
import { describeSeriesTrend } from '@/utils/chart';
import { outcomeOf, type PersonalMatch } from './match';
import styles from './performance.module.css';

/** Rounds the top of the scale up to an easy number with a clean halfway line. */
function ceiling(value: number) {
  const step = value > 100 ? 100 : value > 40 ? 20 : 10;
  return Math.max(10, Math.ceil(value / step) * step);
}

/** Kills in the latest matches, oldest on the left. Point at, tap or tab to a column to read that match. */
export function KillsChart({ matches }: { matches: PersonalMatch[] }) {
  const recent = matches.slice(0, 10).reverse();
  const [picked, setPicked] = useState<string | null>(null);
  const top = ceiling(Math.max(...recent.map((match) => match.kills)));
  const best = recent.reduce((a, b) => (b.kills > a.kills ? b : a));
  const last = recent[recent.length - 1]!;
  const shown = recent.find((match) => match.id === picked);
  const summary = describeSeriesTrend(recent.map((match) => match.kills), 'Kills per match', `across the last ${recent.length} logged matches`);
  return (
    <section className={styles.panel} aria-labelledby="kills-trend-heading">
      <h2 id="kills-trend-heading" className="t-head">Kills per match</h2>
      <p className={`t-body ${styles.sub}`} aria-live="polite">
        {shown
          ? `${shown.map}, ${shown.agent}: ${shown.kills}/${shown.deaths}/${shown.assists}, ${outcomeOf(shown).toLowerCase()} ${shown.teamScore}–${shown.opponentScore}`
          : `Most recent ${recent.length} matches, in order`}
      </p>
      <div className={styles.plot} role="group" aria-label={summary} onPointerLeave={() => setPicked(null)}>
        {[1, 0.5, 0].map((share) => (
          <span key={share} className={styles.grid} style={{ bottom: `${share * 100}%` }} aria-hidden="true">
            <i>{top * share}</i>
          </span>
        ))}
        <div className={styles.columns}>
          {recent.map((match) => (
            <button
              key={match.id}
              type="button"
              aria-label={`${match.map}, ${match.kills} kills`}
              aria-pressed={picked === match.id}
              data-dim={(picked && picked !== match.id) || undefined}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setPicked(match.id)}
              onFocus={() => setPicked(match.id)}
              onBlur={() => setPicked(null)}
              onClick={() => setPicked(match.id)}
            >
              <span className={styles.column} style={{ height: `${(match.kills / top) * 100}%` }}>
                {(match === best || match === last || picked === match.id) && <b>{match.kills}</b>}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
