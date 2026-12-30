import Link from 'next/link';

/** My lineups or Global. On one agent's page both stay on that agent. */
export function LineupTabs({ active, agent, className = '' }: { active: 'agents' | 'global'; agent?: string; className?: string }) {
  const tabs = [
    ['agents', 'My lineups', agent ? `/lineups/${agent}` : '/lineups'],
    ['global', 'Global', agent ? `/lineups/global?agent=${agent}` : '/lineups/global'],
  ] as const;
  return (
    <nav aria-label="Lineup sections" data-lens="lineups" className={`segment glass ${className}`}>
      {tabs.map(([key, text, href]) => (
        <Link key={key} href={href} aria-current={active === key ? 'page' : undefined}>
          {text}
        </Link>
      ))}
    </nav>
  );
}
