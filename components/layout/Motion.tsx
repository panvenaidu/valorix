'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const REVEAL = '[data-reveal], main .stagger > *';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
 * One motion system for every page: things below the fold settle in when they are reached, cards lean a
 * little toward the pointer, and anything marked data-scrub is told how far it has travelled up the
 * screen (--p, from 0 at the bottom to 1 at the top) so its CSS can move with the scroll. Content is only
 * ever hidden by this script and only while it is off screen, so pages work the same without it.
 */
export function Motion() {
  const path = usePathname();

  useEffect(() => {
    delete document.documentElement.dataset.nav;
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
    const onClick = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || link.target || link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
      document.documentElement.dataset.nav = '';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => delete document.documentElement.dataset.nav, 8000);
    };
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
        card.style.setProperty('--rx', `${(0.5 - y) * 3}deg`);
        card.style.setProperty('--ry', `${(x - 0.5) * 4}deg`);
      });
    };
    const tilts = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced();
    if (tilts) document.addEventListener('pointermove', onMove, { passive: true });
    const lights = window.matchMedia('(pointer: coarse)').matches && !reduced();
    let lit = new Set<HTMLElement>();
    /* Only what is on screen, or about to be, is measured while scrolling. */
    const near = new Set<HTMLElement>();
    const travel = () => {
      const h = window.innerHeight;
      // All the measuring first, then all the writing, so the browser lays the page out once.
      const places = [...near].map((element) => {
        const box = element.getBoundingClientRect();
        return [element, Math.min(1, Math.max(0, (h - box.top) / (h + box.height))).toFixed(4)] as const;
      });
      places.forEach(([element, p]) => element.style.setProperty('--p', p));
    };
    const close = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? near.add(entry.target as HTMLElement) : near.delete(entry.target as HTMLElement)));
        travel();
      },
      { rootMargin: '20% 0px' },
    );
    const known = new WeakSet<Element>();
    const find = () =>
      document.querySelectorAll<HTMLElement>('[data-scrub]').forEach((element) => {
        if (known.has(element)) return;
        known.add(element);
        close.observe(element);
      });
    const arrivals = new MutationObserver(find);
    if (!reduced()) {
      find();
      arrivals.observe(document.body, { childList: true, subtree: true });
    }
    let scrolling = 0;
    const onScroll = () => {
      if (scrolling) return;
      scrolling = requestAnimationFrame(() => {
        scrolling = 0;
        travel();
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
      close.disconnect();
      arrivals.disconnect();
      cancelAnimationFrame(scrolling);
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('click', onClick);
      document.removeEventListener('pointermove', onMove);
    };
  }, []);

  return <div className="nav-line" aria-hidden="true" />;
}
