import type { Metadata } from 'next';
import { CatalogFrame } from './CatalogFrame';
import { PageHeader } from './PageHeader';
import { CeremoniesView, ContractsView, GameModesView } from './Special';
import { AgentsBrowser, type AgentCard } from '@/components/agents/AgentsBrowser';
import { MapsBrowser } from '@/components/maps/MapsBrowser';
import { WeaponsBrowser, type WeaponCard } from '@/components/weapons/WeaponsBrowser';
import { agentArt, agentGradient, cleanAgents, isStandardMap, type Agent, type GameMap } from '@/lib/game';
import { getEndpointById } from '@/lib/valorant-catalog';
import { listValorantCatalog } from '@/services/valorant';

/** Collections with a page of their own under app/catalog, made ahead of time so they open at once. */
export const FEATURED = ['agents', 'maps', 'weapons', 'ceremonies', 'contracts', 'gamemodes'] as const;
type Featured = (typeof FEATURED)[number];

export function featuredMetadata(category: Featured): Metadata {
  const title = getEndpointById(category)?.label ?? category;
  return {
    title: `${title} catalog`,
    description: `Browse the ${title} VALORANT API catalog.`,
    alternates: { canonical: `/catalog/${category}` },
  };
}

export async function FeaturedPage({ category }: { category: Featured }) {
  const page = await renderFeatured(category);
  // Failing here keeps the last good copy of the page online.
  if (!page) throw new Error(`Could not load ${category}`);
  return page;
}

/** The designed version of a collection page. Null when the game data could not be loaded. */
export async function renderFeatured(category: string, role?: string) {
  try {
    if (category === 'agents') {
      const response = await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } });
      const agents = cleanAgents(response.data);
      const cards: AgentCard[] = agents.map((agent) => ({
        uuid: agent.uuid,
        name: agent.displayName,
        role: agent.role?.displayName ?? 'Agent',
        roleIcon: agent.role?.displayIcon,
        portrait: agentArt(agent),
        background: agent.background,
        gradient: agentGradient(agent),
      }));
      return (
        <CatalogFrame>
          <PageHeader
            title="Agents"
            text={`${cards.length} agents in four roles. Pick one to see their kit, role and story.`}
          />
          <AgentsBrowser agents={cards} initialRole={role} />
        </CatalogFrame>
      );
    }
    if (category === 'maps') {
      const response = await listValorantCatalog<GameMap>('maps');
      const standard = response.data.filter(isStandardMap).length;
      return (
        <CatalogFrame>
          <PageHeader
            title="Maps"
            text={`${standard} competitive maps, each with its layout, spike sites and full callout list.`}
          />
          <MapsBrowser maps={response.data} />
        </CatalogFrame>
      );
    }
    if (category === 'ceremonies') {
      const response = await listValorantCatalog<Record<string, unknown>>('ceremonies');
      return (
        <CatalogFrame>
          <PageHeader title="Ceremonies" text="The banners the game shows after a big play, what each one means, and an example." />
          <CeremoniesView items={response.data} />
        </CatalogFrame>
      );
    }
    if (category === 'contracts') {
      const [contracts, agents] = await Promise.all([
        listValorantCatalog<Record<string, unknown>>('contracts'),
        listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
      ]);
      return (
        <CatalogFrame>
          <PageHeader title="Contracts" text="Every agent's gear, sorted by role, plus battle passes and event passes." />
          <ContractsView contracts={contracts.data} agents={cleanAgents(agents.data)} />
        </CatalogFrame>
      );
    }
    if (category === 'gamemodes') {
      const [modes, maps] = await Promise.all([
        listValorantCatalog<Record<string, unknown>>('gamemodes'),
        listValorantCatalog<GameMap>('maps').catch(() => ({ data: [] as GameMap[] })),
      ]);
      const pick = (name: string) => maps.data.find((map) => map.displayName === name)?.splash ?? '';
      const splash: Record<string, string> = {
        standard: pick('Ascent'), competitive: pick('Haven'), unrated: pick('Bind'), swiftplay: pick('Lotus'),
        'spike rush': pick('Split'), deathmatch: pick('Breeze'), escalation: pick('Icebox'), 'team deathmatch': pick('Sunset'),
        replication: pick('Pearl'), premier: pick('Abyss'), 'snowball fight': pick('Icebox'),
      };
      return (
        <CatalogFrame>
          <PageHeader title="Game modes" text="Every way to play, from ranked to quick fun modes." />
          <GameModesView modes={modes.data} splash={splash} />
        </CatalogFrame>
      );
    }
    if (category === 'weapons') {
      const response = await listValorantCatalog<WeaponCard>('weapons');
      const weapons: WeaponCard[] = response.data.map((weapon) => ({ ...weapon, skins: (weapon.skins ?? []).map((skin) => ({ uuid: skin.uuid, displayName: skin.displayName })) }));
      const skins = response.data.reduce((sum, weapon) => sum + (weapon.skins?.length ?? 0), 0);
      return (
        <CatalogFrame>
          <PageHeader
            title="Weapons"
            text={`${weapons.length} weapons and ${skins.toLocaleString('en-US')} skins. Compare cost, fire rate and damage, then open one for everything.`}
          />
          <WeaponsBrowser weapons={weapons} />
        </CatalogFrame>
      );
    }
  } catch {
    return null;
  }
  return null;
}
