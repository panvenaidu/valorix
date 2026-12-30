import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { profileIds } from '@/components/catalog/Profile';
import { LineupLibrary } from '@/components/lineups/LineupLibrary';
import { MAP_POOL, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { MAP_NAMES } from '@/lib/roster';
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
  return (
    <CatalogFrame>
      <header className="rise mb-8 flex items-center gap-4 sm:gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote agent icon */}
        <img src={art(agent.displayIcon, 320)} alt="" className="size-20 shrink-0 border border-white/10 object-cover sm:size-28" style={{ boxShadow: `inset 0 -3px 0 ${color}` }} />
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
            <Link href="/lineups" className="hover:text-white">Lineups</Link> <span aria-hidden="true">/</span> <span className="text-[#c7ced7]">{agent.displayName}</span>
          </nav>
          <h1 className="display mt-2 text-[clamp(48px,8vw,104px)] leading-[0.9] text-[#f3f1ec]">{agent.displayName}</h1>
          <Link href={`/catalog/agents/${agent.uuid}`} className="mt-2 inline-block text-sm font-semibold hover:underline" style={{ color }}>
            {agent.role?.displayName ?? 'Agent'} · See abilities
          </Link>
        </div>
      </header>
      <LineupLibrary agent={{ uuid: agent.uuid, name: agent.displayName, icon: art(agent.displayIcon, 160), color }} maps={[...new Set([...MAP_POOL, ...MAP_NAMES])]} />
    </CatalogFrame>
  );
}
