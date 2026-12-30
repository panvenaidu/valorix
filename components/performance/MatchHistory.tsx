import { useState } from 'react';
import { art as copyOf } from '@/lib/art';
import type { MatchArt } from '@/lib/match-art';
import { outcomeOf, type PersonalMatch } from './match';
import styles from './performance.module.css';

const FIRST = 10;

/** The year only shows when it isn't this one. */
function dayOf(date: Date) {
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year });
}

export function MatchHistory({ matches, art, cloud, onDelete }: { matches: PersonalMatch[]; art: MatchArt; cloud: boolean; onDelete: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? matches : matches.slice(0, FIRST);
  return (
    <section className={styles.panel} aria-labelledby="match-history-heading">
      <h2 id="match-history-heading" className="t-head">Match history</h2>
      <p className={`t-body ${styles.sub}`}>
        {matches.length} {matches.length === 1 ? 'match' : 'matches'}, {cloud ? 'saved to your account' : 'saved in this browser'}
      </p>
      <ul className={styles.history}>
        {shown.map((match) => {
          const outcome = outcomeOf(match);
          const played = new Date(match.playedAt);
          const dated = !Number.isNaN(played.getTime());
          const splash = art.maps[match.map.toLowerCase()];
          return (
            <li key={match.id}>
              <span className={styles.thumb}>
                {/* eslint-disable-next-line @next/next/no-img-element -- sized game art */}
                {splash && <img src={copyOf(splash, 240)} alt="" loading="lazy" decoding="async" />}
              </span>
              <div className={styles.where}>
                <p>{match.map}</p>
                <p>
                  {match.agent} · {dated ? (
                    <time dateTime={match.playedAt}>
                      {dayOf(played)}
                      <span className={styles.clock}>, {played.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                    </time>
                  ) : (
                    'Date unavailable'
                  )}
                </p>
              </div>
              <div className={styles.result}>
                <p>
                  <span data-result={outcome}>{outcome}</span> {match.teamScore}–{match.opponentScore}
                </p>
                <p>
                  <span className="sr-only">Kills, deaths, assists: </span>
                  {match.kills}/{match.deaths}/{match.assists}
                </p>
              </div>
              <button type="button" className={styles.remove} onClick={() => onDelete(match.id)} aria-label={`Delete ${match.map} match played ${dated ? played.toLocaleDateString() : 'on unknown date'}`}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M6.5 6.5l.8 12c.1 1.1 1 2 2.1 2h5.2c1.1 0 2-.9 2.1-2l.8-12M10.2 10.5v6M13.8 10.5v6" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
      {matches.length > FIRST && !all && (
        <button type="button" className={`btn btn-ghost ${styles.more}`} onClick={() => setAll(true)}>
          Show all {matches.length} matches
        </button>
      )}
    </section>
  );
}
