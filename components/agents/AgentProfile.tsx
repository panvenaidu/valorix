import Link from 'next/link';
import { AbilityKit, type Ability } from './AbilityKit';
import { PORTRAIT_WIDTHS, art, artSet } from '@/lib/art';
import { agentArt, agentGradient, roleColor, type Agent } from '@/lib/game';
import styles from './agents.module.css';

const SLOTS: Record<string, { key: string; label: string; order: number }> = {
  Grenade: { key: 'C', label: 'Basic ability', order: 0 },
  Ability1: { key: 'Q', label: 'Basic ability', order: 1 },
  Ability2: { key: 'E', label: 'Signature ability', order: 2 },
  Ultimate: { key: 'X', label: 'Ultimate', order: 3 },
  Passive: { key: 'P', label: 'Passive', order: 4 },
};

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

export function AgentProfile({ agent, prev, next }: { agent: Agent; prev?: Agent; next?: Agent }) {
  const gradient = agentGradient(agent);
  const role = agent.role?.displayName ?? 'Agent';
  const abilities: Ability[] = (agent.abilities ?? [])
    .filter((ability) => ability.displayName && ability.description)
    .map((ability) => ({
      slot: ability.slot,
      key: SLOTS[ability.slot]?.key ?? '•',
      label: SLOTS[ability.slot]?.label ?? ability.slot,
      name: ability.displayName,
      description: ability.description,
      icon: ability.displayIcon,
    }))
    .sort((a, b) => (SLOTS[a.slot]?.order ?? 9) - (SLOTS[b.slot]?.order ?? 9));
  const vars = {
    ['--g1' as string]: gradient[0],
    ['--g2' as string]: gradient[1],
    ['--g3' as string]: gradient[2],
    ['--g4' as string]: gradient[3],
    ['--accent' as string]: roleColor(role),
  };

  return (
    <article style={vars}>
      <section className={`${styles.profile} grain`} aria-label={`${agent.displayName} overview`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote agent background */}
        {agent.background && <img className={styles.profileBg} src={art(agent.background, 640)} alt="" />}
        <div className={styles.profileWord} data-depth="-0.3" data-side="x" aria-hidden="true">
          {agent.displayName}
        </div>
        <div className={styles.profileInner}>
          <div className={styles.profileCopy}>
            <nav aria-label="Breadcrumb" className={styles.crumbs}>
              <Link href="/catalog/agents">Agents</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-[#c7ced7]">{agent.displayName}</span>
            </nav>
            <h1 className={`${styles.profileName} display`}>{agent.displayName}</h1>
            <div className={styles.roleRow}>
              <span className={styles.rolePill}>
                {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
                {agent.role?.displayIcon && <img src={agent.role.displayIcon} alt="" width={16} height={16} />}
                {role}
              </span>
              {agent.role?.description && <span className={styles.roleDesc}>{agent.role.description}</span>}
            </div>
            <p className={styles.bio}>{agent.description}</p>
            <div className={styles.nextPrev}>
              {abilities.length > 0 && (
                <a className="btn btn-primary" href="#abilities">
                  See abilities <Arrow />
                </a>
              )}
              <Link className="btn btn-ghost" href={`/lineups/${agent.uuid}`}>
                My lineups
              </Link>
              <Link className="btn btn-ghost" href={`/catalog/agents?role=${role.toLowerCase()}`}>
                More {role}s
              </Link>
            </div>
          </div>
          <div className={styles.profileArt} data-depth="0.14">
            {/* eslint-disable-next-line @next/next/no-img-element -- remote agent portrait */}
            <img {...artSet(agentArt(agent), PORTRAIT_WIDTHS, '(max-width:980px) 532px, 1020px')} fetchPriority="high" alt={`${agent.displayName} full portrait`} />
          </div>
        </div>
      </section>

      {abilities.length > 0 && (
        <section id="abilities" className={styles.kit} aria-labelledby="kit-title" style={{ scrollMarginTop: 90 }}>
          <div className={styles.kitHead}>
            <span className="eyebrow">Loadout</span>
            <h2 id="kit-title" className="display">
              Abilities
            </h2>
          </div>
          <AbilityKit abilities={abilities} />
          <div className={styles.more}>
            {prev && (
              <Link className="btn btn-ghost" href={`/catalog/agents/${prev.uuid}`}>
                <Arrow flip /> {prev.displayName}
              </Link>
            )}
            {next && (
              <Link className="btn btn-ghost" href={`/catalog/agents/${next.uuid}`} style={{ marginLeft: 'auto' }}>
                {next.displayName} <Arrow />
              </Link>
            )}
          </div>
        </section>
      )}
    </article>
  );
}
