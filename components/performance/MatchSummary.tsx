import { PORTRAIT_WIDTHS, artSet } from '@/lib/art';
import type { MatchArt } from '@/lib/match-art';
import type { Summary } from './match';
import styles from './performance.module.css';

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The one big number, beside the agent played most. Same height with and without matches, so nothing jumps when they load. */
export function MatchSummary({ summary, art, state }: { summary: Summary; art: MatchArt; state: 'loading' | 'failed' | 'ready' }) {
  const empty = summary.played === 0;
  const agent = (summary.topAgent && art.agents[summary.topAgent.toLowerCase()]) || art.agents.jett;
  const record = [plural(summary.wins, 'win'), plural(summary.losses, 'loss', 'losses'), ...(summary.draws ? [plural(summary.draws, 'draw')] : [])].join(', ');
  return (
    <section aria-label="Performance summary" aria-busy={state === 'loading' || undefined} className={styles.summary} data-empty={empty || undefined}>
      <div className={`tone-dark ${styles.hero}`}>
        {agent && (
          // eslint-disable-next-line @next/next/no-img-element -- sized game art
          <img key={agent.portrait} {...artSet(agent.portrait, PORTRAIT_WIDTHS, '(max-width: 700px) 90vw, 640px')} alt="" fetchPriority="high" className={styles.portrait} />
        )}
        <div className={styles.lead}>
          {empty && state !== 'ready' ? (
            <p className={`t-title ${styles.start}`}>{state === 'loading' ? 'Loading your matches…' : "Your matches didn't load"}</p>
          ) : empty ? (
            <>
              <h2 className={`t-title ${styles.start}`}>Your history starts here</h2>
              <p className={`t-body ${styles.heroText}`}>Add a match with the form to see your results, K/D, and win rate.</p>
              <a href="#log-match" className={`btn btn-primary ${styles.heroButton}`}>Log a match</a>
            </>
          ) : (
            <>
              <h2 className="t-card">Win rate</h2>
              <p key={summary.winRate} className={styles.rate}>
                {summary.winRate === null ? '—' : summary.winRate}
                {summary.winRate !== null && <span>%</span>}
              </p>
              <p className={`t-body ${styles.heroText}`}>{summary.winRate === null ? 'No decided matches yet' : record}</p>
              <div className={styles.form}>
                <h3>Recent form</h3>
                <ol>
                  {summary.form.map((result, index) => (
                    <li key={index} data-result={result}>
                      <span aria-hidden="true">{result[0]}</span>
                      <span className="sr-only">{result}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
      {!empty && (
        <dl className={styles.figures}>
          <Figure label="K/D" value={summary.kd} detail="Total kills ÷ total deaths" />
          <Figure label="Avg kills" value={summary.avgKills ?? '—'} detail="Per logged match" />
          <Figure label="Matches" value={String(summary.played)} detail={`Most played: ${summary.topAgent}${summary.topMap ? ` on ${summary.topMap}` : ''}`} />
        </dl>
      )}
    </section>
  );
}

function Figure({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className={styles.figure}>
      <dt>{label}</dt>
      <dd>
        <b key={value}>{value}</b>
        <span>{detail}</span>
      </dd>
    </div>
  );
}
