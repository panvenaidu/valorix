/**
 * Valorix — Preview Accent Mapping
 *
 * Maps the small `Accent` set used by the product mockups onto existing
 * design tokens. No new colours are introduced: brand red carries the
 * emphasis, and the remaining accents reuse the status/text tokens so the
 * mockups stay inside the established system.
 */

import type { Accent } from '@/lib/preview-data';

/** Solid colour, for text, strokes and chart series. */
export const ACCENT_COLOR: Record<Accent, string> = {
  brand: 'var(--color-brand)',
  amber: 'var(--color-warning)',
  emerald: 'var(--color-success)',
  slate: 'var(--color-text-tertiary)',
};

/**
 * Translucent fill for tiles and bar segments. `color-mix` keeps these
 * derived from the same token rather than hard-coding a second hex value.
 */
export function accentSurface(accent: Accent, percent = 16): string {
  return `color-mix(in srgb, ${ACCENT_COLOR[accent]} ${percent}%, transparent)`;
}
