'use client';

import { useEffect, useMemo, useState } from 'react';
import { QuickLink } from '@/components/ui/QuickLink';
import { PORTRAIT_WIDTHS, art, artSet } from '@/lib/art';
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
              style={{ ['--chip' as string]: name === 'All' ? 'var(--brand)' : roleColor(name) }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
              {name !== 'All' && icons[name] && <img src={icons[name]} alt="" width={14} height={14} />}
              {name}
              <span className="font-mono-hud opacity-60">{counts[name] ?? 0}</span>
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
            <li key={agent.uuid} style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}>
              <QuickLink
                href={`/catalog/agents/${agent.uuid}`}
                data-fx=""
                className={styles.card}
                style={{
                  ['--g1' as string]: agent.gradient[0],
                  ['--g2' as string]: agent.gradient[1],
                  ['--g3' as string]: agent.gradient[2],
                  ['--g4' as string]: agent.gradient[3],
                  ['--accent' as string]: roleColor(agent.role),
                }}
              >
                {agent.background && (
                  // eslint-disable-next-line @next/next/no-img-element -- remote agent background
                  <img className={styles.bgText} src={art(agent.background, 320)} alt="" loading="lazy" />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element -- remote agent portrait */}
                <img
                  className={styles.portrait}
                  {...artSet(agent.portrait, PORTRAIT_WIDTHS, '(max-width:760px) 66vw, 380px')}
                  alt=""
                  loading={index < 5 ? 'eager' : 'lazy'}
                  fetchPriority={index < 4 ? 'high' : 'auto'}
                />
                <span className={styles.shade} aria-hidden="true" />
                <span className={styles.info}>
                  <span className={styles.roleTag}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
                    {agent.roleIcon && <img src={agent.roleIcon} alt="" width={12} height={12} />}
                    {agent.role}
                  </span>
                  <span className={`${styles.cardName} display`}>{agent.name}</span>
                </span>
                <span className={styles.corner} aria-hidden="true" />
              </QuickLink>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <p className="display text-4xl">No agents found</p>
          <p className="mt-2 text-sm text-ink-3">Try another name or role.</p>
          <button
            type="button"
            className="btn btn-ghost mt-6"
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
