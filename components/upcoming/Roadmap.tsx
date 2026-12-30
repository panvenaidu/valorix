import Link from 'next/link';

export const LIVE = ['Agents, abilities and lineups', 'Maps and callouts', 'Weapons and every skin', 'Team builder', 'Match log synced to your account', 'Install on your home screen'];

export const NEXT = [
  ['Sign in with Riot', 'Use your Riot account, no new password.'],
  ['Auto-synced match history', 'Every match shows up on its own, no typing.'],
  ['Rank tracking', 'Your rank and RR over time.'],
  ['Match analysis', 'Rounds, economy and where you won or lost.'],
  ['AI coach', 'Plain tips from your own matches.'],
  ['Friends list', 'See your Riot friends in one place.'],
  ['Live chat', 'Talk to friends in real time.'],
] as const;

export function StatusPill() {
  return (
    <span className="inline-flex items-center gap-2 border border-warn/35 bg-warn/10 px-3 py-1.5 text-[12px] font-semibold text-warn">
      <span className="relative flex size-2" aria-hidden="true">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-warn opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-warn" />
      </span>
      Waiting for Riot to approve our production API key
    </span>
  );
}

export function RoadmapBand() {
  return (
    <section className="mx-auto w-[var(--page-width)] py-16" aria-labelledby="upcoming-heading">
      <div className="panel grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <span className="eyebrow">Upcoming</span>
          <h2 id="upcoming-heading" className="display mt-3 text-[clamp(40px,5vw,64px)] text-ink">More is on the way</h2>
          <p className="mt-3 max-w-md leading-7 text-ink-2">
            Valorix is an early version. Once Riot approves our production API key, these switch on for everyone.
          </p>
          <div className="mt-5"><StatusPill /></div>
          <Link href="/upcoming" className="mt-6 inline-block text-sm font-semibold text-brand-ink hover:underline">See what&apos;s coming</Link>
        </div>
        <ul className="grid content-start gap-2 sm:grid-cols-2">
          {NEXT.map(([title]) => (
            <li key={title} data-reveal="" className="flex items-center gap-3 rounded-2xl border border-line bg-fill px-4 py-3 text-sm text-ink-2">
              <span className="size-1.5 rotate-45 bg-brand" aria-hidden="true" />
              {title}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
