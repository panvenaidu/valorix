/**
 * Valorix — Product Preview Data
 *
 * Placeholder data used to render the /vision product mockups.
 *
 * Map and agent names are the real VALORANT ones, so the screens read as the
 * product they are previewing. Everything else — player handle, ranks, scores,
 * K/D/A, win rates and observations — is invented. No Riot Games artwork,
 * portraits or other assets are referenced anywhere in this file.
 */

// ── Shared ────────────────────────────────────────────

/**
 * Restrained accent set used for agent tiles and chart series.
 * Deliberately small and low-saturation so the brand red stays dominant.
 */
export type Accent = 'brand' | 'amber' | 'emerald' | 'slate';

export interface SeriesPoint {
  /** Short axis label, e.g. a match index or a week. */
  label: string;
  value: number;
}

// ── Player ────────────────────────────────────────────

export interface PreviewPlayer {
  handle: string;
  tagline: string;
  initials: string;
  rank: string;
  rankRating: number;
  peakRank: string;
  level: number;
}

/** Invented player. */
export const PREVIEW_PLAYER: PreviewPlayer = {
  handle: 'kestrel',
  tagline: 'NA1',
  initials: 'KS',
  rank: 'Diamond II',
  rankRating: 64,
  peakRank: 'Diamond III',
  level: 187,
};

// ── Headline stats ────────────────────────────────────

export interface HeadlineStat {
  id: string;
  label: string;
  value: string;
  /** Change vs. the previous window, pre-formatted. */
  delta: string;
  trend: 'up' | 'down' | 'flat';
  /** Optional sparkline series rendered inside the stat card. */
  series?: number[];
}

export const DASHBOARD_STATS: HeadlineStat[] = [
  {
    id: 'winrate',
    label: 'Win rate',
    value: '58%',
    delta: '+6.2',
    trend: 'up',
    series: [46, 49, 47, 52, 51, 55, 54, 58],
  },
  {
    id: 'kd',
    label: 'K/D ratio',
    value: '1.34',
    delta: '+0.11',
    trend: 'up',
    series: [1.1, 1.15, 1.12, 1.2, 1.26, 1.22, 1.3, 1.34],
  },
  {
    id: 'acs',
    label: 'Avg combat score',
    value: '241',
    delta: '+14',
    trend: 'up',
    series: [208, 214, 210, 222, 231, 227, 236, 241],
  },
  {
    id: 'hs',
    label: 'Headshot %',
    value: '23.8%',
    delta: '-1.4',
    trend: 'down',
    series: [26, 25.4, 25.8, 24.9, 24.2, 24.6, 24, 23.8],
  },
];

export const PROFILE_STATS: HeadlineStat[] = [
  { id: 'matches', label: 'Matches', value: '412', delta: '+38', trend: 'up' },
  { id: 'kd', label: 'K/D', value: '1.34', delta: '+0.11', trend: 'up' },
  { id: 'winrate', label: 'Win rate', value: '58%', delta: '+6.2', trend: 'up' },
  { id: 'clutch', label: 'Clutch rate', value: '31%', delta: '+2.8', trend: 'up' },
];

// ── Agent pool ────────────────────────────────────────

export interface AgentPoolEntry {
  name: string;
  initials: string;
  role: string;
  matches: number;
  winRate: number;
  kd: number;
  accent: Accent;
}

/** Real agent names with their real roles; the figures beside them are invented. */
export const AGENT_POOL: AgentPoolEntry[] = [
  { name: 'Jett', initials: 'JT', role: 'Duelist', matches: 138, winRate: 61, kd: 1.42, accent: 'brand' },
  { name: 'Sova', initials: 'SV', role: 'Initiator', matches: 96, winRate: 57, kd: 1.28, accent: 'amber' },
  { name: 'Killjoy', initials: 'KJ', role: 'Sentinel', matches: 74, winRate: 54, kd: 1.19, accent: 'emerald' },
  { name: 'Omen', initials: 'OM', role: 'Controller', matches: 52, winRate: 49, kd: 1.06, accent: 'slate' },
];

// ── Match history ─────────────────────────────────────

export interface MatchRecord {
  id: string;
  result: 'win' | 'loss';
  map: string;
  agent: string;
  agentInitials: string;
  accent: Accent;
  roundsWon: number;
  roundsLost: number;
  kills: number;
  deaths: number;
  assists: number;
  combatScore: number;
  playedAgo: string;
}

/** Real maps and agents; every result and figure is invented. */
export const MATCH_HISTORY: MatchRecord[] = [
  {
    id: 'm-1',
    result: 'win',
    map: 'Ascent',
    agent: 'Jett',
    agentInitials: 'JT',
    accent: 'brand',
    roundsWon: 13,
    roundsLost: 9,
    kills: 24,
    deaths: 15,
    assists: 5,
    combatScore: 287,
    playedAgo: '2h ago',
  },
  {
    id: 'm-2',
    result: 'win',
    map: 'Lotus',
    agent: 'Sova',
    agentInitials: 'SV',
    accent: 'amber',
    roundsWon: 13,
    roundsLost: 11,
    kills: 19,
    deaths: 17,
    assists: 9,
    combatScore: 244,
    playedAgo: '3h ago',
  },
  {
    id: 'm-3',
    result: 'loss',
    map: 'Icebox',
    agent: 'Jett',
    agentInitials: 'JT',
    accent: 'brand',
    roundsWon: 8,
    roundsLost: 13,
    kills: 16,
    deaths: 19,
    assists: 3,
    combatScore: 198,
    playedAgo: '5h ago',
  },
  {
    id: 'm-4',
    result: 'win',
    map: 'Haven',
    agent: 'Killjoy',
    agentInitials: 'KJ',
    accent: 'emerald',
    roundsWon: 13,
    roundsLost: 6,
    kills: 21,
    deaths: 11,
    assists: 7,
    combatScore: 301,
    playedAgo: 'Yesterday',
  },
  {
    id: 'm-5',
    result: 'loss',
    map: 'Sunset',
    agent: 'Omen',
    agentInitials: 'OM',
    accent: 'slate',
    roundsWon: 11,
    roundsLost: 13,
    kills: 14,
    deaths: 18,
    assists: 11,
    combatScore: 187,
    playedAgo: 'Yesterday',
  },
  {
    id: 'm-6',
    result: 'win',
    map: 'Ascent',
    agent: 'Jett',
    agentInitials: 'JT',
    accent: 'brand',
    roundsWon: 13,
    roundsLost: 4,
    kills: 27,
    deaths: 10,
    assists: 4,
    combatScore: 334,
    playedAgo: '2d ago',
  },
];

// ── Analytics ─────────────────────────────────────────

/** Average combat score across the last ten matches. */
export const COMBAT_SCORE_TREND: SeriesPoint[] = [
  { label: '1', value: 198 },
  { label: '2', value: 214 },
  { label: '3', value: 187 },
  { label: '4', value: 231 },
  { label: '5', value: 244 },
  { label: '6', value: 226 },
  { label: '7', value: 258 },
  { label: '8', value: 241 },
  { label: '9', value: 287 },
  { label: '10', value: 301 },
];

export interface HitDistributionSegment {
  label: string;
  percent: number;
  accent: Accent;
}

export const HIT_DISTRIBUTION: HitDistributionSegment[] = [
  { label: 'Head', percent: 24, accent: 'brand' },
  { label: 'Body', percent: 63, accent: 'amber' },
  { label: 'Legs', percent: 13, accent: 'slate' },
];

export interface MapPerformance {
  map: string;
  winRate: number;
  matches: number;
}

/** Real maps; the win rates and sample sizes are invented. */
export const MAP_PERFORMANCE: MapPerformance[] = [
  { map: 'Ascent', winRate: 71, matches: 48 },
  { map: 'Haven', winRate: 62, matches: 39 },
  { map: 'Lotus', winRate: 55, matches: 44 },
  { map: 'Icebox', winRate: 47, matches: 31 },
  { map: 'Sunset', winRate: 38, matches: 26 },
];

// ── Insights ──────────────────────────────────────────

export interface InsightItem {
  id: string;
  kind: 'strength' | 'watch' | 'pattern';
  title: string;
  body: string;
  /** Sample size the observation is drawn from. */
  basis: string;
}

export const INSIGHTS: InsightItem[] = [
  {
    id: 'i-1',
    kind: 'strength',
    title: 'You win the opening duel more often than your rank average',
    body: 'First-blood rate of 24% against a 17% average at Diamond II. Your entries are working — the rounds you lose are usually lost after the opening.',
    basis: 'Last 40 matches',
  },
  {
    id: 'i-2',
    kind: 'watch',
    title: 'Performance drops sharply after the third match in a session',
    body: 'Combat score falls 18% on average from match four onward. Your win rate in those matches is 41% against 58% overall.',
    basis: 'Last 60 sessions',
  },
  {
    id: 'i-3',
    kind: 'pattern',
    title: 'Your eco rounds are more profitable than most',
    body: 'You convert 31% of full-save rounds into a win or a weapon steal, roughly nine points above the rank average.',
    basis: 'Last 40 matches',
  },
];

// ── Progress tracking ─────────────────────────────────

/** Rank rating across the current act. */
export const RANK_TRAJECTORY: SeriesPoint[] = [
  { label: 'Wk 1', value: 12 },
  { label: 'Wk 2', value: 28 },
  { label: 'Wk 3', value: 21 },
  { label: 'Wk 4', value: 44 },
  { label: 'Wk 5', value: 39 },
  { label: 'Wk 6', value: 58 },
  { label: 'Wk 7', value: 71 },
  { label: 'Wk 8', value: 64 },
];

export interface ProgressMilestone {
  id: string;
  label: string;
  detail: string;
  reached: boolean;
}

export const PROGRESS_MILESTONES: ProgressMilestone[] = [
  { id: 'p-1', label: 'Platinum III', detail: 'Reached in week 2', reached: true },
  { id: 'p-2', label: 'Diamond I', detail: 'Reached in week 5', reached: true },
  { id: 'p-3', label: 'Diamond II', detail: 'Current — 64 RR', reached: true },
  { id: 'p-4', label: 'Diamond III', detail: '36 RR away', reached: false },
];

// ── App navigation (mockup chrome) ────────────────────

export interface PreviewNavItem {
  id: string;
  label: string;
  /** Key into the hand-drawn glyph set. */
  glyph: 'dashboard' | 'profile' | 'matches' | 'analytics' | 'insights' | 'progress' | 'settings';
}

export const PREVIEW_NAV: PreviewNavItem[] = [
  { id: 'dashboard', label: 'Dashboard', glyph: 'dashboard' },
  { id: 'profile', label: 'Profile', glyph: 'profile' },
  { id: 'matches', label: 'Matches', glyph: 'matches' },
  { id: 'analytics', label: 'Analytics', glyph: 'analytics' },
  { id: 'insights', label: 'Insights', glyph: 'insights' },
  { id: 'progress', label: 'Progress', glyph: 'progress' },
];
