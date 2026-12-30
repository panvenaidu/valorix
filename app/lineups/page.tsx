import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { AgentFace } from '@/components/ui/AgentFace';
import { QuickLink } from '@/components/ui/QuickLink';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import { YourAgents } from '@/components/lineups/YourAgents';
import styles from '@/components/lineups/picker.module.css';
import { ROLES, agentLook, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

export const metadata: Metadata = {
  alternates: { canonical: '/lineups' },
  title: 'Lineups',
  description: 'Save, sort and find your own VALORANT lineups for every agent: short clips or step-by-step screenshots.',
};
export const revalidate = 21600;

export default async function LineupsPage() {
  let agents: Agent[] = [];
  try {
    agents = cleanAgents((await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } })).data);
  } catch {
    agents = [];
  }
  const groups = ROLES.map((role) => ({ role, list: agents.filter((agent) => agent.role?.displayName === role) })).filter((group) => group.list.length);
  return (
    <CatalogFrame>
      <PageHeader title="Lineups" text="Pick an agent. Save a clip or a few screenshots. Find it again mid-round." />
      <LineupTabs active="agents" className="mb-12" />
      {agents.length === 0 ? (
        <p className="card card-pad t-body text-center">Agent data is not available right now. Try again in a moment.</p>
      ) : (
        <div className={styles.groups}>
          <YourAgents agents={agents.map((agent) => ({ uuid: agent.uuid, ...agentLook(agent) }))} />
          {groups.map(({ role, list }, row) => (
            <section key={role} aria-labelledby={`role-${role}`}>
              <h2 id={`role-${role}`} className={`${styles.heading} text-ink`}>
                <i style={{ background: roleColor(role) }} aria-hidden="true" />
                {role}s
              </h2>
              <ul className={styles.grid}>
                {list.map((agent, index) => (
                  <li key={agent.uuid} className="min-w-0">
                    <QuickLink href={`/lineups/${agent.uuid}`} className={styles.link}>
                      <AgentFace agent={agentLook(agent)} sizes="(max-width:640px) 30vw, (max-width:1024px) 17vw, 165px" className={styles.tile} eager={row === 0 && index < 6} />
                      <span className={`${styles.name} text-ink`}>{agent.displayName}</span>
                    </QuickLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </CatalogFrame>
  );
}
