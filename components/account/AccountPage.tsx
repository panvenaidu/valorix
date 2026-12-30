'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { Field, Notice } from '@/components/ui/Form';
import { StatusScreen } from '@/components/ui/StatusScreen';
import { PORTRAIT_WIDTHS, artSet } from '@/lib/art';
import { AuthError, db, displayName, signOut, useSession } from '@/lib/auth';
import type { MatchArt } from '@/lib/match-art';
import { AGENT_NAMES, RANKS } from '@/lib/roster';
import { removeFiles } from '@/lib/storage';
import styles from './account.module.css';

interface Profile {
  display_name: string | null;
  main_agent: string | null;
  rank: string | null;
}
interface MatchRow {
  team_score: number;
  opponent_score: number;
  kills: number;
  deaths: number;
}

export function AccountPage({ agents }: { agents: MatchArt['agents'] }) {
  const router = useRouter();
  const { session, ready } = useSession();
  const [profile, setProfile] = useState<Profile>({ display_name: '', main_agent: '', rank: '' });
  const [matches, setMatches] = useState<MatchRow[] | null>(null);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (ready && !session) router.replace('/login?next=/account');
  }, [ready, session, router]);

  useEffect(() => {
    if (!session) return;
    const id = encodeURIComponent(session.user.id);
    db<Profile[]>(`profiles?select=display_name,main_agent,rank&id=eq.${id}`)
      .then((rows) => setProfile(rows[0] ?? { display_name: displayName(session.user), main_agent: '', rank: '' }))
      .catch(() => setProfile((current) => ({ ...current, display_name: displayName(session.user) })));
    db<MatchRow[]>('matches?select=team_score,opponent_score,kills,deaths')
      .then(setMatches)
      .catch(() => setMatches([]));
  }, [session]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const data = new FormData(event.currentTarget);
    const next: Profile = {
      display_name: String(data.get('display_name') ?? '').trim().slice(0, 32) || null,
      main_agent: String(data.get('main_agent') ?? '') || null,
      rank: String(data.get('rank') ?? '') || null,
    };
    setStatus('Saving…');
    try {
      await db('profiles?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ id: session.user.id, ...next }),
      });
      setProfile(next);
      setStatus('Saved');
    } catch (cause) {
      setStatus(cause instanceof AuthError ? cause.message : 'Could not save.');
    }
  }

  async function deleteAccount() {
    if (!session) return;
    const sure = window.confirm(
      'Delete your account and everything in it? Your lineups, clips, photos, matches and profile are erased for good. This cannot be undone.',
    );
    if (!sure) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const rows = await db<Array<{ media: string[]; poster: string | null }>>(
        `lineups?select=media,poster&user_id=eq.${encodeURIComponent(session.user.id)}`,
      );
      const files = rows.flatMap((row) => [...row.media, ...(row.poster ? [row.poster] : [])]);
      for (let i = 0; i < files.length; i += 100) await removeFiles(files.slice(i, i + 100));
      await db('rpc/delete_my_account', { method: 'POST', body: '{}' });
      await signOut();
      router.replace('/');
    } catch {
      setDeleteError('Could not delete your account. Check your connection and try again.');
      setDeleting(false);
    }
  }

  if (!session) return <StatusScreen busy title="Loading your account…" />;

  const wins = matches?.filter((m) => m.team_score > m.opponent_score).length ?? 0;
  const losses = matches?.filter((m) => m.team_score < m.opponent_score).length ?? 0;
  const kills = matches?.reduce((sum, m) => sum + m.kills, 0) ?? 0;
  const deaths = matches?.reduce((sum, m) => sum + m.deaths, 0) ?? 0;
  const name = profile.display_name || displayName(session.user);
  const stats: Array<[string, string]> = [
    ['Matches', matches ? String(matches.length) : '…'],
    ['Win rate', wins + losses ? `${Math.round((wins / (wins + losses)) * 100)}%` : '—'],
    ['K/D', deaths ? (kills / deaths).toFixed(2) : kills ? String(kills) : '—'],
  ];

  const portrait = profile.main_agent ? agents[profile.main_agent.toLowerCase()]?.portrait : undefined;

  return (
    <div className={styles.page}>
      <header className={`tone-dark ${styles.hero}`}>
        {portrait && (
          // eslint-disable-next-line @next/next/no-img-element -- sized game art
          <img key={portrait} {...artSet(portrait, PORTRAIT_WIDTHS, '(max-width: 700px) 80vw, 560px')} alt="" />
        )}
        <div className={styles.who}>
          <h1 className="t-title">{name}</h1>
          <p>{session.user.email}</p>
          {(profile.main_agent || profile.rank) && (
            <p>{[profile.main_agent && `Main ${profile.main_agent}`, profile.rank].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <dl className={styles.stats} aria-label="Your numbers">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className={styles.group} aria-labelledby="profile-heading">
        <div className={styles.about}>
          <h2 id="profile-heading" className="t-card">Profile</h2>
          <p className="t-body">Your player name also shows on lineups you share.</p>
        </div>
        <form onSubmit={save} className={styles.panel}>
          <Field id="profile-name" label="Player name">
            <input id="profile-name" name="display_name" defaultValue={profile.display_name ?? ''} key={profile.display_name ?? ''} maxLength={32} className="field" />
          </Field>
          <div className={styles.pair}>
            <Field id="profile-agent" label="Main agent">
              <select id="profile-agent" name="main_agent" defaultValue={profile.main_agent ?? ''} key={`a${profile.main_agent}`} className="field">
                <option value="">Not set</option>
                {AGENT_NAMES.map((agent) => <option key={agent}>{agent}</option>)}
              </select>
            </Field>
            <Field id="profile-rank" label="Rank">
              <select id="profile-rank" name="rank" defaultValue={profile.rank ?? ''} key={`r${profile.rank}`} className="field">
                <option value="">Not set</option>
                {RANKS.map((rank) => <option key={rank}>{rank}</option>)}
              </select>
            </Field>
          </div>
          <div className={styles.saveRow}>
            <button className="btn btn-primary" type="submit">Save</button>
            <span role="status">{status}</span>
          </div>
        </form>
      </section>

      <section className={styles.group} aria-labelledby="saved-heading">
        <div className={styles.about}>
          <h2 id="saved-heading" className="t-card">Saved to your account</h2>
          <p className="t-body">Your matches are saved to your account, so they show on every device you sign in on.</p>
        </div>
        <ul className={`${styles.panel} ${styles.links}`}>
          {([
            ['Log a match', '/performance'],
            ['Lineups', '/lineups'],
            ['Team builder', '/tools/team-builder'],
          ] as const).map(([label, href]) => (
            <li key={href}>
              <Link href={href}>
                {label}
                <svg viewBox="0 0 8 14" width="8" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m1 1 6 6-6 6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.group} aria-labelledby="session-heading">
        <div className={styles.about}>
          <h2 id="session-heading" className="t-card">Sign out</h2>
          <p className="t-body">Everything you saved stays in your account.</p>
        </div>
        <div className={styles.panel}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              await signOut();
              router.replace('/');
            }}
          >
            Sign out
          </button>
        </div>
      </section>

      <section className={styles.group} aria-labelledby="delete-account">
        <div className={styles.about}>
          <h2 id="delete-account" className="t-card">Delete account</h2>
        </div>
        <div className={styles.panel}>
          <p className={styles.warning}>
            This erases your profile, match log, lineups and every clip and photo you uploaded, including lineups you shared to Global. It cannot be undone. See the{' '}
            <Link href="/privacy">privacy policy</Link> for details.
          </p>
          <button type="button" disabled={deleting} onClick={deleteAccount} className={styles.delete}>
            {deleting ? 'Deleting…' : 'Delete my account'}
          </button>
          {deleteError && <Notice tone="bad">{deleteError}</Notice>}
        </div>
      </section>
    </div>
  );
}
