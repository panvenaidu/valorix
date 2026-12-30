import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogFrame } from './CatalogFrame';
import { AgentProfile } from '@/components/agents/AgentProfile';
import { MapProfile } from '@/components/maps/MapProfile';
import { WeaponProfile } from '@/components/weapons/WeaponProfile';
import { cleanAgents, isStandardMap, tierMap, type Agent, type ContentTier, type GameMap, type Weapon } from '@/lib/game';
import { getEndpointById } from '@/lib/valorant-catalog';
import { getValorantCatalogDetail, listValorantCatalog, ValorantApiError } from '@/services/valorant';

/** Collections whose items have a designed page. */
const PROFILES = { agents: 'agent', maps: 'map', weapons: 'weapon' } as const;
type Profile = keyof typeof PROFILES;

export function isProfile(category: string): category is Profile {
  return Object.hasOwn(PROFILES, category);
}

export async function detailMetadata(category: string, id: string): Promise<Metadata> {
  const canonical = `/catalog/${category}/${id}`;
  if (isProfile(category)) {
    try {
      const response = await getValorantCatalogDetail<{ displayName?: string; description?: string; narrativeDescription?: string }>(PROFILES[category], id);
      const name = response.data.displayName ?? 'Record';
      return {
        title: name,
        alternates: { canonical },
        description: response.data.description ?? response.data.narrativeDescription ?? `${name} on Valorix: stats, details and more.`,
      };
    } catch {
      // fall through to the generic title
    }
  }
  return {
    title: `${getEndpointById(category)?.label ?? category} record`,
    description: `Explore an individual ${category} record from the public VALORANT catalog.`,
    alternates: { canonical },
  };
}

export async function renderProfile(category: Profile, record: unknown) {
  if (category === 'agents') {
    const agent = record as Agent;
    let prev: Agent | undefined;
    let next: Agent | undefined;
    try {
      const list = cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data);
      const at = list.findIndex((item) => item.uuid === agent.uuid);
      if (at >= 0) {
        prev = list[(at - 1 + list.length) % list.length];
        next = list[(at + 1) % list.length];
      }
    } catch {
      // navigation is optional
    }
    return (
      <CatalogFrame wide>
        <AgentProfile agent={agent} prev={prev} next={next} />
      </CatalogFrame>
    );
  }
  if (category === 'maps') {
    return (
      <CatalogFrame wide>
        <MapProfile map={record as GameMap} />
      </CatalogFrame>
    );
  }
  const tiers = await listValorantCatalog<ContentTier>('content-tiers')
    .then((result) => tierMap(result.data))
    .catch(() => tierMap(undefined));
  return (
    <CatalogFrame wide>
      <WeaponProfile weapon={record as Weapon} tiers={tiers} />
    </CatalogFrame>
  );
}

/** Ids to build ahead of time. Anything newer is made on its first visit and kept. */
export async function profileIds(category: Profile): Promise<Array<{ id: string }>> {
  try {
    if (category === 'agents') {
      return cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data).map(({ uuid }) => ({ id: uuid }));
    }
    if (category === 'maps') return (await listValorantCatalog<GameMap>('maps')).data.filter(isStandardMap).map(({ uuid }) => ({ id: uuid }));
    return (await listValorantCatalog<{ uuid: string }>('weapons')).data.map(({ uuid }) => ({ id: uuid }));
  } catch {
    return [];
  }
}

export async function ProfilePage({ category, id }: { category: Profile; id: string }) {
  let record: unknown;
  try {
    // The same language as links that carry one, so both share a cached answer.
    record = (await getValorantCatalogDetail(PROFILES[category], id, { language: 'en-US' })).data;
  } catch (error) {
    if (error instanceof ValorantApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
  return renderProfile(category, record);
}
