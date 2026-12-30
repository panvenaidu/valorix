import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { TeamBuilder, type PickAgent } from '@/components/tools/TeamBuilder';
import { agentArt, agentGradient, cleanAgents, type Agent } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

export const metadata: Metadata = {
  alternates: { canonical: '/tools/team-builder' },
  title: 'Team builder',
  description: 'Build a five-agent VALORANT team comp and check its role balance.',
};
export const revalidate = 21600;

export default async function Page() {
  let agents: PickAgent[] = [];
  try {
    const response = await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } });
    agents = cleanAgents(response.data).map((agent) => ({
      uuid: agent.uuid,
      name: agent.displayName,
      role: agent.role?.displayName ?? 'Agent',
      icon: agent.displayIcon,
      portrait: agentArt(agent),
      gradient: agentGradient(agent),
    }));
  } catch {
    agents = [];
  }
  return (
    <CatalogFrame>
      <PageHeader title="Team builder" text="Pick five agents and see how well your comp covers every role. Share the link with your squad." />
      {agents.length ? (
        <TeamBuilder agents={agents} />
      ) : (
        <p className="card card-pad t-body text-center">Agent data is not available right now. Try again in a moment.</p>
      )}
    </CatalogFrame>
  );
}
