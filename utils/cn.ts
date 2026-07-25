import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with conflict resolution.
 *
 * Combines `clsx` (conditional class joining) with `twMerge`
 * (intelligent Tailwind class deduplication). This is the
 * standard pattern used across modern React + Tailwind projects.
 *
 * @example
 * cn('px-4 py-2', isActive && 'bg-red-500', 'bg-blue-500')
 * // → 'px-4 py-2 bg-blue-500' (bg-red-500 is excluded if isActive is false)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
