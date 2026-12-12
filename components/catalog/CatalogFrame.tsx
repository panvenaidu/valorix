import type { ReactNode } from 'react';
import { CatalogNavigation } from './CatalogNavigation';
import styles from './catalog-frame.module.css';

export function CatalogFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>
      <CatalogNavigation />
      <main id="main-content" tabIndex={-1} className={wide ? undefined : styles.content}>
        {children}
      </main>
      <footer className={styles.footer}>
        <span>
          Game data by <a href="https://valorant-api.com/">Valorant-API</a> · Artwork by{' '}
          <a href="https://playvalorant.com/en-us/media/">Riot Games</a>
        </span>
        <span>Valorix is an independent fan project unaffiliated with Riot Games.</span>
      </footer>
    </div>
  );
}
