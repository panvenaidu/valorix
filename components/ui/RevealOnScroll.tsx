'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface RevealOnScrollProps {
  children: ReactNode;
  className?: string;

  delay?: number;

  y?: number;

  x?: number;

  scale?: number;

  duration?: number;
}

export const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;

export const REVEAL_VIEWPORT = { once: true, margin: '-10%' } as const;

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
