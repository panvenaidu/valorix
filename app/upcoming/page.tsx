import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { LIVE, NEXT, StatusPill } from '@/components/upcoming/Roadmap';

export const metadata: Metadata = {
  alternates: { canonical: '/upcoming' },
  title: 'Upcoming',
  description: 'What is live in Valorix today and what switches on once Riot approves the production API key.',
};

export default function UpcomingPage() {
  return (
    <CatalogFrame>
      <PageHeader eyebrow="Early version" title="Upcoming" text="Valorix is an early version. Here's what works today and what comes next." />
      <div className="mb-8"><StatusPill /></div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="panel p-6" aria-labelledby="live-heading">
          <h2 id="live-heading" className="display text-4xl text-ink">Live now</h2>
          <ul className="stagger mt-4 space-y-2.5">
            {LIVE.map((item) => (
              <li key={item} className="flex items-center gap-3 text-ink-2">
                <span className="pop grid size-5 place-items-center bg-good/15 text-[11px] text-good" aria-hidden="true">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section className="panel p-6" aria-labelledby="next-heading">
          <h2 id="next-heading" className="display text-4xl text-ink">Coming next</h2>
          <p className="mt-1 text-sm text-ink-3">These need Riot&apos;s production API key. No dates yet.</p>
          <ul className="stagger mt-4 space-y-3">
            {NEXT.map(([title, text]) => (
              <li key={title} className="border-l-2 border-brand/60 pl-3">
                <p className="font-semibold text-ink">{title}</p>
                <p className="text-sm text-ink-2">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </CatalogFrame>
  );
}
