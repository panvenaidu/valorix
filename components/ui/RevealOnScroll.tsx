'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface RevealOnScrollProps {
  children: ReactNode;
  className?: string;
  /** Additional delay in seconds, useful for staggering siblings. */
  delay?: number;
  /** Vertical offset (px) the content rises from. */
  y?: number;
  /** Horizontal offset (px); negative enters from the left, positive from the right. */
  x?: number;
  /** Starting scale, e.g. 0.97 for something that settles into place. */
  scale?: number;
  /** Seconds. */
  duration?: number;
}

/** Shared by every reveal on the page so they read as one system. */
export const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;

/** Shared viewport rule: fire once, a little before the element is fully in. */
export const REVEAL_VIEWPORT = { once: true, margin: '-10%' } as const;

/**
 * Fades content into view the first time it enters the viewport — from a
 * vertical offset, a horizontal offset, a smaller scale, or any combination.
 * Transform and opacity only. Degrades to an instant, static reveal under
 * prefers-reduced-motion.
 */
export function RevealOnScroll({
  children,
  className,
  delay = 0,
  y = 24,
  x = 0,
  scale = 1,
  duration = 0.6,
}: RevealOnScrollProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={cn(className)}
      initial={reduceMotion ? false : { opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{
        duration: reduceMotion ? 0 : duration,
        delay: reduceMotion ? 0 : delay,
        ease: REVEAL_EASE,
      }}
    >
      {children}
    </motion.div>
  );
}
