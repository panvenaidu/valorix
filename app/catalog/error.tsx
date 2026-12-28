'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function CatalogError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-brand text-xs font-semibold tracking-[0.2em] uppercase">
        Catalog unavailable
      </p>
      <h1 className="mt-3 text-3xl font-bold">Something went wrong</h1>
      <p className="text-text-secondary mt-3 text-sm">The catalog could not be loaded right now.</p>
      <div className="mt-6 flex gap-3">
        <button
          className="bg-brand-dark hover:bg-[#c02232] rounded-lg px-4 py-2 text-sm font-semibold text-white"
          onClick={() => reset()}
        >
          Try again
        </button>
        <Link
          className="border-border bg-surface hover:bg-surface-hover rounded-lg border px-4 py-2 text-sm"
          href="/catalog"
        >
          Browse categories
        </Link>
      </div>
    </main>
  );
}
