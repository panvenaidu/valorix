import Link from 'next/link';

export function LineupTabs({ active }: { active: 'agents' | 'global' }) {
  return (
    <nav aria-label="Lineup sections" data-lens="lineups" className="segment glass mb-8">
      {([
        ['agents', 'My lineups', '/lineups'],
        ['global', 'Global', '/lineups/global'],
      ] as const).map(([key, text, href]) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? 'page' : undefined}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
