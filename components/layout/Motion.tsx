'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const REVEAL = '[data-reveal], main h2.display, main .stagger > *';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const inLineups = (path: string) => path === '/lineups' || path.startsWith('/lineups/');

/** Runs a number up to its real value. The server already printed the real value, so nothing is lost without it. */
function countUp(element: HTMLElement) {
  const text = element.firstChild;
  const target = Number(element.dataset.count);
  if (!(text instanceof Text) || !Number.isFinite(target) || target <= 0) return;
  const start = performance.now();
  const step = (now: number) => {
    const done = Math.min(1, Math.max(0, now - start) / 900);
    text.nodeValue = String(Math.round(target * (1 - (1 - done) ** 4)));
    if (done < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * One motion system for every page: things below the fold play in when they are reached, cards lean
 * toward the pointer, and moving between pages gets a loading line and a quick slash. Content is only
 * ever hidden by this script and only while it is off screen, so pages work the same without it.
 */
export function Motion() {
  const path = usePathname();
  const last = useRef(path);
  const wentBack = useRef(false);
  const [slash, setSlash] = useState(0);
  const progress = useRef<HTMLDivElement>(null);

  useEffect(() => {
    delete document.documentElement.dataset.nav;
    const from = last.current;
    last.current = path;
    // Phones animate the back swipe themselves, and lineups should feel instant.
    if (from !== path && !wentBack.current && !(inLineups(from) && inLineups(path))) setSlash((count) => count + 1);
    wentBack.current = false;
  }, [path]);

  useEffect(() => {
    if (reduced() || !('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, index) => {
            const element = entry.target as HTMLElement;
            seen.unobserve(element);
            if (element.dataset.count) return countUp(element);
            if (entry.boundingClientRect.bottom < 0) return void delete element.dataset.show;
            element.style.setProperty('--n', String(Math.min(index, 7)));
            element.dataset.show = 'in';
          });
      },
      // The area above the screen counts too, so nothing skipped by a fast scroll stays hidden.
      { rootMargin: '100000px 0px -6% 0px' },
    );
    let main: Element | null = null;
    const scan = () => {
      const current = document.querySelector('main');
      if (!current || current === main) return;
      main = current;
      const fold = window.innerHeight;
      document.querySelectorAll<HTMLElement>(`${REVEAL}, [data-count]`).forEach((element) => {
        if (element.dataset.show || element.getBoundingClientRect().top < fold) return;
        if (!element.dataset.count) element.dataset.show = 'wait';
        seen.observe(element);
      });
    };
    const frame = requestAnimationFrame(scan);
    const swaps = new MutationObserver(scan);
    swaps.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      swaps.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    const onBack = () => {
      wentBack.current = true;
    };
    const onClick = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target || link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
      wentBack.current = false;
      document.documentElement.dataset.nav = '';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete document.documentElement.dataset.nav, 8000);
    };
    window.addEventListener('popstate', onBack);
    window.addEventListener('click', onClick);

    let frame = 0;
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest?.<HTMLElement>('[data-fx]');
      if (!card || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
        card.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
      });
    };
    const tilts = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced();
    if (tilts) document.addEventListener('pointermove', onMove, { passive: true });
    const lights = window.matchMedia('(pointer: coarse)').matches && !reduced();
    let lit = new Set<HTMLElement>();
    let scrolling = 0;
    const onScroll = () => {
      if (scrolling) return;
      scrolling = requestAnimationFrame(() => {
        scrolling = 0;
        const room = document.documentElement.scrollHeight - window.innerHeight;
        progress.current?.style.setProperty('--read', room > 200 ? String(Math.min(1, window.scrollY / room)) : '0');
        if (!lights) return;
        const next = new Set<HTMLElement>();
        for (const share of window.scrollY > 40 ? [0.2, 0.5, 0.8] : []) {
          const card = document.elementFromPoint(window.innerWidth * share, window.innerHeight * 0.46)?.closest<HTMLElement>('[data-fx]');
          if (card) next.add(card);
        }
        lit.forEach((card) => !next.has(card) && delete card.dataset.lit);
        next.forEach((card) => (card.dataset.lit = ''));
        lit = next;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(scrolling);
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('click', onClick);
      document.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <>
      <div ref={progress} className="scroll-line" aria-hidden="true" />
      <div className="nav-line" aria-hidden="true" />
      {slash > 0 && (
        <div key={slash} className="page-slash" aria-hidden="true">
          <i />
          <i />
        </div>
      )}
    </>
  );
}
