/**
 * Valorix — Application Constants
 *
 * Centralized configuration values used across the application.
 * All environment-dependent values should use process.env here.
 */

// ── Site Metadata ─────────────────────────────────────

export const SITE_NAME = 'Valorix';

export const SITE_DESCRIPTION =
  'Your premium VALORANT companion — track your matches, stats, and progress with a beautiful, blazing-fast experience.';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://valorix.gg';

// ── External Services (future) ────────────────────────

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

// ── Vision Page — Roadmap ─────────────────────────────

export interface RoadmapFeature {
  title: string;
  description: string;
}

/** Committed for the first release. */
export const MVP_FEATURES: RoadmapFeature[] = [
  { title: 'Player Profile', description: 'Rank, agent pool, and play patterns in one view.' },
  { title: 'Match History', description: 'Every game, searchable, with the details that matter.' },
  {
    title: 'Performance Analytics',
    description: 'Combat and utility stats broken down by map and role.',
  },
  { title: 'Insights', description: 'Patterns in your play that are hard to see from inside a match.' },
  { title: 'Progress Tracking', description: 'Rank and stat trends across weeks and seasons.' },
  { title: 'Dashboard', description: 'Everything above, in one place, at a glance.' },
  { title: 'Authentication', description: 'Sign in once, securely, and stay signed in.' },
];

/** Exploratory — direction, not a promise. Explored after Riot production approval. */
export const FUTURE_FEATURES: RoadmapFeature[] = [
  { title: 'AI Coaching', description: 'Personalized feedback generated from your own match data.' },
  { title: 'Advanced Analytics', description: 'Deeper statistical models, still in research.' },
];

// ── Vision Page — Spacing Rhythm ──────────────────────

/**
 * Canonical vertical/gap rhythm for the /vision page, documented here as the
 * single source of truth for the three values in play. Tailwind's class
 * scanner only recognises literal utility strings written in source — a
 * class built from an interpolated JS value (`` `py-[${SECTION_GAP}]` ``)
 * would not be picked up by the build. These three values are chosen to
 * land exactly on Tailwind's built-in 4px scale, so the constant and the
 * class used at each call site always agree:
 *   SECTION_GAP (64px)     → py-16   — every top-level <Section>
 *   CARD_GAP (32px)        → gap-8   — the "Coming later" card grid
 *   CONTENT_PADDING (24px) → p-6     — GlassCard's own padding
 */
export const SECTION_GAP = '64px';
export const CARD_GAP = '32px';
export const CONTENT_PADDING = '24px';
