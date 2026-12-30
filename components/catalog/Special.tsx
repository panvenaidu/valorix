import Link from 'next/link';
import { ICON_WIDTHS, art, artSet } from '@/lib/art';
import { ROLES, ROLE_BLURB, type Agent } from '@/lib/game';
import { Caption, SectionHead, Stage, kit } from './kit';
import styles from './collections.module.css';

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
    <ul className={`stagger ${styles.moments}`}>
      {list.map((item) => {
        const info = CEREMONY[item.name.toLowerCase()];
        return (
          <li key={item.uuid} className={styles.moment}>
            <i aria-hidden="true" style={{ background: info?.color ?? 'var(--ink-3)' }} />
            <h2>{titleCase(item.name)}</h2>
            <p>{info?.what ?? 'An end-of-round banner the game shows for a big play.'}</p>
            {info && <small>For example: {info.example}</small>}
          </li>
        );
      })}
    </ul>
  );
}

function titleCase(value: string) {
  return value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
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
    <div className={styles.roles}>
      {ROLES.map((role) => {
        const list = agents.filter((agent) => agent.role?.displayName === role);
        if (!list.length) return null;
        return (
          <section key={role} aria-labelledby={`role-${role}`}>
            <SectionHead id={`role-${role}`} title={`${role}s`} text={ROLE_BLURB[role]} />
            <ul className={`stagger ${styles.grid} ${styles.square}`}>
              {list.map((agent, index) => {
                const contract = byAgent.get(agent.uuid);
                const href = contract ? `/catalog/contracts/${contract.uuid}` : `/catalog/agents/${agent.uuid}`;
                const first = role === ROLES[0] && index < 2;
                return (
                  <li key={agent.uuid}>
                    <Link href={href} className={kit.item}>
                      <Stage
                        fill
                        tone="tone-dark"
                        {...artSet(agent.displayIcon, ICON_WIDTHS, '(max-width:640px) 46vw, (max-width:1024px) 31vw, 250px')}
                        loading={first ? 'eager' : 'lazy'}
                        fetchPriority={first ? 'high' : 'auto'}
                      />
                      <Caption title={`${agent.displayName} Gear`}>
                        {contract ? chapterCount(((contract.content as Loose)?.chapters as unknown[] | undefined)?.length ?? 0) : 'Details coming soon'}
                      </Caption>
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
          <SectionHead id="role-other" title="Battle passes and events" />
          <ul className={kit.rows}>
            {other.map((contract) => (
              <li key={String(contract.uuid)}>
                <Link href={`/catalog/contracts/${contract.uuid}`} className={kit.row}>
                  {text(contract.displayIcon) && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote contract icon
                    <img src={art(text(contract.displayIcon)!, 160)} alt="" loading="lazy" className="h-12 w-12 object-contain" />
                  )}
                  <span>
                    <b>{text(contract.displayName)}</b>
                  </span>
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
    <ul className={`stagger ${styles.modes}`}>
      {list.map((mode, index) => {
        const name = text(mode.displayName)!;
        const scene = text(mode.listViewIconTall) ?? splash[name.toLowerCase()] ?? (/replication/i.test(name) ? splash.replication : splash.standard) ?? null;
        return (
          <li key={String(mode.uuid)}>
            <Link href={`/catalog/gamemodes/${mode.uuid}`} className={kit.item}>
              <span className={`${styles.stageWrap} tone-dark`}>
                <Stage
                  shape="wide"
                  fill
                  {...(scene ? artSet(scene, [480, 640, 960], '(max-width:640px) 104vw, 460px') : {})}
                  loading={index < 2 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
                {text(mode.displayIcon) && (
                  // eslint-disable-next-line @next/next/no-img-element -- remote mode icon
                  <img src={text(mode.displayIcon)!} alt="" loading="lazy" className={styles.badge} />
                )}
              </span>
              <Caption title={name}>{MODE[name.toLowerCase()] ?? text(mode.description) ?? ''}</Caption>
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
