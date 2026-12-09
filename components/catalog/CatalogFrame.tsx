import Link from 'next/link';
import type { ReactNode } from 'react';
import { CatalogNavigation } from './CatalogNavigation';
import styles from './catalog-frame.module.css';

export function CatalogFrame({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">Skip to main content</a>
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Valorix workspace">
          <Link href="/" className={styles.brand} aria-label="Valorix overview">
            <span className={styles.brandMark} aria-hidden="true">V</span>
            <span>
              <span className={styles.brandName}>VALORIX</span>
            </span>
          </Link>
          <CatalogNavigation />
        </aside>

        <div className={styles.mainColumn}>
          <header className={styles.topbar}>
            <Link href="/" className={styles.mobileBrand} aria-label="Valorix overview">
              <span className={styles.brandMark} aria-hidden="true">V</span>
              <span className={styles.brandName}>VALORIX</span>
            </Link>
            <form action="/catalog" method="get" role="search" className={styles.searchForm}>
              <label className={styles.searchBox}>
                <span className={styles.searchIcon} aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <circle cx="7" cy="7" r="4.5" />
                    <path d="m10.5 10.5 3 3" />
                  </svg>
                </span>
                <span className="sr-only">Search catalog collections</span>
                <input
                  className={styles.searchInput}
                  type="search"
                  name="q"
                  placeholder="Search collections…"
                  autoComplete="off"
                />
              </label>
              <button className={styles.searchButton} type="submit">Search</button>
            </form>
          </header>

          <main id="main-content" tabIndex={-1} className={styles.content}>
            {children}
          </main>
          <footer className={styles.footer}>
            <span>
              Data from{' '}
              <a href="https://valorant-api.com/" target="_blank" rel="noreferrer">
                Valorant-API
              </a>
            </span>
            <span>Independent fan project · Not affiliated with Riot Games</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
