import { art } from '@/lib/art';
import { MAP_POOL, isStandardMap, type GameMap } from '@/lib/game';
import { MAP_NAMES } from '@/lib/roster';
import { listValorantCatalog } from '@/services/valorant';

/** A map a lineup can be saved to. `picture` is missing when the map list could not load. */
export type LineupMap = { name: string; picture?: string; pool: boolean };

/** Every map lineups can use, the current pool first, each with a small picture. */
export async function lineupMaps(): Promise<LineupMap[]> {
  const pictures = new Map<string, string>();
  try {
    const { data } = await listValorantCatalog<GameMap>('maps');
    for (const map of data) if (isStandardMap(map) && map.splash) pictures.set(map.displayName, art(map.splash, 480));
  } catch {
    // Names alone still work.
  }
  const rest = MAP_NAMES.filter((name) => !MAP_POOL.includes(name));
  return [...MAP_POOL, ...rest].map((name) => ({ name, picture: pictures.get(name), pool: MAP_POOL.includes(name) }));
}
