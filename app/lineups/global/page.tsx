import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { GlobalLineups, type GlobalAgent } from '@/components/lineups/GlobalLineups';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import { MAP_POOL, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { MAP_NAMES } from '@/lib/roster';
import { art } from '@/lib/art';
import { listValorantCatalog } from '@/services/valorant';

export const metadata: Metadata = {
  alternates: { canonical: '/lineups/global' },
  title: 'Global lineups',
  description: 'Browse VALORANT lineups shared by players. Filter by map and agent.',
};

export default async function GlobalLineupsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  let agents: GlobalAgent[] = [];
  try {
    agents = cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data).map((agent) => ({
      uuid: agent.uuid,
      name: agent.displayName,
      icon: art(agent.displayIcon, 160),
      color: roleColor(agent.role?.displayName),
    }));
  } catch {
    agents = [];
  }
  const maps = [...new Set([...MAP_POOL, ...MAP_NAMES])].sort((a, b) => a.localeCompare(b));
  return (
    <CatalogFrame>
      <PageHeader eyebrow="Shared by players" title="Global lineups" text="Lineups other players chose to share. Pick a map and an agent to find one fast." />
      <LineupTabs active="global" />
      <GlobalLineups agents={agents} maps={maps} initialAgent={typeof params.agent === 'string' ? params.agent : ''} initialMap={typeof params.map === 'string' ? params.map : ''} />
    </CatalogFrame>
  );
}
