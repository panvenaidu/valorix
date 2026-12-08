import type { Accent } from '@/lib/preview-data';

export const ACCENT_COLOR: Record<Accent, string> = {
  brand: 'var(--color-brand)',
  amber: 'var(--color-warning)',
  emerald: 'var(--color-success)',
  slate: 'var(--color-text-tertiary)',
};

export function accentSurface(accent: Accent, percent = 16): string {
  return `color-mix(in srgb, ${ACCENT_COLOR[accent]} ${percent}%, transparent)`;
}
