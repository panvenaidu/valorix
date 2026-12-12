'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavGlyph } from '@/components/ui/NavGlyph';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import styles from './catalog-frame.module.css';

const links = [
  ['Overview', '/'],
  ['Agents', '/catalog/agents'],
  ['Maps', '/catalog/maps'],
  ['Weapons', '/catalog/weapons'],
  ['Catalog', '/catalog'],
] as const;

type Result = { title: string; href: string; group: string };
const collections = VALORANT_ENDPOINTS.filter((item) => item.dataShape !== 'item').map((item) => ({
  title: item.label,
  href: '/catalog/' + item.category + (item.parent ? '?endpoint=' + item.id : ''),
  group: 'Catalog',
}));

function SearchIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </svg>
  );
}

export function CatalogNavigation() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<Result[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'partial'>('loading');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = links.find(([, href]) => path === href || path.startsWith(href + '/'))?.[1];

  const openSearch = useCallback(() => {
    setMenu(false);
    setQuery('');
    dialog.current?.showModal();
    input.current?.focus();
    if (status === 'ready') return;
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

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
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
  const results = [...collections, ...index]
    .filter((item) => item.title.toLowerCase().includes(term))
    .sort(
      (a, b) =>
        Number(b.title.toLowerCase().startsWith(term)) -
        Number(a.title.toLowerCase().startsWith(term)),
    );
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link href="/" className={styles.logo} aria-label="Valorix home">
          <svg viewBox="0 0 44 36" width="39" height="34" fill="currentColor" aria-hidden="true">
            <path d="M0 2h11l11 19L33 2h11L25 34h-6z" />
            <path d="M16 2h12l-6 11z" />
          </svg>
          VALORIX
        </Link>
        <nav
          id="primary-links"
          className={styles.nav}
          data-open={menu}
          aria-label="Primary navigation"
        >
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMenu(false)}
              aria-current={active === href ? 'page' : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <button className={styles.trigger} onClick={openSearch} aria-label="Search Valorix">
          <SearchIcon />
          <span>Search</span>
          <kbd>Ctrl K</kbd>
        </button>
        <Link
          className={styles.stats}
          href="/performance"
          aria-label="My performance"
          aria-current={path === '/performance' ? 'page' : undefined}
        >
          <NavGlyph name="analytics" className="size-4" />
          <span>My performance</span>
        </Link>
        <button
          ref={menuButton}
          className={styles.menu}
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="primary-links"
          aria-label="Toggle navigation"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d={menu ? 'M4 4l16 16M20 4 4 20' : 'M2 5h20M2 12h20M2 19h20'} />
          </svg>
        </button>
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label="Search Valorix"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              dialog.current?.querySelector('a')?.click();
            }}
          >
            <SearchIcon />
            <input
              type="search"
              aria-label="Search the game"
              placeholder="Search agents, maps, weapons and collections"
              value={query}
              ref={input}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </form>
          <div className={styles.results} key={term}>
            {results.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={() => dialog.current?.close()}
              >
                {item.title}
                <small>{item.group}</small>
              </Link>
            ))}
            {status === 'loading' && <p role="status">Loading game data…</p>}
            {status === 'partial' && (
              <p role="status">Some game data is unavailable. Reopen search to try again.</p>
            )}
            {status === 'ready' && !results.length && (
              <p role="status">No matches. Try an agent, map, weapon or collection.</p>
            )}
          </div>
        </div>
      </dialog>
    </header>
  );
}
