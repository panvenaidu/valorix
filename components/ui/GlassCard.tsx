'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useRef, type MouseEvent } from 'react';
import { cn } from '@/utils/cn';

interface GlassCardProps {
  title: string;
  description: string;

  tier?: 'primary' | 'muted';

  locked?: boolean;
  className?: string;
}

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
            className="text-ink-3 absolute top-6 left-6 z-[4] text-xs font-semibold tracking-wide"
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
            isPrimary ? 'text-ink' : 'text-ink-2',
          )}
        >
          {title}
        </h3>
        <p className="text-ink-2 mt-2 text-sm leading-relaxed">{description}</p>
      </div>
    </motion.div>
  );
}

/**
 * Padlock glyph for locked cards. The default color-mix(in srgb, var(--brand) 40%, transparent) and its
 * hover-brightened color-mix(in srgb, var(--brand) 60%, transparent) come from `opacity`, not a color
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
