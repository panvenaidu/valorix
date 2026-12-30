'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { PageHeader } from '@/components/catalog/PageHeader';
import { Field, FieldGroup, Notice } from '@/components/ui/Form';
import { db, useSession } from '@/lib/auth';
import type { MatchArt } from '@/lib/match-art';
import { AGENT_NAMES, MAP_NAMES } from '@/lib/roster';
import { KillsChart } from './KillsChart';
import { summarize, type PersonalMatch } from './match';
import { MatchHistory } from './MatchHistory';
import { MatchSummary } from './MatchSummary';
import { ScreenshotFill, type MatchFill } from './ScreenshotFill';
import styles from './performance.module.css';

const STORAGE_KEY = 'valorix-personal-matches-v1';

export function PersonalPerformance({ art }: { art: MatchArt }) {
  const [matches, setMatches] = useState<PersonalMatch[]>([]);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [storageWritable, setStorageWritable] = useState(true);
  const { session, ready: authReady } = useSession();
  const cloud = Boolean(session);
  const [localCount, setLocalCount] = useState(0);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudState, setCloudState] = useState<'loading' | 'loaded' | 'failed'>('loading');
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
        setCloudState('loaded');
      })
      .catch(() => {
        setSaveError('Could not load the matches saved to your account.');
        setCloudState('failed');
      })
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

  const summary = useMemo(() => summarize(matches), [matches]);
  const loading = !authReady || (session ? cloudState === 'loading' : !ready);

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
    <div className={styles.page}>
      <PageHeader
        title="Match log"
        text="Log each match and watch your win rate, K/D and form take shape."
        aside={
          <>
            <p className={styles.saved}>
              <i data-on={cloud || undefined} aria-hidden="true" />
              {cloud ? (
                <>Saved to your account{cloudBusy ? ' · syncing…' : ''}</>
              ) : (
                <>
                  Saved on this device only. <Link href="/login?next=/performance">Sign in to sync</Link>
                </>
              )}
            </p>
            {cloud && localCount > 0 && (
              <button type="button" onClick={importLocal} disabled={cloudBusy} className={`btn btn-ghost ${styles.move}`}>
                Move {localCount} {localCount === 1 ? 'match' : 'matches'} from this device to your account
              </button>
            )}
          </>
        }
      />

      <MatchSummary summary={summary} art={art} state={loading ? 'loading' : cloud && cloudState === 'failed' ? 'failed' : 'ready'} />

      <div className={styles.work} data-single={matches.length === 0 || undefined}>
        <section id="log-match" className={`${styles.panel} ${styles.log}`} aria-labelledby="log-match-heading">
          <h2 id="log-match-heading" className="t-head">Log a match</h2>
          <p className={`t-body ${styles.sub}`}>Add the final score and your personal combat stats.</p>
          <form ref={formRef} onSubmit={addMatch} className={styles.fields}>
            <ScreenshotFill onFill={fillForm} />
            <div className={styles.pair}>
              <Field id="match-map" label="Map">
                <input className="field" id="match-map" name="map" list="valorix-maps" placeholder="Enter a map" required maxLength={40} />
                <datalist id="valorix-maps">{MAP_NAMES.map((map) => <option key={map} value={map} />)}</datalist>
              </Field>
              <Field id="match-agent" label="Agent">
                <input className="field" id="match-agent" name="agent" list="valorix-agents" placeholder="Enter an agent" required maxLength={32} />
                <datalist id="valorix-agents">{AGENT_NAMES.map((agent) => <option key={agent} value={agent} />)}</datalist>
              </Field>
            </div>
            <FieldGroup legend="Final score">
              <Field id="match-team-score" label="Your team">
                <input className={`field ${styles.number}`} id="match-team-score" name="teamScore" type="number" inputMode="numeric" min="0" max="99" required />
              </Field>
              <Field id="match-opponent-score" label="Opponent">
                <input className={`field ${styles.number}`} id="match-opponent-score" name="opponentScore" type="number" inputMode="numeric" min="0" max="99" required />
              </Field>
            </FieldGroup>
            <FieldGroup legend="Your stats" columns={3}>
              {([['kills', 'Kills'], ['deaths', 'Deaths'], ['assists', 'Assists']] as const).map(([stat, label]) => (
                <Field key={stat} id={`match-${stat}`} label={label}>
                  <input className={`field ${styles.number}`} id={`match-${stat}`} name={stat} type="number" inputMode="numeric" min="0" max="999" required />
                </Field>
              ))}
            </FieldGroup>
            {saveError && <Notice tone="bad">{saveError}</Notice>}
            <button disabled={cloud ? cloudBusy : !ready || !storageWritable} className={`btn btn-primary ${styles.save}`} type="submit">Save match</button>
          </form>
        </section>
        {matches.length > 0 && (
          <div className={styles.results}>
            <KillsChart matches={matches} />
            <MatchHistory matches={matches} art={art} cloud={cloud} onDelete={deleteMatch} />
          </div>
        )}
      </div>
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
