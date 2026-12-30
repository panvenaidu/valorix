import Link from 'next/link';
import type { ReactNode } from 'react';
import { CatalogNavigation } from './CatalogNavigation';
import { InstallApp } from '@/components/layout/AppShell';
import { CookieSettingsButton } from '@/components/layout/Consent';
import { ThemeChoice } from '@/components/layout/Theme';
import styles from './catalog-frame.module.css';

export function CatalogFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>
      <CatalogNavigation />
      <main id="main-content" tabIndex={-1} className={wide ? styles.under : styles.content}>
        {children}
      </main>
      <footer className={`tone-soft ${styles.footer}`}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Link href="/" className={`wordmark ${styles.footerMark}`}>Valorix</Link>
            <p>Your VALORANT companion. Agents, maps, guns, lineups and your own matches in one place.</p>
            <ThemeChoice />
            <InstallApp className="mt-5" />
          </div>
          <div>
            <h2>Explore</h2>
            <ul>
              <li><Link href="/catalog/agents">Agents</Link></li>
              <li><Link href="/catalog/maps">Maps</Link></li>
              <li><Link href="/catalog/weapons">Weapons</Link></li>
              <li><Link href="/catalog/weapons?endpoint=weapon-skins">Skins</Link></li>
            </ul>
          </div>
          <div>
            <h2>Collections</h2>
            <ul>
              <li><Link href="/catalog/competitive-tiers">Ranks</Link></li>
              <li><Link href="/catalog/player-cards">Player cards</Link></li>
              <li><Link href="/catalog/bundles">Bundles</Link></li>
              <li><Link href="/catalog">Full catalog</Link></li>
            </ul>
          </div>
          <div>
            <h2>You</h2>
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
            <nav aria-label="Legal">
              <Link href="/privacy">Privacy policy</Link>
              <Link href="/terms">Terms of service</Link>
              <CookieSettingsButton />
              <span>
                Artwork © <a href="https://www.riotgames.com/">Riot Games</a>
              </span>
            </nav>
            <p>
              Valorix isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
