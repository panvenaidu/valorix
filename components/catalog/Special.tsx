import Link from 'next/link';
import { ICON_WIDTHS, art, artSet } from '@/lib/art';
import { ROLES, roleColor, type Agent } from '@/lib/game';

type Loose = Record<string, unknown>;
const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

const CEREMONY: Record<string, { what: string; example: string; color: string }> = {
  ace: { what: 'You kill all five enemies in one round by yourself.', example: 'You hold B site alone and win a 1v5 with five kills.', color: '#ff4655' },
  'team ace': { what: 'Every player on your team gets at least one kill in the same round.', example: 'Your five players each take one enemy down on the retake.', color: '#3fd8b5' },
  clutch: { what: 'You win the round as the last player alive on your team.', example: 'You are the last one left in a 1v3 and defuse the spike.', color: '#f6b545' },
  flawless: { what: 'Your team wins the round without losing a single player.', example: 'You take A site 5v0 and nobody on your side dies.', color: '#a48bff' },
  thrifty: { what: 'You win a round while spending much less than the enemy team.', example: 'Your team wins a pistol-only eco against full rifles.', color: '#5a9fe2' },
  closer: { what: 'You get the final kill that wins the match.', example: 'On match point you take the last duel and the game ends.', color: '#fad663' },
};

export function CeremoniesView({ items }: { items: Loose[] }) {
  const seen = new Set<string>();
  const list = items
    .map((item) => ({ uuid: String(item.uuid), name: text(item.displayName) ?? '' }))
    .filter((item) => item.name && !seen.has(item.name.toLowerCase()) && seen.add(item.name.toLowerCase()));
  return (
    <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((item) => {
        const info = CEREMONY[item.name.toLowerCase()];
        const color = info?.color ?? '#8a93a1';
        return (
          <li key={item.uuid} className="relative isolate overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0f151c] p-6">
            <span
              aria-hidden="true"
              className="display pointer-events-none absolute -right-4 -bottom-6 -z-10 text-[120px] leading-none opacity-[0.12]"
              style={{ color }}
            >
              {item.name}
            </span>
            <span className="block h-1 w-12" style={{ background: color }} />
            <h2 className="display mt-4 text-5xl" style={{ color }}>{item.name}</h2>
            <p className="mt-3 text-[15px] leading-6 text-[#d8dde3]">{info?.what ?? 'An end-of-round banner the game shows for a big play.'}</p>
            {info && (
              <p className="mt-3 border-l-2 pl-3 text-sm leading-6 text-[#8f98a5]" style={{ borderColor: color }}>
                <b className="text-[#c3cad3]">Example: </b>
                {info.example}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ContractsView({ contracts, agents }: { contracts: Loose[]; agents: Agent[] }) {
  const byAgent = new Map<string, Loose>();
  const other: Loose[] = [];
  for (const contract of contracts) {
    const content = (contract.content ?? {}) as Loose;
    if (content.relationType === 'Agent' && typeof content.relationUuid === 'string') byAgent.set(content.relationUuid, contract);
    else other.push(contract);
  }
  return (
    <div className="grid gap-12">
      {ROLES.map((role) => {
        const list = agents.filter((agent) => agent.role?.displayName === role);
        if (!list.length) return null;
        return (
          <section key={role} aria-labelledby={`role-${role}`}>
            <h2 id={`role-${role}`} className="display text-4xl" style={{ color: roleColor(role) }}>{role}s</h2>
            <ul className="stagger mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {list.map((agent, index) => {
                const contract = byAgent.get(agent.uuid);
                const href = contract ? `/catalog/contracts/${contract.uuid}` : `/catalog/agents/${agent.uuid}`;
                return (
                  <li key={agent.uuid}>
                    <Link href={href} className="group block overflow-hidden rounded-[18px] border border-white/[0.07] bg-[#0f151c] transition-colors hover:border-white/25">
                      {/* eslint-disable-next-line @next/next/no-img-element -- remote agent icon */}
                      <img {...artSet(agent.displayIcon, ICON_WIDTHS, '(max-width:640px) 46vw, (max-width:1024px) 31vw, 250px')} alt="" loading={role === ROLES[0] && index < 2 ? 'eager' : 'lazy'} fetchPriority={role === ROLES[0] && index < 2 ? 'high' : 'auto'} className="aspect-square w-full object-cover" />
                      <span className="block px-3 pt-2 text-sm font-semibold text-[#e5e8ec]">{agent.displayName} Gear</span>
                      <span className="block px-3 pb-3 text-[10.5px] font-bold tracking-[0.14em] uppercase" style={{ color: contract ? roleColor(role) : '#8b94a1' }}>
                        {contract ? chapterCount(((contract.content as Loose)?.chapters as unknown[] | undefined)?.length ?? 0) : 'Details coming soon'}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {other.length > 0 && (
        <section aria-labelledby="role-other">
          <h2 id="role-other" className="display text-4xl text-[#f3f1ec]">Battle passes and events</h2>
          <ul className="stagger mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {other.map((contract) => (
              <li key={String(contract.uuid)}>
                <Link href={`/catalog/contracts/${contract.uuid}`} className="flex items-center gap-4 rounded-[18px] border border-white/[0.07] bg-[#0f151c] p-4 hover:border-white/25">
                  {text(contract.displayIcon) && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote contract icon
                    <img src={art(text(contract.displayIcon)!, 160)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                  )}
                  <span className="text-sm font-semibold text-[#e5e8ec]">{text(contract.displayName)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const MODE: Record<string, string> = {
  standard: 'The main 5v5 mode. First to 13 rounds wins, with the full buy menu.',
  competitive: 'Ranked 5v5. Win to climb from Iron to Radiant.',
  unrated: 'The standard 5v5 match without rank on the line.',
  swiftplay: 'A shorter 5v5. First to 5 rounds wins.',
  'spike rush': 'Quick rounds where everyone attacks with the spike and random guns.',
  deathmatch: 'Free for all. First to 40 kills wins, with free guns and no abilities.',
  escalation: 'Teams move through a set list of weapons. Get kills to level up.',
  'team deathmatch': '5v5 kill race on small maps, with set loadouts that improve over time.',
  'snowball fight': 'A holiday mode with snowball launchers.',
  replication: 'Every player on a team plays the same agent.',
  premier: 'Team tournaments with your own five-player squad.',
  'skirmish': 'Short 1v1 to 3v3 practice duels on tiny maps.',
  'all random one site': 'Random agents and one bomb site.',
};

export function GameModesView({ modes, splash }: { modes: Loose[]; splash: Record<string, string> }) {
  const seen = new Set<string>();
  const list = modes.filter((mode) => {
    const name = text(mode.displayName);
    if (!name || /onboarding|practice|tutorial|new map|basic training/i.test(name) || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
  return (
    <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((mode, index) => {
        const name = text(mode.displayName)!;
        const scene = text(mode.listViewIconTall) ?? splash[name.toLowerCase()] ?? null;
        return (
          <li key={String(mode.uuid)}>
            <Link href={`/catalog/gamemodes/${mode.uuid}`} className="group relative isolate block h-56 overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0f151c]">
              {scene && (
                // eslint-disable-next-line @next/next/no-img-element -- remote mode art
                <img {...artSet(scene, [480, 640, 960], '(max-width:640px) 450px, 460px')} alt="" loading={index < 2 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} className="absolute inset-0 -z-20 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-105" />
              )}
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07090d] via-[#07090d]/60 to-transparent" />
              <span className="absolute inset-x-5 bottom-5">
                {text(mode.displayIcon) && (
                  // eslint-disable-next-line @next/next/no-img-element -- remote mode icon
                  <img src={text(mode.displayIcon)!} alt="" className="mb-3 h-9 w-9 object-contain" />
                )}
                <span className="display block text-4xl text-white">{name}</span>
                <span className="mt-1 block text-sm leading-5 text-[#c3cad3]">{MODE[name.toLowerCase()] ?? text(mode.description) ?? ''}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function chapterCount(count: number) {
  return count === 1 ? '1 chapter' : `${count} chapters`;
}
