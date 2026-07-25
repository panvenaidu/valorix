/**
 * Valorix — Application Constants
 *
 * Centralized configuration values used across the application.
 * All environment-dependent values should use process.env here.
 */

// ── Site Metadata ─────────────────────────────────────

export const SITE_NAME = 'Valorix';

export const SITE_DESCRIPTION =
  'Your premium VALORANT companion — track your store, matches, and stats with a beautiful, blazing-fast experience.';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://valorix.gg';

// ── External Services (future) ────────────────────────

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
