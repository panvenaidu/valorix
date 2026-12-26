'use client';

import Link from 'next/link';
import { displayName, useSession } from '@/lib/auth';

export function HeroActions() {
  const { session, ready } = useSession();
  return (
    <div className="flex flex-wrap gap-3">
      {ready && session ? (
        <Link href="/performance" className="btn btn-primary">
          Log a match, {displayName(session.user)}
        </Link>
      ) : (
        <Link href="/signup" className="btn btn-primary">
          Create free account
        </Link>
      )}
      <Link href="/lineups" className="btn btn-ghost">
        My lineups
      </Link>
      <Link href="/tools/team-builder" className="btn btn-ghost">
        Build a team
      </Link>
    </div>
  );
}

export function SearchLauncher({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
      className="group flex h-14 w-full max-w-xl cursor-pointer items-center gap-3 border border-white/12 bg-[#0d1118]/80 px-4 text-left text-[15px] text-[#8a93a1] backdrop-blur transition hover:border-[#ff4655]/60 hover:text-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff4655" strokeWidth="2" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      <span className="flex-1 truncate">{label}</span>
      <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 text-[11px] text-[#aab2bd] sm:block">⌘ K</kbd>
    </button>
  );
}

export function AccountBand() {
  const { session, ready } = useSession();
  if (ready && session) {
    return (
      <div className="flex flex-wrap gap-3">
        <Link href="/account" className="btn btn-primary">Open my profile</Link>
        <Link href="/performance" className="btn btn-ghost">My stats</Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/signup" className="btn btn-primary">Sign up free</Link>
      <Link href="/login" className="btn btn-ghost">I have an account</Link>
    </div>
  );
}
