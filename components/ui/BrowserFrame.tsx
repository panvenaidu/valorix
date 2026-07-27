'use client';

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { REVEAL_EASE, REVEAL_VIEWPORT } from '@/components/ui/RevealOnScroll';
import { cn } from '@/utils/cn';

interface BrowserFrameProps {
  children: ReactNode;
  /**
   * Description of the screen for assistive technology. The frame is exposed
   * as a single image so the placeholder data inside is not read out row by row.
   */
  label: string;
  /** 'browser' adds window chrome and an address bar; 'panel' is a titled card. */
  chrome?: 'browser' | 'panel';
  /** Address-bar text, or the panel's title. */
  title?: string;
  className?: string;
  bodyClassName?: string;
}

const MAX_ROTATE_X = 3;
const MAX_ROTATE_Y = 4;
const TILT_SPRING = { stiffness: 150, damping: 15 };

/** Tilt is a pointer affordance — touch devices get none of it. */
const POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Window chrome around a product mockup. Used for both the flagship dashboard
 * (browser chrome) and the smaller feature panels (panel chrome).
 *
 * Reveals with a small scale-up as it enters view, then tilts subtly toward
 * the cursor while the pointer is inside it.
 */
export function BrowserFrame({
  children,
  label,
  chrome = 'browser',
  title,
  className,
  bodyClassName,
}: BrowserFrameProps) {
  const reduceMotion = useReducedMotion();
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(POINTER_QUERY);
    const sync = () => setCanTilt(query.matches);

    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Normalised cursor position within the frame, -0.5 → 0.5 on each axis.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, TILT_SPRING);
  const springY = useSpring(pointerY, TILT_SPRING);

  // Pointer above centre tips the frame back, so the sign is inverted on X.
  const rotateX = useTransform(springY, [-0.5, 0.5], [MAX_ROTATE_X, -MAX_ROTATE_X]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-MAX_ROTATE_Y, MAX_ROTATE_Y]);

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
      pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
    },
    [pointerX, pointerY],
  );

  const handleMouseLeave = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  const tiltEnabled = canTilt && !reduceMotion;

  return (
    <motion.div
      className="max-w-full [perspective:1200px]"
      initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: reduceMotion ? 0 : 0.6, ease: REVEAL_EASE }}
    >
      <motion.div
        role="img"
        aria-label={label}
        onMouseMove={tiltEnabled ? handleMouseMove : undefined}
        onMouseLeave={tiltEnabled ? handleMouseLeave : undefined}
        style={tiltEnabled ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        className={cn(
          'border-border bg-bg-secondary max-w-full overflow-hidden rounded-xl border shadow-[0_8px_32px_rgba(0,0,0,0.5)]',
          className,
        )}
      >
        {chrome === 'browser' ? (
          <div className="border-border bg-bg-tertiary/40 flex h-8 items-center gap-2 border-b px-3 sm:h-10 sm:gap-3 sm:px-4">
            <div className="flex shrink-0 gap-1 sm:gap-1.5" aria-hidden="true">
              <span className="size-2 rounded-full bg-white/12 sm:size-2.5" />
              <span className="size-2 rounded-full bg-white/12 sm:size-2.5" />
              <span className="size-2 rounded-full bg-white/12 sm:size-2.5" />
            </div>
            <div className="bg-bg-primary/60 text-text-tertiary mx-auto w-full max-w-[220px] truncate rounded-md px-2 py-1 text-center text-[9px] sm:px-3 sm:text-[10px]">
              {title ?? 'valorix.gg'}
            </div>
            <div className="w-8 shrink-0 sm:w-[42px]" aria-hidden="true" />
          </div>
        ) : (
          <div className="border-border bg-bg-tertiary/40 flex h-9 items-center justify-between border-b px-3 sm:h-10 sm:px-4">
            <div className="flex items-center gap-2">
              <span className="bg-brand size-1.5 rounded-full" aria-hidden="true" />
              <span className="text-text-secondary text-xs font-medium">{title}</span>
            </div>
            <div className="flex gap-1" aria-hidden="true">
              <span className="bg-text-tertiary/40 size-1 rounded-full" />
              <span className="bg-text-tertiary/40 size-1 rounded-full" />
              <span className="bg-text-tertiary/40 size-1 rounded-full" />
            </div>
          </div>
        )}

        <div className={cn('bg-bg-primary/40', bodyClassName)}>{children}</div>
      </motion.div>
    </motion.div>
  );
}
