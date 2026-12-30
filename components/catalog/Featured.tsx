import type { Metadata } from 'next';
import { CatalogFrame } from './CatalogFrame';
import { PageHeader } from './PageHeader';
import { CeremoniesView, ContractsView, GameModesView } from './Special';
import { AgentsBrowser, type AgentCard } from '@/components/agents/AgentsBrowser';
import { MapsBrowser } from '@/components/maps/MapsBrowser';
import { WeaponsBrowser } from '@/components/weapons/WeaponsBrowser';
import { agentArt, agentGradient, cleanAgents, isStandardMap, type Agent, type GameMap, type Weapon } from '@/lib/game';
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
            eyebrow="The roster"
            title="Agents"
            text="Every playable agent, sorted by role. Pick one to see their kit, role and story."
            aside={<Stat value={cards.length} label="Agents" />}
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
            eyebrow="Battlegrounds"
            title="Maps"
            text="Every competitive map with its layout, spike sites and full callout list."
            aside={<Stat value={standard} label="Competitive maps" />}
          />
          <MapsBrowser maps={response.data} />
        </CatalogFrame>
      );
    }
    if (category === 'ceremonies') {
      const response = await listValorantCatalog<Record<string, unknown>>('ceremonies');
      return (
        <CatalogFrame>
          <PageHeader eyebrow="End of round" title="Ceremonies" text="The banners the game shows after a big play, what each one means, and an example." />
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
          <PageHeader eyebrow="Agent gear" title="Contracts" text="Every agent's gear, sorted by role, plus battle passes and event passes." />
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
          <PageHeader eyebrow="Play" title="Game modes" text="Every way to play, from ranked to quick fun modes." />
          <GameModesView modes={modes.data} splash={splash} />
        </CatalogFrame>
      );
    }
    if (category === 'weapons') {
      const response = await listValorantCatalog<Weapon>('weapons');
      const weapons: Weapon[] = response.data.map((weapon) => ({ ...weapon, skins: (weapon.skins ?? []).map((skin) => ({ uuid: skin.uuid, displayName: skin.displayName })) }));
      return (
        <CatalogFrame>
          <PageHeader
            eyebrow="Arsenal"
            title="Weapons"
            text="Every gun in the buy menu with cost, fire rate, magazine and headshot damage. Open one for full stats and skins."
            aside={
              <div className="flex flex-wrap gap-3">
                <Stat value={weapons.length} label="Weapons" />
                <Stat value={response.data.reduce((sum, weapon) => sum + (weapon.skins?.length ?? 0), 0)} label="Skins" />
              </div>
            }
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

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="panel min-w-36 px-6 py-5">
      <b className="display block text-6xl text-[#f3f1ec]">{value.toLocaleString()}</b>
      <span className="mt-2 block text-[11px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">{label}</span>
    </div>
  );
}
