'use client';

import Link from 'next/link';
import { displayName, useSession } from '@/lib/auth';

export function HeroActions() {
  const { session, ready } = useSession();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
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
    </div>
  );
}

export function SearchLauncher({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
      className="glass gel flex h-15 w-full cursor-pointer items-center gap-3.5 rounded-full! px-6 text-left text-ink-2"
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      <span className="flex-1 truncate">{label}</span>
      <kbd className="t-small hidden sm:block">⌘ K</kbd>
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
