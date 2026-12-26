import Link from 'next/link';
import type { ReactNode } from 'react';
import { CatalogNavigation } from './CatalogNavigation';
import { InstallApp } from '@/components/layout/AppShell';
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
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Link href="/" className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-[0.15em] [-webkit-text-stroke:0.9px_currentColor] [paint-order:stroke_fill]">
              VALORIX
            </Link>
            <p>Your VALORANT companion. Learn every agent, map and gun, save your lineups, plan comps with your squad, and track your own matches.</p>
            <InstallApp className="mt-4" />
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link href="/catalog/agents">Agents</Link></li>
              <li><Link href="/catalog/maps">Maps</Link></li>
              <li><Link href="/catalog/weapons">Weapons</Link></li>
              <li><Link href="/catalog/weapons?endpoint=weapon-skins">Skins</Link></li>
            </ul>
          </div>
          <div>
            <h4>Collections</h4>
            <ul>
              <li><Link href="/catalog/competitive-tiers">Ranks</Link></li>
              <li><Link href="/catalog/player-cards">Player cards</Link></li>
              <li><Link href="/catalog/bundles">Bundles</Link></li>
              <li><Link href="/catalog">Full catalog</Link></li>
            </ul>
          </div>
          <div>
            <h4>You</h4>
            <ul>
              <li><Link href="/lineups">Lineups</Link></li>
              <li><Link href="/performance">Match log</Link></li>
              <li><Link href="/upcoming">Upcoming</Link></li>
              <li><Link href="/tools/team-builder">Team builder</Link></li>
              <li><Link href="/account">Account</Link></li>
              <li><Link href="/signup">Create account</Link></li>
            </ul>
          </div>
          <div className={styles.legal}>
            <span>
              Artwork © <a href="https://playvalorant.com/en-us/media/">Riot Games</a>
            </span>
            <span>Valorix is an independent fan project, not affiliated with Riot Games.</span>
          </div>
        </div>
        <div className={styles.watermark} aria-hidden="true">VALORIX</div>
      </footer>
    </div>
  );
}
