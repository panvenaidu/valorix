import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { LIVE, NEXT, StatusPill } from '@/components/upcoming/Roadmap';
import styles from './upcoming.module.css';

export const metadata: Metadata = {
  alternates: { canonical: '/upcoming' },
  title: 'Upcoming',
  description: 'What is live in Valorix today and what switches on once Riot approves the production API key.',
};

export default function UpcomingPage() {
  return (
    <CatalogFrame>
      <PageHeader title="Upcoming" text="Valorix is an early version. Here's what works today and what comes next." aside={<StatusPill />} />
      <section className={styles.block} aria-labelledby="next-heading">
        <h2 id="next-heading" className="t-head">Coming next</h2>
        <p className={`t-body ${styles.note}`}>These need Riot&apos;s production API key. No dates yet.</p>
        <ul className={styles.tiles}>
          {NEXT.map(([title, text]) => (
            <li key={title}>
              <h3 className="t-card">{title}</h3>
              <p className="t-body">{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.block} aria-labelledby="live-heading">
        <h2 id="live-heading" className="t-head">Live now</h2>
        <ul className={styles.live}>
          {LIVE.map((item) => (
            <li key={item}>
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9" />
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </section>
    </CatalogFrame>
  );
}
