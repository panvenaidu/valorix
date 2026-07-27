'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useRef, type MouseEvent } from 'react';
import { cn } from '@/utils/cn';

interface GlassCardProps {
  title: string;
  description: string;
  /** 'primary' cards are in-focus; 'muted' cards sit dimmer, for exploratory work. */
  tier?: 'primary' | 'muted';
  /**
   * Marks a feature as not yet available: full-opacity glass (regardless of
   * `tier`) with a "Coming Soon" badge and a lock glyph, rather than a
   * dimmed card. Signals "not yet" without looking unfinished.
   */
  locked?: boolean;
  className?: string;
}

/**
 * Liquid glass surface. The layered look lives in `.liquid-glass` and its
 * `.lg-*` layers in globals.css; this component adds the cursor tracking and
 * the hover lift.
 */
export function GlassCard({
  title,
  description,
  tier = 'primary',
  locked = false,
  className,
}: GlassCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const isPrimary = locked || tier === 'primary';

  /*
   * Written straight onto the element rather than through state — a mousemove
   * should move the glow, not re-render the card.
   */
  const handleMouseMove = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    element.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
    element.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
  }, []);

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={cn('liquid-glass p-6', !isPrimary && 'opacity-80', className)}
      whileHover={reduceMotion ? undefined : { scale: 1.01, y: -2 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
    >
      <span className="lg-fill" aria-hidden="true" />
      <span className="lg-glow" aria-hidden="true" />
      <span className="lg-edge" aria-hidden="true" />
      <span className="lg-edge lg-edge--bright" aria-hidden="true" />

      {locked ? (
        <>
          <span
            className="text-text-tertiary absolute top-6 left-6 z-[4] text-xs font-semibold tracking-wide"
            aria-hidden="true"
          >
            Coming Soon
          </span>
          <LockGlyph className="absolute top-6 right-6 z-[4] size-4 text-brand" />
        </>
      ) : null}

      <div className={cn('lg-content', locked && 'pt-5')}>
        <h3
          className={cn(
            'text-base font-semibold',
            isPrimary ? 'text-text-primary' : 'text-text-secondary',
          )}
        >
          {title}
        </h3>
        <p className="text-text-secondary mt-2 text-sm leading-relaxed">{description}</p>
      </div>
    </motion.div>
  );
}

/**
 * Padlock glyph for locked cards. The default rgba(255,70,85,0.4) and its
 * hover-brightened rgba(255,70,85,0.6) come from `opacity`, not a color
 * change, so the transition stays inside the transform/opacity-only rule
 * the rest of the glass system uses. `.liquid-glass:hover` toggles it —
 * see `.lg-lock-icon` in globals.css.
 */
function LockGlyph({ className }: { className?: string }) {
  return (
    <span
      className={cn('lg-lock-icon block opacity-40 transition-opacity duration-200 ease-out', className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 16 16"
        className="h-full w-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        <rect x="3.5" y="7" width="9" height="6" rx="1.5" />
        <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
      </svg>
    </span>
  );
}
