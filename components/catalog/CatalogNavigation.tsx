'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavGlyph } from '@/components/ui/NavGlyph';
import styles from './catalog-frame.module.css';

const workspaceLinks = [
  { label: 'Overview', href: '/', icon: 'home' as const, exact: true },
  { label: 'My performance', href: '/performance', icon: 'performance' as const },
];

const libraryLinks = [
  { label: 'Agents', href: '/catalog/agents', icon: 'agent' as const },
  { label: 'Weapons', href: '/catalog/weapons', icon: 'weapon' as const },
  { label: 'Maps', href: '/catalog/maps', icon: 'map' as const },
  { label: 'Full catalog', href: '/catalog', icon: 'catalog' as const, exact: true },
];

function isActiveLink(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function CatalogNavigation() {
  const pathname = usePathname();
  const isMainLibraryRoute = libraryLinks
    .filter((item) => item.href !== '/catalog')
    .some((item) => isActiveLink(pathname, item.href));
  const fullCatalogActive =
    pathname === '/catalog' || (pathname.startsWith('/catalog/') && !isMainLibraryRoute);

  return (
    <nav className={styles.navigation} aria-label="Primary navigation">
      <div className={styles.navGroup}>
        <p className={styles.navLabel}>Workspace</p>
        {workspaceLinks.map((item) => {
          const active = isActiveLink(pathname, item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
            >
              <NavGlyph name={item.icon} className={styles.navIcon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
      <div className={styles.navGroup}>
        <p className={styles.navLabel}>Game library</p>
        {libraryLinks.map((item) => {
          const active =
            item.href === '/catalog'
              ? fullCatalogActive
              : isActiveLink(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
            >
              <NavGlyph name={item.icon} className={styles.navIcon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
