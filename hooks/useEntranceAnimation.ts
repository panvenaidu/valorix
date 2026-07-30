'use client';

import { useEffect, useRef } from 'react';
import anime from 'animejs';

type EntranceVariant = 'fade' | 'scale';

interface EntranceAnimationOptions {
  variant: EntranceVariant;
  duration?: number;
  delay?: number;
}

/**
 * Runs a one-shot anime.js entrance animation on mount. The target element
 * is set to its hidden starting state inline (before anime runs) so there is
 * no flash of the final state before the animation kicks in.
 */
export function useEntranceAnimation<T extends HTMLElement>(options: EntranceAnimationOptions) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = options.duration ?? 1200;
    const delay = options.delay ?? 0;

    if (prefersReducedMotion) {
      element.style.opacity = '1';
      element.style.transform = 'none';
      return;
    }

    if (options.variant === 'fade') {
      element.style.opacity = '0';
      anime({
        targets: element,
        opacity: [0, 1],
        translateY: [12, 0],
        duration,
        delay,
        easing: 'easeOutQuad',
      });
    } else {
      element.style.opacity = '0';
      anime({
        targets: element,
        opacity: [0, 1],
        scale: [0.9, 1],
        duration,
        delay,
        easing: 'easeOutElastic(1, 0.7)',
      });
    }
  }, [options.variant, options.duration, options.delay]);

  return ref;
}
