'use client';

import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ScreenshotFill, type MatchFill } from './ScreenshotFill';
import { LineChart } from '@/components/ui/LineChart';
import type { SeriesPoint } from '@/lib/preview-data';
import { describeSeriesTrend } from '@/utils/chart';
import Link from 'next/link';
import { db, useSession } from '@/lib/auth';
import { AGENT_NAMES, MAP_NAMES } from '@/lib/roster';

const STORAGE_KEY = 'valorix-personal-matches-v1';
const MAPS = MAP_NAMES;
const AGENTS = AGENT_NAMES;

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

const inputClass = 'field mt-2';
const fieldClass = 'block text-[10.5px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase';

export function PersonalPerformance() {
  const [matches, setMatches] = useState<PersonalMatch[]>([]);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [storageWritable, setStorageWritable] = useState(true);
  const { session, ready: authReady } = useSession();
  const cloud = Boolean(session);
  const [localCount, setLocalCount] = useState(0);
  const [cloudBusy, setCloudBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function fillForm(values: MatchFill) {
    const form = formRef.current;
    if (!form) return;
    for (const [name, value] of Object.entries(values)) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement && value !== undefined) field.value = value;
    }
  }

  useEffect(() => {
    if (!session) return;
    setCloudBusy(true);
    db<CloudMatch[]>('matches?select=*&order=played_at.desc&limit=500')
      .then((rows) => {
        setMatches(rows.map(fromCloud));
        setSaveError('');
      })
      .catch(() => setSaveError('Could not load the matches saved to your account.'))
      .finally(() => setCloudBusy(false));
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
      setLocalCount(Array.isArray(stored) ? stored.filter(isPersonalMatch).length : 0);
    } catch {
      setLocalCount(0);
    }
  }, [session]);

  async function cloudAdd(items: PersonalMatch[]) {
    const rows = await db<CloudMatch[]>('matches', { method: 'POST', body: JSON.stringify(items.map(toCloud)) });
    setMatches((current) => [...rows.map(fromCloud), ...current].sort((a, b) => b.playedAt.localeCompare(a.playedAt)));
  }

  async function importLocal() {
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
      const local = Array.isArray(stored) ? stored.filter(isPersonalMatch) : [];
      if (!local.length) return;
      setCloudBusy(true);
      await cloudAdd(local);
      window.localStorage.removeItem(STORAGE_KEY);
      setLocalCount(0);
    } catch {
      setSaveError('Could not move those matches to your account. Try again.');
    } finally {
      setCloudBusy(false);
    }
  }

  useEffect(() => {
    if (!authReady || session) return;
    setMatches([]);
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
  }, [authReady, session]);

  const summary = useMemo(() => {
    const wins = matches.filter((match) => match.teamScore > match.opponentScore).length;
    const losses = matches.filter((match) => match.teamScore < match.opponentScore).length;
    const kills = matches.reduce((total, match) => total + match.kills, 0);
    const deaths = matches.reduce((total, match) => total + match.deaths, 0);
    const tally = (key: 'map' | 'agent') => {
      const counts = new Map<string, { games: number; wins: number }>();
      for (const match of matches) {
        const entry = counts.get(match[key]) ?? { games: 0, wins: 0 };
        entry.games += 1;
        if (match.teamScore > match.opponentScore) entry.wins += 1;
        counts.set(match[key], entry);
      }
      return [...counts.entries()].sort((a, b) => b[1].games - a[1].games || b[1].wins - a[1].wins)[0];
    };
    return {
      topMap: tally('map'),
      topAgent: tally('agent'),
      avgKills: matches.length ? (kills / matches.length).toFixed(1) : null,
      form: matches.slice(0, 10).map((match) => (match.teamScore > match.opponentScore ? 'W' : match.teamScore < match.opponentScore ? 'L' : 'D')),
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
    if (cloud) {
      cloudAdd([newMatch])
        .then(() => form.reset())
        .catch(() => setSaveError('Could not save this match to your account. Try again.'));
      return;
    }
    updateStoredMatches((current) => [newMatch, ...current]);
    form.reset();
  }

  function deleteMatch(id: string) {
    const match = matches.find((item) => item.id === id);
    if (!match || !window.confirm(`Delete the ${match.map} match with ${match.kills}/${match.deaths}/${match.assists}?`)) return;
    if (cloud) {
      db(`matches?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' })
        .then(() => setMatches((current) => current.filter((item) => item.id !== id)))
        .catch(() => setSaveError('Could not delete this match. Try again.'));
      return;
    }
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
      <header className="rise mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="eyebrow">Personal tracker</span>
          <h1 className="display mt-3.5 text-[clamp(60px,8vw,128px)] text-[#f3f1ec]">My stats</h1>
          <p className="mt-3.5 max-w-xl leading-relaxed text-[#8f98a5]">
            Log each match and watch your win rate, K/D and form take shape.
          </p>
          <p className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#a9b1bd]">
            <span className={`size-2 rounded-full ${cloud ? 'bg-[#3fd8b5]' : 'bg-[#f6b545]'}`} aria-hidden="true" />
            {cloud ? (
              <>Saved to your account{cloudBusy ? ' · syncing…' : ''}</>
            ) : (
              <>
                Saved on this device only.
                <Link href="/login?next=/performance" className="font-semibold text-[#ff6b77] hover:underline">Sign in to sync</Link>
              </>
            )}
          </p>
          {cloud && localCount > 0 && (
            <button type="button" onClick={importLocal} disabled={cloudBusy} className="btn btn-ghost mt-3 ml-0 block cursor-pointer disabled:opacity-50 sm:ml-3 sm:inline-flex">
              Move {localCount} {localCount === 1 ? 'match' : 'matches'} from this device to your account
            </button>
          )}
        </div>
        {summary.form.length > 0 && (
          <div className="panel p-4">
            <span className="block text-[10.5px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">Recent form</span>
            <div className="mt-3 flex gap-1.5">
              {summary.form.map((result, index) => (
                <span
                  key={index}
                  className={`display grid h-9 w-8 place-items-center text-base ${result === 'W' ? 'bg-[#3fd8b5]/15 text-[#3fd8b5] shadow-[inset_0_-2px_0_#3fd8b5]' : result === 'L' ? 'bg-[#ff5b64]/15 text-[#ff5b64] shadow-[inset_0_-2px_0_#ff5b64]' : 'bg-[#f6b545]/15 text-[#f6b545] shadow-[inset_0_-2px_0_#f6b545]'}`}
                >
                  {result}
                </span>
              ))}
            </div>
          </div>
        )}
      </header>

      <section aria-label="Performance summary" className="stagger mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="Win rate" value={summary.winRate === null ? '—' : `${summary.winRate}%`} detail={summary.winRate === null ? 'No decided matches yet' : 'Wins out of decided games'} accent />
        <SummaryCard label="K/D" value={summary.played ? summary.kd : '—'} detail="Total kills ÷ total deaths" />
        <SummaryCard label="Avg kills" value={summary.avgKills ?? '—'} detail="Per logged match" />
        <SummaryCard label="Matches" value={String(summary.played)} detail={summary.topAgent ? `Most played: ${summary.topAgent[0]}${summary.topMap ? ` on ${summary.topMap[0]}` : ''}` : 'No matches yet'} />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="panel relative p-5 sm:p-7 lg:sticky lg:top-24" aria-labelledby="log-match-heading">
          <span aria-hidden="true" className="absolute top-0 left-7 h-0.5 w-10 bg-[#ff4655]" />
          <div className="mb-5">
            <h2 id="log-match-heading" className="display text-4xl text-[#f3f1ec]">Log a match</h2>
            <p className="text-text-tertiary mt-1 text-sm">Add the final score and your personal combat stats.</p>
          </div>
          <form ref={formRef} onSubmit={addMatch} className="space-y-4">
            <ScreenshotFill onFill={fillForm} />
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
              <legend className="text-[10.5px] font-bold tracking-[0.16em] text-[#ff6b77] uppercase">Final score</legend>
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
              <legend className="text-[10.5px] font-bold tracking-[0.16em] text-[#ff6b77] uppercase">Your stats</legend>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {(['kills', 'deaths', 'assists'] as const).map((stat) => (
                  <label key={stat} className={`${fieldClass} capitalize`} htmlFor={`match-${stat}`}>{stat}
                    <input className={inputClass} id={`match-${stat}`} name={stat} type="number" min="0" max="999" required />
                  </label>
                ))}
              </div>
            </fieldset>
            <button disabled={cloud ? cloudBusy : !ready || !storageWritable} className="btn btn-primary w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50" type="submit">Save match</button>
            {saveError && <p role="alert" className="text-warning text-sm">{saveError}</p>}
          </form>
        </section>

        <div className="space-y-6">
        {matches.length > 0 && (
          <section className="panel p-5 sm:p-7" aria-labelledby="kills-trend-heading">
            <div className="mb-3">
              <h2 id="kills-trend-heading" className="display text-3xl text-[#f3f1ec]">Kills per match</h2>
              <p className="text-text-tertiary mt-0.5 text-sm">Most recent {recentKills.length} matches, in order</p>
            </div>
            <LineChart points={recentKills} gradientId="personal-kills-trend" ariaLabel={describeSeriesTrend(recentKills.map((point) => point.value), 'Kills per match', `across the last ${recentKills.length} logged matches`)} />
          </section>
        )}
        <section className="panel overflow-hidden" aria-labelledby="match-history-heading">
          <div className="border-border flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
            <div>
              <h2 id="match-history-heading" className="display text-3xl text-[#f3f1ec]">Match history</h2>
              <p className="text-text-tertiary mt-0.5 text-sm">{cloud ? 'Saved to your account' : 'Saved in this browser'}</p>
            </div>
            <span className="text-text-tertiary text-xs">{summary.played} {summary.played === 1 ? 'match' : 'matches'}</span>
          </div>
          {matches.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto mb-5 grid size-14 rotate-45 place-items-center border border-[#ff4655]/40 bg-[#ff4655]/10 text-[#ff4655]" aria-hidden="true"><span className="-rotate-45 text-xl">＋</span></div>
              <h3 className="display text-3xl text-[#f3f1ec]">Your history starts here</h3>
              <p className="text-text-tertiary mx-auto mt-2 max-w-sm text-sm leading-6">Add a match with the form to see your results, K/D, and win rate.</p>
            </div>
          ) : (
            <ul className="divide-border divide-y">
              {matches.map((match) => {
                const outcome = match.teamScore === match.opponentScore ? 'Draw' : match.teamScore > match.opponentScore ? 'Win' : 'Loss';
                const played = new Date(match.playedAt);
                return (
                  <li key={match.id} className="rise relative flex items-center gap-3 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-6">
                    <span className={`absolute inset-y-0 left-0 w-[3px] ${outcome === 'Win' ? 'bg-[#3fd8b5]' : outcome === 'Loss' ? 'bg-[#ff5b64]' : 'bg-[#f6b545]'}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="display text-2xl text-[#f3f1ec]">{match.map}</span>
                        <span className={`text-xs font-semibold uppercase ${outcome === 'Win' ? 'text-success' : outcome === 'Loss' ? 'text-brand' : 'text-warning'}`}>{outcome}</span>
                      </div>
                      <p className="text-text-tertiary mt-0.5 text-xs">{match.agent} · {Number.isNaN(played.getTime()) ? 'Date unavailable' : played.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="display text-2xl text-[#f3f1ec] tabular-nums">{match.teamScore}<span className="text-text-tertiary mx-1">–</span>{match.opponentScore}</p>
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

function SummaryCard({ label, value, detail, accent = false }: { label: string; value: string; detail: string; accent?: boolean }) {
  return (
    <div className={`relative p-4 sm:p-6 ${accent ? 'border border-[#ff4655]/35 bg-[radial-gradient(90%_120%_at_100%_0%,rgba(255,70,85,0.2),transparent_65%),#0f151c]' : 'panel'}`}>
      <span aria-hidden="true" className="absolute top-0 left-4 h-0.5 w-7 bg-[#ff4655] sm:left-6" />
      <p className="text-[10.5px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">{label}</p>
      <p key={value} className="pop display mt-3 origin-left text-5xl text-[#f3f1ec] tabular-nums sm:text-6xl">{value}</p>
      <p className="mt-2 truncate text-xs text-[#8a93a1]">{detail}</p>
    </div>
  );
}

interface CloudMatch {
  id: string;
  map: string;
  agent: string;
  team_score: number;
  opponent_score: number;
  kills: number;
  deaths: number;
  assists: number;
  played_at: string;
}

function fromCloud(row: CloudMatch): PersonalMatch {
  return {
    id: row.id,
    map: row.map,
    agent: row.agent,
    teamScore: row.team_score,
    opponentScore: row.opponent_score,
    kills: row.kills,
    deaths: row.deaths,
    assists: row.assists,
    playedAt: row.played_at,
  };
}

function toCloud(match: PersonalMatch) {
  return {
    map: match.map.slice(0, 40),
    agent: match.agent.slice(0, 32),
    team_score: match.teamScore,
    opponent_score: match.opponentScore,
    kills: match.kills,
    deaths: match.deaths,
    assists: match.assists,
    played_at: match.playedAt,
  };
}

function isPersonalMatch(value: unknown): value is PersonalMatch {
  if (!value || typeof value !== 'object') return false;
  const match = value as Partial<PersonalMatch>;
  return typeof match.id === 'string' && typeof match.map === 'string' && typeof match.agent === 'string' &&
    [match.teamScore, match.opponentScore, match.kills, match.deaths, match.assists].every((number) => typeof number === 'number' && Number.isFinite(number) && number >= 0) &&
    typeof match.playedAt === 'string';
}
