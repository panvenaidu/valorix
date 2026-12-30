import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { profileIds } from '@/components/catalog/Profile';
import { LineupLibrary } from '@/components/lineups/LineupLibrary';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import styles from '@/components/lineups/lineups.module.css';
import { agentGradient, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { lineupMaps } from '@/lib/lineup-maps';
import { art } from '@/lib/art';
import { listValorantCatalog } from '@/services/valorant';

export const revalidate = 21600;

export async function generateStaticParams() {
  return (await profileIds('agents')).map(({ id }) => ({ agent: id }));
}

async function findAgent(id: string) {
  try {
    const agents = cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data);
    return agents.find((agent) => agent.uuid === id) ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ agent: string }> }): Promise<Metadata> {
  const id = (await params).agent;
  const agent = await findAgent(id);
  return {
    title: agent ? `${agent.displayName} lineups` : 'Lineups',
    description: agent ? `Save and find ${agent.displayName} lineups for every VALORANT map: short clips or step-by-step screenshots.` : undefined,
    alternates: { canonical: `/lineups/${id}` },
  };
}

export default async function AgentLineupsPage({ params }: { params: Promise<{ agent: string }> }) {
  const agent = await findAgent((await params).agent);
  if (!agent) notFound();
  const color = roleColor(agent.role?.displayName);
  const gradient = agentGradient(agent);
  return (
    <CatalogFrame>
      <header className={`rise ${styles.agentHead}`}>
        <nav aria-label="Breadcrumb" className="t-small">
          <Link href="/lineups" className="hover:text-ink hover:underline">All agents</Link>
        </nav>
        <div className={styles.agentName}>
          <span className={`tone-dark ${styles.agentFace}`} style={{ background: `linear-gradient(180deg, ${gradient[0]}, ${gradient[1]} 50%, ${gradient[2]})` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
            <img src={art(agent.displayIcon, 320)} alt="" fetchPriority="high" />
          </span>
          <div className="min-w-0">
            <h1 className="t-title break-words">{agent.displayName}</h1>
            <Link href={`/catalog/agents/${agent.uuid}`} className="more mt-1">{agent.role?.displayName ?? 'Agent'} abilities</Link>
          </div>
        </div>
        <LineupTabs active="agents" agent={agent.uuid} />
      </header>
      <LineupLibrary agent={{ uuid: agent.uuid, name: agent.displayName, icon: art(agent.displayIcon, 160), color }} maps={await lineupMaps()} />
    </CatalogFrame>
  );
}
