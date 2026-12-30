import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PageHeader } from '@/components/catalog/PageHeader';
import { QuickLink } from '@/components/ui/QuickLink';
import { LineupTabs } from '@/components/lineups/LineupTabs';
import { ROLES, cleanAgents, roleColor, type Agent } from '@/lib/game';
import { ICON_WIDTHS, artSet } from '@/lib/art';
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
      <PageHeader
        eyebrow="Your playbook"
        title="Lineups"
        text="Pick an agent, then save your lineups as short clips or a few screenshots. Sort them into folders, star the best ones and search them in seconds."
      />
      <LineupTabs active="agents" />
      {agents.length === 0 ? (
        <p className="panel p-8 text-center text-[#8f98a5]">Agent data is not available right now. Try again in a moment.</p>
      ) : (
        <div className="space-y-10">
          {groups.map(({ role, list }, row) => (
            <section key={role} aria-label={`${role}s`}>
              <h2 className="mb-3 flex items-center gap-3">
                <span className="h-4 w-1" style={{ background: roleColor(role) }} aria-hidden="true" />
                <span className="display text-3xl text-[#f3f1ec]">{role}s</span>
              </h2>
              <ul className="quick grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
                {list.map((agent, index) => (
                  <li key={agent.uuid}>
                    <QuickLink href={`/lineups/${agent.uuid}`} data-fx="" className="group block border border-white/[0.14] bg-[#0d1118] hover:border-[#ff4655]/60">
                      <span className="block aspect-square overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element -- remote agent icon */}
                        <img {...artSet(agent.displayIcon, ICON_WIDTHS, '(max-width:640px) 31vw, (max-width:1024px) 19vw, 180px')} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading={row === 0 && index < 6 ? 'eager' : 'lazy'} />
                      </span>
                      <span className="block truncate px-2 py-2 text-[13px] font-semibold text-[#e5e8ec]">{agent.displayName}</span>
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
