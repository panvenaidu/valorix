'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { Backdrop as Running } from '@/lib/backdrop';

/** The living background behind every page. It loads once the page itself is ready, so it never slows one down. */
export function Backdrop() {
  const path = usePathname();
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<Running | null>(null);
  const current = useRef(path);

  useEffect(() => {
    let gone = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const load = () =>
      void import('@/lib/backdrop')
        .then(({ startBackdrop }) => {
          if (gone || !canvas.current) return;
          running.current = startBackdrop(canvas.current, still);
          running.current.show(current.current);
        })
        // Leaving mid-load or going offline stops it. The page is fine on its plain colour.
        .catch(() => {});
    const idle = 'requestIdleCallback' in window;
    const ticket = idle ? window.requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 200);
    return () => {
      gone = true;
      if (idle) window.cancelIdleCallback(ticket as number);
      else clearTimeout(ticket);
      running.current?.stop();
      running.current = null;
    };
  }, []);

  useEffect(() => {
    current.current = path;
    if (!running.current || !canvas.current) return;
    delete canvas.current.dataset.on;
    const timer = setTimeout(() => running.current?.show(path), 140);
    return () => clearTimeout(timer);
  }, [path]);

  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />;
}
