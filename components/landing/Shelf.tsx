'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './landing.module.css';

/** A row that scrolls sideways past the edge of the page, with two glass buttons for people without a trackpad. */
export function Shelf({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const check = () => setEnds({ start: list.scrollLeft < 8, end: list.scrollLeft + list.clientWidth > list.scrollWidth - 8 });
    check();
    list.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      list.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);
  const go = (way: 1 | -1) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.72, behavior: 'smooth' });
  return (
    <>
      <ul ref={row} className={`no-scrollbar ${styles.shelf}`} aria-label={label} tabIndex={0}>
        {children}
      </ul>
      <div className={`wrap ${styles.arrows}`}>
        {([-1, 1] as const).map((way) => (
          <button key={way} type="button" className="glass gel orb" disabled={way < 0 ? ends.start : ends.end} onClick={() => go(way)} aria-label={way < 0 ? `Previous ${label.toLowerCase()}` : `More ${label.toLowerCase()}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={way < 0 ? 'm14.5 5-7 7 7 7' : 'm9.5 5 7 7-7 7'} />
            </svg>
          </button>
        ))}
      </div>
    </>
  );
}
