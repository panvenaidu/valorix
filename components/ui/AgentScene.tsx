'use client';

import { useEffect, useRef } from 'react';
import { whenSettled } from '@/lib/settled';
import styles from './agent-scene.module.css';

/**
 * An agent's own moving background, to fill the box it is put in. Only painted while it is on screen, and
 * a still picture for people who ask for less motion. Give the box a plain colour for before it arrives.
 */
export function AgentScene({ name, color, shade, className = '' }: { name: string; color: string; shade?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !('IntersectionObserver' in window)) return;
    let seen = false;
    let stop: (() => void) | null = null;
    const watch = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1]!.isIntersecting;
      if (!seen) {
        stop?.();
        stop = null;
        return;
      }
      whenSettled()
        .then(() => import('@/lib/agent-scenes'))
        .then(({ playScene }) => {
          if (seen && !stop) stop = playScene(element, { name, color, shade });
        })
        // Offline before it was ever loaded: the plain colour stays.
        .catch(() => {});
    });
    watch.observe(element);
    return () => {
      seen = false;
      watch.disconnect();
      stop?.();
    };
  }, [name, color, shade]);
  return <canvas ref={canvas} aria-hidden="true" className={`${styles.scene} ${className}`} />;
}
