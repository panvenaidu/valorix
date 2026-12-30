import Link from 'next/link';
import { AbilityKit, type Ability } from './AbilityKit';
import { Crumbs, SectionHead } from '@/components/catalog/kit';
import { PORTRAIT_WIDTHS, artSet } from '@/lib/art';
import { agentArt, agentGradient, type Agent } from '@/lib/game';
import styles from './agents.module.css';

const SLOTS: Record<string, { key: string; label: string; order: number }> = {
  Grenade: { key: 'C', label: 'Basic ability', order: 0 },
  Ability1: { key: 'Q', label: 'Basic ability', order: 1 },
  Ability2: { key: 'E', label: 'Signature ability', order: 2 },
  Ultimate: { key: 'X', label: 'Ultimate', order: 3 },
  Passive: { key: 'P', label: 'Passive', order: 4 },
};

function colours(agent: Agent) {
  const [g1, g2, g3] = agentGradient(agent);
  return { ['--g1' as string]: g1, ['--g2' as string]: g2, ['--g3' as string]: g3 };
}

function Neighbour({ agent, label }: { agent: Agent; label: string }) {
  return (
    <Link className={`tone-dark ${styles.neighbour}`} href={`/catalog/agents/${agent.uuid}`} style={colours(agent)}>
      <span>
        <small>{label}</small>
        <b>{agent.displayName}</b>
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- small copy of the portrait from /art */}
      <img {...artSet(agentArt(agent), PORTRAIT_WIDTHS, '(max-width:760px) 260px, 440px')} alt="" loading="lazy" />
    </Link>
  );
}

export function AgentProfile({ agent, prev, next }: { agent: Agent; prev?: Agent; next?: Agent }) {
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

  return (
    <article style={colours(agent)}>
      <section className={styles.hero} aria-label={`${agent.displayName} overview`}>
        <header className={`rise ${styles.copy}`}>
          <Crumbs items={[['Agents', '/catalog/agents']]} current={agent.displayName} />
          <p className={styles.heroRole}>
            {/* eslint-disable-next-line @next/next/no-img-element -- remote role icon */}
            {agent.role?.displayIcon && <img className={styles.mono} src={agent.role.displayIcon} alt="" width={20} height={20} />}
            {role}
          </p>
          <h1>{agent.displayName}</h1>
          <p className={styles.bio}>{agent.description}</p>
          <div className={styles.actions}>
            {abilities.length > 0 && (
              <a className="btn btn-primary" href="#abilities">
                See abilities
              </a>
            )}
            <Link className="btn btn-ghost" href={`/lineups/${agent.uuid}`}>
              My lineups
            </Link>
            <Link className="more" href={`/catalog/agents?role=${role.toLowerCase()}`}>
              More {role}s
            </Link>
          </div>
        </header>
        <div className={styles.heroArt}>
          {/* eslint-disable-next-line @next/next/no-img-element -- small copy of the portrait from /art */}
          <img {...artSet(agentArt(agent), PORTRAIT_WIDTHS, '(max-width:760px) 545px, 1000px')} fetchPriority="high" alt={`${agent.displayName} full portrait`} />
        </div>
      </section>

      {abilities.length > 0 && (
        <section id="abilities" className={`wrap ${styles.abilities}`} aria-labelledby="kit-title">
          <SectionHead id="kit-title" title="Abilities" />
          {agent.role?.description && <p className={styles.roleNote}>{agent.role.description}</p>}
          <AbilityKit abilities={abilities} />
        </section>
      )}

      {(prev || next) && (
        <nav className={`wrap ${styles.neighbours}`} aria-label="Other agents">
          {prev && <Neighbour agent={prev} label="Previous agent" />}
          {next && <Neighbour agent={next} label="Next agent" />}
        </nav>
      )}
    </article>
  );
}
