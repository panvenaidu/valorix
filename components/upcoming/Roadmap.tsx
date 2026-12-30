import Link from 'next/link';
import pill from './status-pill.module.css';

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
    <span className={pill.pill}>
      <span className={pill.dot} aria-hidden="true" />
      Waiting for Riot to approve our production API key
    </span>
  );
}

export function RoadmapBand() {
  return (
    <section className="wrap section grid items-start gap-x-16 gap-y-10 lg:grid-cols-2" aria-labelledby="upcoming-heading">
      <div>
        <h2 id="upcoming-heading" className="t-title max-w-[11em]">More, the moment Riot says yes.</h2>
        <p className="t-lead mt-5 max-w-[26em]">These switch on for everyone once Riot approves our production API key.</p>
        <Link href="/upcoming" className="more mt-6">See what&apos;s coming</Link>
      </div>
      <ul>
        {NEXT.map(([title, text]) => (
          <li key={title} data-reveal="" className="border-t border-line py-4 first:border-t-0 lg:first:pt-2">
            <p className="t-card">{title}</p>
            <p className="t-body">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
