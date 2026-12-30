import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { GlobalLineups } from '@/components/lineups/GlobalLineups';
import type { LineupAgent } from '@/components/lineups/lineup';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import { cleanAgents, roleColor, type Agent } from '@/lib/game';
import { lineupMaps } from '@/lib/lineup-maps';
import { art } from '@/lib/art';
import { listValorantCatalog } from '@/services/valorant';

export const metadata: Metadata = {
  alternates: { canonical: '/lineups/global' },
  title: 'Global lineups',
  description: 'Browse VALORANT lineups shared by players. Filter by map and agent.',
};

export default async function GlobalLineupsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  let agents: LineupAgent[] = [];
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
  const maps = await lineupMaps();
  const agent = typeof params.agent === 'string' && agents.some((item) => item.uuid === params.agent) ? params.agent : undefined;
  return (
    <CatalogFrame>
      <PageHeader title="Global lineups" text="Shared by other players. Pick a map and an agent to find one fast." />
      <LineupTabs active="global" agent={agent} className="mb-8" />
      <GlobalLineups agents={agents} maps={maps} initialAgent={typeof params.agent === 'string' ? params.agent : ''} initialMap={typeof params.map === 'string' ? params.map : ''} />
    </CatalogFrame>
  );
}
