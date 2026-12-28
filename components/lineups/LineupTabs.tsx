import Link from 'next/link';

export function LineupTabs({ active }: { active: 'agents' | 'global' }) {
  return (
    <nav aria-label="Lineup sections" className="mb-8 inline-flex border border-white/10">
      {([
        ['agents', 'My lineups', '/lineups'],
        ['global', 'Global', '/lineups/global'],
      ] as const).map(([key, text, href]) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? 'page' : undefined}
          className={`px-5 py-2.5 text-sm font-semibold tracking-[0.04em] ${active === key ? 'bg-[#d6293a] text-white' : 'text-[#a3acb8] hover:text-white'}`}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
