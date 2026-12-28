'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { AuthError, db, displayName, signOut, useSession } from '@/lib/auth';
import { AGENT_NAMES, RANKS } from '@/lib/roster';
import { removeFiles } from '@/lib/storage';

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

export function AccountPage() {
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

  if (!session) return <p className="py-20 text-center text-[#8f98a5]">Loading your account…</p>;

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

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="rise flex flex-wrap items-end justify-between gap-6 border-b border-white/[0.07] pb-8">
        <div className="flex items-center gap-5">
          <span className="display grid size-20 place-items-center bg-[#ff4655] text-5xl text-white" aria-hidden="true">
            {name.slice(0, 1)}
          </span>
          <div>
            <span className="eyebrow">Your profile</span>
            <h1 className="display mt-2 text-5xl text-[#f3f1ec] sm:text-6xl">{name}</h1>
            <p className="mt-1 text-sm text-[#8f98a5]">
              {session.user.email}
              {profile.main_agent ? ` · Main ${profile.main_agent}` : ''}
              {profile.rank ? ` · ${profile.rank}` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost cursor-pointer"
          onClick={async () => {
            await signOut();
            router.replace('/');
          }}
        >
          Sign out
        </button>
      </header>

      <section className="stagger mt-8 grid grid-cols-3 gap-3" aria-label="Your numbers">
        {stats.map(([label, value]) => (
          <div key={label} className="panel p-5">
            <p className="text-[10.5px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">{label}</p>
            <p className="display mt-2 text-5xl text-[#f3f1ec]">{value}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <form onSubmit={save} className="panel space-y-4 p-6">
          <h2 className="display text-3xl text-[#f3f1ec]">Edit profile</h2>
          <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
            Player name
            <input name="display_name" defaultValue={profile.display_name ?? ''} key={profile.display_name ?? ''} maxLength={32} className="field mt-2" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
              Main agent
              <select name="main_agent" defaultValue={profile.main_agent ?? ''} key={`a${profile.main_agent}`} className="field mt-2">
                <option value="">Not set</option>
                {AGENT_NAMES.map((agent) => <option key={agent}>{agent}</option>)}
              </select>
            </label>
            <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
              Rank
              <select name="rank" defaultValue={profile.rank ?? ''} key={`r${profile.rank}`} className="field mt-2">
                <option value="">Not set</option>
                {RANKS.map((rank) => <option key={rank}>{rank}</option>)}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-4">
            <button className="btn btn-primary cursor-pointer" type="submit">Save</button>
            <span role="status" className="text-sm text-[#8f98a5]">{status}</span>
          </div>
        </form>
        <div className="panel flex flex-col justify-between p-6">
          <div>
            <h2 className="display text-3xl text-[#f3f1ec]">Match log</h2>
            <p className="mt-2 text-sm leading-6 text-[#8f98a5]">Your matches are saved to your account, so they show on every device you sign in on.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/performance" className="btn btn-primary">Log a match</Link>
            <Link href="/tools/team-builder" className="btn btn-ghost">Team builder</Link>
          </div>
        </div>
      </div>

      <section className="panel mt-6 border border-[#ff4655]/25 p-6" aria-labelledby="delete-account">
        <h2 id="delete-account" className="display text-3xl text-[#f3f1ec]">Delete account</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a3acb8]">
          This erases your profile, match log, lineups and every clip and photo you uploaded, including lineups you shared to Global. It cannot be undone. See the{' '}
          <Link href="/privacy" className="text-[#ff6b77] underline underline-offset-2">privacy policy</Link> for details.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={deleting}
            onClick={deleteAccount}
            className="btn cursor-pointer border border-[#ff4655]/60 text-[#ffb3ba] hover:bg-[#ff4655]/10 disabled:opacity-60"
          >
            {deleting ? 'Deleting…' : 'Delete my account'}
          </button>
          {deleteError && <span role="alert" className="text-sm text-[#ffb3ba]">{deleteError}</span>}
        </div>
      </section>
    </div>
  );
}
