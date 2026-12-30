import { agentArt, cleanAgents, type Agent, type GameMap } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

/** Pictures for the match log and account pages, looked up by the names people log. */
export interface MatchArt {
  agents: Record<string, { portrait: string; icon: string }>;
  maps: Record<string, string>;
}

export async function loadMatchArt(): Promise<MatchArt> {
  const [agents, maps] = await Promise.allSettled([
    listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
    listValorantCatalog<GameMap>('maps'),
  ]);
  const art: MatchArt = { agents: {}, maps: {} };
  if (agents.status === 'fulfilled')
    for (const agent of cleanAgents(agents.value.data)) art.agents[agent.displayName.toLowerCase()] = { portrait: agentArt(agent), icon: agent.displayIcon };
  if (maps.status === 'fulfilled') for (const map of maps.value.data) if (map.splash) art.maps[map.displayName.toLowerCase()] ??= map.splash;
  return art;
}
