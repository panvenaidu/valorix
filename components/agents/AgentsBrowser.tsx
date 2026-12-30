'use client';

import { useEffect, useMemo, useState } from 'react';
import { AgentScene } from '@/components/ui/AgentScene';
import { QuickLink } from '@/components/ui/QuickLink';
import { Caption, kit } from '@/components/catalog/kit';
import { PORTRAIT_WIDTHS, artSet } from '@/lib/art';
import { ROLES, roleColor } from '@/lib/game';
import styles from './agents.module.css';

export type AgentCard = {
  uuid: string;
  name: string;
  role: string;
  roleIcon?: string;
  portrait: string;
  background?: string | null;
  gradient: string[];
};

export function AgentsBrowser({ agents, initialRole }: { agents: AgentCard[]; initialRole?: string }) {
  const start = ROLES.find((role) => role.toLowerCase() === initialRole?.toLowerCase()) ?? 'All';
  const [role, setRole] = useState<string>(start);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const url = new URL(window.location.href);
    if (role === 'All') url.searchParams.delete('role');
    else url.searchParams.set('role', role.toLowerCase());
    window.history.replaceState(null, '', url);
  }, [role]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { All: agents.length };
    for (const agent of agents) result[agent.role] = (result[agent.role] ?? 0) + 1;
    return result;
  }, [agents]);

  const term = query.trim().toLowerCase();
  const visible = agents.filter(
    (agent) => (role === 'All' || agent.role === role) && (!term || agent.name.toLowerCase().includes(term)),
  );
  const icons = Object.fromEntries(agents.map((agent) => [agent.role, agent.roleIcon]));

  return (
    <div>
      <div className={styles.toolbar}>
        <div className="rail glass">
          <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by role">
            {['All', ...ROLES].map((name) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed={role === name}
                onClick={() => setRole(name)}
                style={name === 'All' ? undefined : { ['--chip' as string]: roleColor(name) }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
                {name !== 'All' && icons[name] && <img className={styles.mono} src={icons[name]} alt="" width={14} height={14} />}
                {name}
                <span className="tabular-nums opacity-60">{counts[name] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>
        <label className={`glass ${styles.search}`}>
          <span className="sr-only">Search agents</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <input
            className="field"
            type="search"
            placeholder="Search agents"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      <p className="sr-only" aria-live="polite">
        {visible.length} agents shown
      </p>

      {visible.length ? (
        <ul className={styles.grid} key={role}>
          {visible.map((agent, index) => (
            <li key={agent.uuid} style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}>
              <QuickLink href={`/catalog/agents/${agent.uuid}`} className={styles.card}>
                <span
                  className={styles.tile}
                  style={{
                    ['--g1' as string]: agent.gradient[0],
                    ['--g2' as string]: agent.gradient[1],
                    ['--g3' as string]: agent.gradient[2],
                  }}
                >
                  <AgentScene name={agent.name} color={agent.gradient[0]!} />
                  {/* eslint-disable-next-line @next/next/no-img-element -- small copy of the portrait from /art */}
                  <img
                    {...artSet(agent.portrait, PORTRAIT_WIDTHS, '(max-width:760px) 74vw, (max-width:1100px) 48vw, min(35vw, 570px)')}
                    alt=""
                    loading={index < 5 ? 'eager' : 'lazy'}
                    fetchPriority={index < 4 ? 'high' : 'auto'}
                  />
                </span>
                <Caption title={agent.name}>
                  <span className={styles.role}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
                    {agent.roleIcon && <img className={styles.mono} src={agent.roleIcon} alt="" width={13} height={13} />}
                    {agent.role}
                  </span>
                </Caption>
              </QuickLink>
            </li>
          ))}
        </ul>
      ) : (
        <div className={kit.empty}>
          <b>No agents found</b>
          <p>Try another name or role.</p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setQuery('');
              setRole('All');
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
