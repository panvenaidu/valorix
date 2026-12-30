'use client';

import { useEffect } from 'react';

/** Brings the glass to life once the page is ready. Without it everything still looks and works as glass. */
export function Glass() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    const load = () =>
      void import('@/lib/glass')
        .then(({ startGlass }) => {
          if (!gone) stop = startGlass(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        })
        .catch(() => {});
    const idle = 'requestIdleCallback' in window;
    const ticket = idle ? window.requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 150);
    return () => {
      gone = true;
      if (idle) window.cancelIdleCallback(ticket as number);
      else clearTimeout(ticket);
      stop?.();
    };
  }, []);
  return null;
}
