import Link from 'next/link';
import type { ReactNode } from 'react';

export function CatalogFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-8 sm:px-8 lg:px-10">
      <header className="border-border mb-9 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <Link href="/catalog" className="flex items-center gap-3">
          <span className="from-brand-light to-brand-dark grid size-9 place-items-center rounded-xl bg-gradient-to-br text-sm font-bold text-white">
            V
          </span>
          <span>
            <span className="block text-base font-semibold tracking-tight">
              Valorix <span className="text-text-tertiary font-normal">Catalog</span>
            </span>
            <span className="text-text-tertiary block text-xs">
              Explore the public VALORANT data catalog
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-text-secondary hover:text-text-primary transition-colors">
            Home
          </Link>
          <Link
            href="/vision"
            className="text-text-secondary hover:text-text-primary transition-colors"
          >
            Product preview
          </Link>
        </nav>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="text-text-tertiary border-border mt-14 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs">
        <span>
          Catalog data provided by{' '}
          <a
            className="text-text-secondary hover:text-text-primary underline underline-offset-4"
            href="https://valorant-api.com/"
            target="_blank"
            rel="noreferrer"
          >
            Valorant-API
          </a>
          .
        </span>
        <span>Valorix is an independent fan project and is not affiliated with Riot Games.</span>
      </footer>
    </div>
  );
}
