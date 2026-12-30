'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { THEME_BAR, THEME_EVENT, THEME_KEY, type Theme } from '@/lib/theme';

const now = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
function listen(change: () => void) {
  // Another tab may change it too.
  const other = (event: StorageEvent) => {
    if (event.key === THEME_KEY) paint(event.newValue === 'light' ? 'light' : 'dark');
  };
  window.addEventListener(THEME_EVENT, change);
  window.addEventListener('storage', other);
  return () => {
    window.removeEventListener(THEME_EVENT, change);
    window.removeEventListener('storage', other);
  };
}
const useTheme = () => useSyncExternalStore<Theme>(listen, now, () => 'dark');

function paint(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Changes the theme, remembers it, and sweeps the new one in from where the person pressed. */
function choose(theme: Theme, from: HTMLElement) {
  if (theme === now()) return;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage is blocked: the theme still changes, just for this visit.
  }
  const root = document.documentElement;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(theme);
  root.style.setProperty('--tx', `${x}px`);
  root.style.setProperty('--ty', `${y}px`);
  root.style.setProperty('--tr', `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`);
  root.dataset.turning = '';
  const done = () => {
    delete root.dataset.turning;
  };
  document.startViewTransition(() => paint(theme)).finished.then(done, done);
}

/** Colours the browser's own bar on phones to match. */
export function ThemeBar() {
  const theme = useTheme();
  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.append(meta);
    }
    meta.content = THEME_BAR[theme];
  }, [theme]);
  return null;
}

function Sun() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" />
    </svg>
  );
}
function Moon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z" />
    </svg>
  );
}

/** One press in the top bar goes to the other theme. */
export function ThemeButton({ className = '' }: { className?: string }) {
  const theme = useTheme();
  const other = theme === 'dark' ? 'light' : 'dark';
  const label = other === 'dark' ? 'Switch to dark and red' : 'Switch to white and blue';
  return (
    <button type="button" className={className} aria-label={label} title={label} onClick={(event) => choose(other, event.currentTarget)}>
      {/* The page arrives knowing nothing about the visitor, so CSS shows the right icon from the first frame. */}
      <span className="theme-to-dark"><Moon /></span>
      <span className="theme-to-light"><Sun /></span>
    </button>
  );
}

/** Both themes side by side, for the phone menu and the footer. */
export function ThemeChoice({ tabIndex }: { tabIndex?: number }) {
  const theme = useTheme();
  return (
    <div className="segment theme-choice" role="group" aria-label="Theme">
      {(['dark', 'light'] as const).map((name) => (
        <button key={name} type="button" tabIndex={tabIndex} aria-pressed={theme === name} onClick={(event) => choose(name, event.currentTarget)}>
          {name === 'light' ? 'Light' : 'Dark'}
        </button>
      ))}
    </div>
  );
}
