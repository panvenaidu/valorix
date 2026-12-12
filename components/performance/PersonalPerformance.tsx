'use client';

import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { LineChart } from '@/components/ui/LineChart';
import type { SeriesPoint } from '@/lib/preview-data';
import { describeSeriesTrend } from '@/utils/chart';

const STORAGE_KEY = 'valorix-personal-matches-v1';
const MAPS = [
  'Abyss', 'Ascent', 'Bind', 'Breeze', 'Corrode', 'Fracture', 'Haven', 'Icebox', 'Lotus', 'Pearl', 'Split', 'Sunset',
];
const AGENTS = [
  'Astra', 'Breach', 'Brimstone', 'Chamber', 'Clove', 'Cypher', 'Deadlock', 'Fade', 'Gekko', 'Harbor', 'Iso',
  'Jett', 'Kay/O', 'Killjoy', 'Neon', 'Omen', 'Phoenix', 'Raze', 'Reyna', 'Sage', 'Skye', 'Sova', 'Tejo', 'Viper', 'Vyse', 'Waylay', 'Yoru',
];

interface PersonalMatch {
  id: string;
  map: string;
  agent: string;
  teamScore: number;
  opponentScore: number;
  kills: number;
  deaths: number;
  assists: number;
  playedAt: string;
}

const inputClass = 'mt-1.5 w-full rounded-lg border border-border bg-bg-primary px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-brand';
const fieldClass = 'block text-sm font-medium text-text-secondary';

export function PersonalPerformance() {
  const [matches, setMatches] = useState<PersonalMatch[]>([]);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [storageWritable, setStorageWritable] = useState(true);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.every(isPersonalMatch)) setMatches(parsed);
        else {
          setStorageWritable(false);
          setSaveError('Saved match data is invalid. It has been left untouched.');
        }
      }
    } catch {
      setStorageWritable(false);
      setSaveError('Saved match data could not be read from this browser.');
    }
    setReady(true);

    function syncMatches(event: StorageEvent) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      if (event.newValue === null) {
        setMatches([]);
        setStorageWritable(true);
        setSaveError('');
        return;
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (Array.isArray(parsed) && parsed.every(isPersonalMatch)) {
          setMatches(parsed);
          setStorageWritable(true);
          setSaveError('');
        } else {
          setStorageWritable(false);
          setSaveError('Saved match data is invalid. It has been left untouched.');
        }
      } catch {
        setStorageWritable(false);
        setSaveError('Saved match data could not be read from this browser.');
      }
    }
    window.addEventListener('storage', syncMatches);
    return () => window.removeEventListener('storage', syncMatches);
  }, []);

  const summary = useMemo(() => {
    const wins = matches.filter((match) => match.teamScore > match.opponentScore).length;
    const losses = matches.filter((match) => match.teamScore < match.opponentScore).length;
    const kills = matches.reduce((total, match) => total + match.kills, 0);
    const deaths = matches.reduce((total, match) => total + match.deaths, 0);
    return {
      played: matches.length,
      winRate: wins + losses === 0 ? null : Math.round((wins / (wins + losses)) * 100),
      kd: deaths === 0 ? (kills > 0 ? '∞' : '0.00') : (kills / deaths).toFixed(2),
    };
  }, [matches]);

  const recentKills: SeriesPoint[] = [...matches]
    .slice(0, 10)
    .reverse()
    .map((match, index) => ({ label: `#${index + 1}`, value: match.kills }));

  function addMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const newMatch: PersonalMatch = {
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      map: String(data.get('map') ?? '').trim(),
      agent: String(data.get('agent') ?? '').trim(),
      teamScore: Number(data.get('teamScore')),
      opponentScore: Number(data.get('opponentScore')),
      kills: Number(data.get('kills')),
      deaths: Number(data.get('deaths')),
      assists: Number(data.get('assists')),
      playedAt: new Date().toISOString(),
    };
    if (!newMatch.map || !newMatch.agent) return;
    updateStoredMatches((current) => [newMatch, ...current]);
    form.reset();
  }

  function deleteMatch(id: string) {
    const match = matches.find((item) => item.id === id);
    if (!match || !window.confirm(`Delete the ${match.map} match with ${match.kills}/${match.deaths}/${match.assists}?`)) return;
    updateStoredMatches((current) => current.filter((item) => item.id !== id));
  }

  function updateStoredMatches(update: (current: PersonalMatch[]) => PersonalMatch[]) {
    if (!ready || !storageWritable) return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      const latest: unknown = stored === null ? [] : JSON.parse(stored);
      if (!Array.isArray(latest) || !latest.every(isPersonalMatch)) {
        setStorageWritable(false);
        setSaveError('Saved match data is invalid. It has been left untouched.');
        return;
      }
      const next = update(latest);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setMatches(next);
      setSaveError('');
    } catch {
      setStorageWritable(false);
      setSaveError('Your browser could not save this match. Check available device storage.');
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <header className="mb-8 max-w-3xl">
        <p className="text-brand mb-2 text-xs font-semibold tracking-[0.18em] uppercase">Personal tracker</p>
        <h1 className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl">My performance</h1>
        <p className="text-text-secondary mt-3 leading-7">
          Log your own match results and see your stats take shape. Entries stay in this browser on this device.
        </p>
      </header>

      <section aria-label="Performance summary" className="mb-8 grid grid-cols-3 gap-2 sm:gap-3">
        <SummaryCard label="Win rate" value={summary.winRate === null ? '—' : `${summary.winRate}%`} detail={summary.winRate === null ? 'No decided matches yet' : 'Based on wins and losses'} />
        <SummaryCard label="K/D" value={summary.played ? summary.kd : '—'} detail="Total kills ÷ total deaths" />
        <SummaryCard label="Matches logged" value={String(summary.played)} detail="Saved on this device" />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="border-border bg-surface rounded-2xl border p-5 sm:p-6" aria-labelledby="log-match-heading">
          <div className="mb-5">
            <h2 id="log-match-heading" className="text-lg font-semibold">Log a match</h2>
            <p className="text-text-tertiary mt-1 text-sm">Add the final score and your personal combat stats.</p>
          </div>
          <form onSubmit={addMatch} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={fieldClass} htmlFor="match-map">Map
                <input className={inputClass} id="match-map" name="map" list="valorix-maps" placeholder="Enter a map" required maxLength={40} />
                <datalist id="valorix-maps">{MAPS.map((map) => <option key={map} value={map} />)}</datalist>
              </label>
              <label className={fieldClass} htmlFor="match-agent">Agent
                <input className={inputClass} id="match-agent" name="agent" list="valorix-agents" placeholder="Choose or enter an agent" required maxLength={32} />
                <datalist id="valorix-agents">{AGENTS.map((agent) => <option key={agent} value={agent} />)}</datalist>
              </label>
            </div>
            <fieldset>
              <legend className="text-sm font-medium text-text-secondary">Final score</legend>
              <div className="mt-2 grid grid-cols-2 gap-4">
                <label className={fieldClass} htmlFor="match-team-score">Your team score
                  <input className={inputClass} id="match-team-score" name="teamScore" type="number" min="0" max="99" required />
                </label>
                <label className={fieldClass} htmlFor="match-opponent-score">Opponent score
                  <input className={inputClass} id="match-opponent-score" name="opponentScore" type="number" min="0" max="99" required />
                </label>
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-medium text-text-secondary">Your stats</legend>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {(['kills', 'deaths', 'assists'] as const).map((stat) => (
                  <label key={stat} className={`${fieldClass} capitalize`} htmlFor={`match-${stat}`}>{stat}
                    <input className={inputClass} id={`match-${stat}`} name={stat} type="number" min="0" max="999" required />
                  </label>
                ))}
              </div>
            </fieldset>
            <button disabled={!ready || !storageWritable} className="bg-brand hover:bg-brand-light focus-visible:outline-brand w-full rounded-lg px-4 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50" type="submit">Save match</button>
            {saveError && <p role="alert" className="text-warning text-sm">{saveError}</p>}
          </form>
        </section>

        <div className="space-y-6">
        {matches.length > 0 && (
          <section className="border-border bg-surface rounded-2xl border p-5 sm:p-6" aria-labelledby="kills-trend-heading">
            <div className="mb-3">
              <h2 id="kills-trend-heading" className="text-lg font-semibold">Kills per match</h2>
              <p className="text-text-tertiary mt-0.5 text-sm">Most recent {recentKills.length} matches, in order</p>
            </div>
            <LineChart points={recentKills} gradientId="personal-kills-trend" ariaLabel={describeSeriesTrend(recentKills.map((point) => point.value), 'Kills per match', `across the last ${recentKills.length} logged matches`)} />
          </section>
        )}
        <section className="border-border bg-surface overflow-hidden rounded-2xl border" aria-labelledby="match-history-heading">
          <div className="border-border flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
            <div>
              <h2 id="match-history-heading" className="text-lg font-semibold">Match history</h2>
              <p className="text-text-tertiary mt-0.5 text-sm">Your manually logged matches</p>
            </div>
            <span className="text-text-tertiary text-xs">{summary.played} {summary.played === 1 ? 'match' : 'matches'}</span>
          </div>
          {matches.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="border-border bg-bg-secondary mx-auto mb-4 grid size-12 place-items-center rounded-full border text-text-tertiary" aria-hidden="true">＋</div>
              <h3 className="text-text-primary font-medium">Your match history starts here</h3>
              <p className="text-text-tertiary mx-auto mt-2 max-w-sm text-sm leading-6">Add a match with the form to see your results, K/D, and win rate.</p>
            </div>
          ) : (
            <ul className="divide-border divide-y">
              {matches.map((match) => {
                const outcome = match.teamScore === match.opponentScore ? 'Draw' : match.teamScore > match.opponentScore ? 'Win' : 'Loss';
                const played = new Date(match.playedAt);
                return (
                  <li key={match.id} className="flex items-center gap-3 px-4 py-4 sm:px-6">
                    <span className={`size-2 shrink-0 rounded-full ${outcome === 'Win' ? 'bg-success' : outcome === 'Loss' ? 'bg-brand' : 'bg-warning'}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-text-primary font-medium">{match.map}</span>
                        <span className={`text-xs font-semibold uppercase ${outcome === 'Win' ? 'text-success' : outcome === 'Loss' ? 'text-brand' : 'text-warning'}`}>{outcome}</span>
                      </div>
                      <p className="text-text-tertiary mt-0.5 text-xs">{match.agent} · {Number.isNaN(played.getTime()) ? 'Date unavailable' : played.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-text-primary text-sm font-medium tabular-nums">{match.teamScore}<span className="text-text-tertiary mx-1">–</span>{match.opponentScore}</p>
                      <p className="text-text-tertiary text-xs tabular-nums">{match.kills}/{match.deaths}/{match.assists}</p>
                    </div>
                    <button type="button" onClick={() => deleteMatch(match.id)} aria-label={`Delete ${match.map} match played ${Number.isNaN(played.getTime()) ? 'on unknown date' : played.toLocaleDateString()}`} className="text-text-tertiary hover:text-brand focus-visible:text-brand ml-2 rounded px-2 py-1 text-xs transition-colors">Delete</button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="border-border bg-surface rounded-lg border p-2.5 sm:p-5">
      <p className="text-text-tertiary text-xs sm:text-sm">{label}</p>
      <p className="text-text-primary mt-2 text-xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>
      <p className="text-text-tertiary mt-1 hidden text-xs sm:block">{detail}</p>
    </div>
  );
}

function isPersonalMatch(value: unknown): value is PersonalMatch {
  if (!value || typeof value !== 'object') return false;
  const match = value as Partial<PersonalMatch>;
  return typeof match.id === 'string' && typeof match.map === 'string' && typeof match.agent === 'string' &&
    [match.teamScore, match.opponentScore, match.kills, match.deaths, match.assists].every((number) => typeof number === 'number' && Number.isFinite(number) && number >= 0) &&
    typeof match.playedAt === 'string';
}
