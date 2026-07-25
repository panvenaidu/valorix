/**
 * Valorix — Shared Type Definitions
 *
 * This file contains global TypeScript types and interfaces
 * used across the application. Domain-specific types should
 * be co-located with their respective features.
 */

// ── App-wide types ────────────────────────────────────

/** Standard API response wrapper for consistent error handling. */
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

/** Navigation link used in layout components. */
export interface NavLink {
  label: string;
  href: string;
  icon?: string;
}
