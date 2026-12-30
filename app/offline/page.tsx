import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Offline', robots: { index: false } };

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="display text-3xl tracking-[0.15em] text-ink">VALORIX</p>
        <h1 className="display mt-6 text-6xl text-ink">You&apos;re offline</h1>
        <p className="mt-3 text-ink-2">Check your connection, then pull down or reopen the app.</p>
      </div>
    </main>
  );
}
