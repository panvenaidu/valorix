'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { displayName, useSession } from '@/lib/auth';
import { ThemeButton, ThemeChoice } from '@/components/layout/Theme';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import styles from './catalog-frame.module.css';

const links = [
  ['Home', '/', 'Start here'],
  ['Lineups', '/lineups', 'Your playbook'],
  ['Agents', '/catalog/agents', 'Roster'],
  ['Maps', '/catalog/maps', 'Battlegrounds'],
  ['Weapons', '/catalog/weapons', 'Arsenal'],
  ['Team builder', '/tools/team-builder', 'Plan a comp'],
  ['Catalog', '/catalog', 'Everything'],
] as const;

type Result = { title: string; href: string; group: string };
const collections: Result[] = VALORANT_ENDPOINTS.filter((item) => item.dataShape !== 'item').map(
  (item) => ({
    title: item.label,
    href: '/catalog/' + item.category + (item.parent ? '?endpoint=' + item.id : ''),
    group: 'collections',
  }),
);
const FEATURED = ['Jett', 'Reyna', 'Omen', 'Sova', 'Ascent', 'Haven', 'Lotus', 'Vandal', 'Phantom', 'Operator', 'Weapon Skins', 'Competitive Tiers', 'Bundles'];
const GROUP_ORDER = ['agents', 'maps', 'weapons', 'collections'];
const AUTH_PAGES = ['/login', '/signup', '/forgot-password', '/auth/callback', '/auth/reset'];

function SearchIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

/** Says when a near-black section is behind the bar, so the glass and its words can turn with it. */
function useToneBehind(path: string) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const under = new Set<Element>();
    // A line across the page at the middle of the bar.
    const watch = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? under.add(entry.target) : under.delete(entry.target)));
        setDark(under.size > 0);
      },
      { rootMargin: `-30px 0px ${31 - window.innerHeight}px 0px` },
    );
    const known = new WeakSet<Element>();
    const find = () =>
      document.querySelectorAll('main .tone-dark[data-band]').forEach((element) => {
        if (known.has(element)) return;
        known.add(element);
        watch.observe(element);
      });
    find();
    const main = document.querySelector('main');
    const changes = new MutationObserver(find);
    if (main) changes.observe(main, { childList: true, subtree: true });
    return () => {
      changes.disconnect();
      watch.disconnect();
      setDark(false);
    };
  }, [path]);
  return dark;
}

export function CatalogNavigation() {
  const path = usePathname();
  const router = useRouter();
  const overDark = useToneBehind(path);
  const [menu, setMenu] = useState(false);
  const { session, ready: authReady } = useSession();
  const player = session ? displayName(session.user) : '';
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [index, setIndex] = useState<Result[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'partial'>('idle');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = [...links]
    .sort((a, b) => b[1].length - a[1].length)
    .find(([, href]) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/')))?.[1];

  const openSearch = useCallback(() => {
    setMenu(false);
    setQuery('');
    setCursor(0);
    dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.focus());
    if (status === 'ready' || status === 'loading') return;
    setStatus('loading');
    fetch('/api/search')
      .then((response) => response.json())
      .then((data) => {
        if (!Array.isArray(data.items)) throw new Error();
        setIndex(data.items);
        setStatus(data.partial ? 'partial' : 'ready');
      })
      .catch(() => setStatus('partial'));
  }, [status]);

  useEffect(() => setMenu(false), [path]);

  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menu]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target && /input|textarea|select/i.test(target.tagName);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      } else if (event.key === '/' && !typing && !dialog.current?.open) {
        event.preventDefault();
        openSearch();
      }
      if (event.key === 'Escape' && menu) {
        setMenu(false);
        menuButton.current?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menu, openSearch]);

  const term = query.trim().toLowerCase();
  const results = useMemo(() => {
    const seen = new Set<string>();
    const pool = [...index, ...collections].filter((item) => {
      if (seen.has(item.href)) return false;
      seen.add(item.href);
      return true;
    });
    const list = term
      ? pool
          .filter((item) => item.title.toLowerCase().includes(term))
          .sort(
            (a, b) =>
              Number(b.title.toLowerCase().startsWith(term)) - Number(a.title.toLowerCase().startsWith(term)),
          )
      : pool.filter((item) => FEATURED.includes(item.title));
    return list
      .slice(0, 40)
      .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));
  }, [index, term]);

  useEffect(() => setCursor(0), [term]);

  function onListKey(event: React.KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setCursor((value) => Math.min(value + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setCursor((value) => Math.max(value - 1, 0));
    }
  }

  useEffect(() => {
    dialog.current?.querySelector(`[data-index="${cursor}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  let lastGroup = '';
  return (
    <header className={styles.header}>
      <div className={`${styles.bar} ${overDark && !menu ? 'tone-dark' : ''}`}>
        <Link href="/" className={`wordmark ${styles.logo}`} aria-label="Valorix home">
          Valorix
        </Link>
        <div className={`glass glass-bar ${styles.pill}`}>
          <nav className={styles.nav} data-lens="menu" aria-label="Primary navigation">
            {links.slice(1).map(([label, href]) => (
              <Link key={href} href={href} aria-current={active === href ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className={`glass glass-bar ${styles.actions}`}>
          <button type="button" className={`gel ${styles.tool}`} onClick={openSearch} aria-label="Search Valorix" title="Search (⌘ K)">
            <SearchIcon />
          </button>
          <ThemeButton className={`gel ${styles.tool}`} />
          {authReady && session ? (
            <Link className={`gel ${styles.tool}`} href="/account" aria-label={`Your account, ${player}`} aria-current={path === '/account' ? 'page' : undefined}>
              <span className={styles.avatar} aria-hidden="true">{player.slice(0, 1).toUpperCase()}</span>
            </Link>
          ) : (
            <Link className={`gel ${styles.tool} ${styles.sign}`} href={AUTH_PAGES.includes(path) ? '/login' : `/login?next=${encodeURIComponent(path || '/')}`} aria-label="Sign in">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="8" r="3.8" />
                <path d="M4.5 20.2c1.3-3.8 4.2-5.6 7.5-5.6s6.2 1.8 7.5 5.6" />
              </svg>
              <span>Sign in</span>
            </Link>
          )}
          <button
            ref={menuButton}
            type="button"
            className={`gel ${styles.tool} ${styles.menu}`}
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-controls="mobile-sheet"
            aria-label={menu ? 'Close menu' : 'Open menu'}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" aria-hidden="true">
              <path d="M4 9h16" />
              <path d="M4 15h16" />
            </svg>
          </button>
        </div>
      </div>
      <nav id="mobile-sheet" className={`glass glass-thick ${styles.sheet}`} data-open={menu} aria-label="Mobile navigation" aria-hidden={!menu}>
        {links.map(([label, href, hint]) => (
          <Link key={href} href={href} tabIndex={menu ? 0 : -1} aria-current={active === href ? 'page' : undefined}>
            {label}
            <small>{hint}</small>
          </Link>
        ))}
        <Link href="/performance" tabIndex={menu ? 0 : -1} aria-current={path === '/performance' ? 'page' : undefined}>
          My stats
          <small>Match log</small>
        </Link>
        <Link href="/upcoming" tabIndex={menu ? 0 : -1} aria-current={path === '/upcoming' ? 'page' : undefined}>
          Upcoming
          <small>What&apos;s next</small>
        </Link>
        <Link href={session ? '/account' : '/login'} tabIndex={menu ? 0 : -1} aria-current={path === '/account' || path === '/login' ? 'page' : undefined}>
          {session ? 'Account' : 'Sign in'}
          <small>{session ? player : 'Sync your stats'}</small>
        </Link>
        <div className={styles.sheetTheme}>
          <ThemeChoice tabIndex={menu ? 0 : -1} />
        </div>
      </nav>
      <dialog
        ref={dialog}
        className={`glass glass-thick ${styles.dialog}`}
        aria-label="Search Valorix"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const pick = results[cursor];
            if (pick) {
              dialog.current?.close();
              router.push(pick.href);
            }
          }}
        >
          <SearchIcon />
          <input
            type="search"
            aria-label="Search agents, maps, weapons and collections"
            placeholder="Search agents, maps, weapons…"
            value={query}
            ref={input}
            onKeyDown={onListKey}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className={styles.esc} onClick={() => dialog.current?.close()}>
            Close
          </button>
        </form>
        <div className={styles.results} role="listbox" aria-label="Results">
          {results.map((item, position) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <div key={item.href}>
                {header && <div className={styles.group}>{header}</div>}
                <Link
                  href={item.href}
                  prefetch={false}
                  data-index={position}
                  data-active={position === cursor}
                  role="option"
                  aria-selected={position === cursor}
                  onMouseEnter={() => setCursor(position)}
                  onClick={() => dialog.current?.close()}
                >
                  {item.title}
                  <small>{item.group === 'collections' ? 'Collection' : item.group.slice(0, -1)}</small>
                </Link>
              </div>
            );
          })}
          {status === 'loading' && !results.length && <p role="status">Loading game data…</p>}
          {status === 'partial' && <p role="status">Some game data is unavailable right now.</p>}
          {status === 'ready' && term && !results.length && (
            <p role="status">No matches for “{query}”. Try an agent, map or weapon.</p>
          )}
        </div>
        <div className={styles.hint} aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd>Navigate</span>
          <span><kbd>↵</kbd>Open</span>
          <span><kbd>/</kbd>Search anywhere</span>
        </div>
      </dialog>
    </header>
  );
}
