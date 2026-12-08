export const SITE_NAME = 'Valorix';

export const SITE_DESCRIPTION =
  'Your premium VALORANT companion — track your matches, stats, and progress with a beautiful, blazing-fast experience.';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://valorix.gg';

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export interface RoadmapFeature {
  title: string;
  description: string;
}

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

export const FUTURE_FEATURES: RoadmapFeature[] = [
  { title: 'AI Coaching', description: 'Personalized feedback generated from your own match data.' },
  { title: 'Advanced Analytics', description: 'Deeper statistical models, still in research.' },
];

export const SECTION_GAP = '64px';
export const CARD_GAP = '32px';
export const CONTENT_PADDING = '24px';
