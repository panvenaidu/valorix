import type { ReactNode } from 'react';
import styles from './legal.module.css';

export const LEGAL_UPDATED = 'December 28, 2026';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '';

export type LegalSection = { id: string; title: string; body: ReactNode };

function ContentsList({ sections }: { sections: LegalSection[] }) {
  return (
    <ul className={styles.list}>
      {sections.map(({ id, title }) => (
        <li key={id}>
          <a href={`#${id}`}>{title}</a>
        </li>
      ))}
    </ul>
  );
}

/** Shared layout for the privacy policy and terms: a contents list that stays in view beside one readable column. */
export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <article>
      <header className={styles.head}>
        <h1 className="t-title">{title}</h1>
        <p className={`t-lead ${styles.intro}`}>{intro}</p>
        <p className={`t-small ${styles.updated}`}>Last updated {LEGAL_UPDATED}</p>
      </header>
      <div className={styles.layout}>
        {/* One of these two shows at a time, picked by screen width. */}
        <nav className={styles.side} aria-label="On this page">
          <p className={styles.label} aria-hidden="true">On this page</p>
          <ContentsList sections={sections} />
        </nav>
        <nav className={styles.fold} aria-label="On this page">
          <details>
            <summary>
              On this page
              <svg viewBox="0 0 12 8" width="12" height="8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 1.5l5 5 5-5" />
              </svg>
            </summary>
            <ContentsList sections={sections} />
          </details>
        </nav>
        <div className={styles.copy}>
          {sections.map(({ id, title: heading, body }) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`}>{heading}</h2>
              {body}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

export function ContactLine() {
  return CONTACT_EMAIL ? (
    <p>
      Questions about this page or your data? Email{' '}
      <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
    </p>
  ) : (
    <p>You can see, change and delete your own data yourself from the Account page at any time.</p>
  );
}
