import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { QuickLink } from '@/components/ui/QuickLink';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import { YourAgents } from '@/components/lineups/YourAgents';
import styles from '@/components/lineups/picker.module.css';
import { ROLES, agentGradient, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { ICON_WIDTHS, art, artSet } from '@/lib/art';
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
          <YourAgents agents={agents.map((agent) => ({ uuid: agent.uuid, name: agent.displayName, icon: art(agent.displayIcon, 160), gradient: agentGradient(agent) }))} />
          {groups.map(({ role, list }, row) => (
            <section key={role} aria-labelledby={`role-${role}`}>
              <h2 id={`role-${role}`} className={`${styles.heading} text-ink`}>
                <i style={{ background: roleColor(role) }} aria-hidden="true" />
                {role}s
              </h2>
              <ul className={styles.grid}>
                {list.map((agent, index) => {
                  const gradient = agentGradient(agent);
                  return (
                    <li key={agent.uuid} className="min-w-0">
                      <QuickLink href={`/lineups/${agent.uuid}`} className={styles.link}>
                        <span className={`tone-dark ${styles.tile}`} style={{ background: `linear-gradient(180deg, ${gradient[0]}, ${gradient[1]} 50%, ${gradient[2]})` }}>
                          {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
                          <img {...artSet(agent.displayIcon, ICON_WIDTHS, '(max-width:640px) 30vw, (max-width:1024px) 17vw, 165px')} alt="" loading={row === 0 && index < 6 ? 'eager' : 'lazy'} />
                        </span>
                        <span className={`${styles.name} text-ink`}>{agent.displayName}</span>
                      </QuickLink>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </CatalogFrame>
  );
}
