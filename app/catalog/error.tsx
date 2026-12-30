'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { StatusScreen } from '@/components/ui/StatusScreen';

export default function CatalogError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="grid w-full flex-1 content-center px-6">
      <StatusScreen title="Something went wrong" text="The catalog could not be loaded right now.">
        <button type="button" className="btn btn-primary cursor-pointer" onClick={() => reset()}>
          Try again
        </button>
        <Link href="/catalog" className="btn btn-ghost">Browse categories</Link>
      </StatusScreen>
    </main>
  );
}
