import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/constants';
import { cleanAgents, isStandardMap, type Agent, type GameMap } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

export const revalidate = 86400;

const PAGES: Array<[string, MetadataRoute.Sitemap[number]['changeFrequency'], number]> = [
  ['/', 'weekly', 1],
  ['/lineups', 'daily', 0.9],
  ['/lineups/global', 'daily', 0.9],
  ['/catalog', 'weekly', 0.7],
  ['/tools/team-builder', 'monthly', 0.7],
  ['/performance', 'monthly', 0.6],
  ['/upcoming', 'monthly', 0.4],
  ['/privacy', 'yearly', 0.2],
  ['/terms', 'yearly', 0.2],
];

const CATEGORIES = ['agents', 'maps', 'weapons', 'bundles', 'competitive-tiers', 'player-cards', 'ceremonies', 'contracts', 'gamemodes', 'buddies', 'sprays'];

async function ids<T extends { uuid: string }>(load: () => Promise<{ data: T[] }>, keep: (item: T) => boolean = () => true) {
  try {
    return (await load()).data.filter(keep).map((item) => item.uuid);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [agents, maps, weapons] = await Promise.all([
    ids(async () => ({ data: cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data) })),
    ids(() => listValorantCatalog<GameMap>('maps'), isStandardMap),
    ids(() => listValorantCatalog<{ uuid: string }>('weapons')),
  ]);
  const entry = (path: string, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'], priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    ...PAGES.map(([path, frequency, priority]) => entry(path, frequency, priority)),
    ...CATEGORIES.map((category) => entry(`/catalog/${category}`, 'weekly', 0.6)),
    ...agents.map((id) => entry(`/catalog/agents/${id}`, 'weekly', 0.6)),
    ...agents.map((id) => entry(`/lineups/${id}`, 'daily', 0.8)),
    ...maps.map((id) => entry(`/catalog/maps/${id}`, 'weekly', 0.6)),
    ...weapons.map((id) => entry(`/catalog/weapons/${id}`, 'monthly', 0.5)),
  ];
}
