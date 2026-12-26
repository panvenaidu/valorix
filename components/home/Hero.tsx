'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { roleColor } from '@/lib/game';
import styles from './home.module.css';

export type SpotlightAgent = {
  name: string;
  role: string;
  origin: string;
  id: string;
  description: string;
  abilities: Array<{ name: string; icon: string }>;
};

const ROTATE_MS = 7000;

function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" />
    </svg>
  );
}

export function Hero({ agents }: { agents: SpotlightAgent[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const agent = agents[current]!;
  const color = roleColor(agent.role);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const listener = () => setReduced(query.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  const go = useCallback((next: number) => setCurrent((next + agents.length) % agents.length), [agents.length]);

  return (
    <section
      className={`${styles.hero} grain`}
      aria-label="Agent spotlight"
      style={{ ['--accent' as string]: color }}
    >
      <div className={`${styles.heroGrid} grid-bg`} aria-hidden="true" />
      <div className={styles.heroGlow} aria-hidden="true" />
      <div className={styles.bigWord} aria-hidden="true" key={`w-${agent.id}`}>
        {agent.name}
      </div>
      <div className={styles.art} key={agent.id}>
        <Image
          src={`/spotlight/${agent.name.toLowerCase()}.webp`}
          alt={`${agent.name} key art`}
          fill
          priority
          unoptimized
        />
      </div>
      <div className={styles.heroShade} aria-hidden="true" />

      <div className={styles.heroInner}>
        <div className={styles.copy} key={`c-${agent.id}`}>
          <div className={styles.kicker}>
            <span className="eyebrow">Agent spotlight</span>
            <span className={`${styles.counter} font-mono-hud`}>
              {String(current + 1).padStart(2, '0')} / {String(agents.length).padStart(2, '0')}
            </span>
          </div>
          <h1 className={`${styles.name} display`}>{agent.name}</h1>
          <div className={styles.meta}>
            <span className={styles.role}>
              <Image src={`/spotlight/${agent.role.toLowerCase()}-icon.webp`} width={16} height={16} alt="" unoptimized />
              {agent.role}
            </span>
            <span className={styles.dot} />
            <span>{agent.origin}</span>
          </div>
          <p className={styles.blurb}>{agent.description}</p>
          {agent.abilities.length > 0 && (
            <ul className={styles.abilities} aria-label={`${agent.name} abilities`}>
              {agent.abilities.map((ability) => (
                <li key={ability.name} title={ability.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote game icons */}
                  <img src={ability.icon} alt="" width={26} height={26} />
                  <span>{ability.name}</span>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.ctas}>
            <Link className="btn btn-primary" href={`/catalog/agents/${agent.id}`}>
              View {agent.name} <Arrow />
            </Link>
            <Link className="btn btn-ghost" href="/catalog/agents">
              All agents
            </Link>
          </div>
        </div>
      </div>

      <div
        className={`${styles.picker} max-md:pt-6`}
        role="group"
        aria-label="Choose featured agent"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {agents.map((item, position) => (
          <button
            key={item.id}
            onClick={() => go(position)}
            aria-pressed={position === current}
            aria-label={`Show ${item.name}`}
            style={{ ['--accent' as string]: roleColor(item.role) }}
          >
            <span className={styles.thumb}>
              <Image src={`/spotlight/${item.name.toLowerCase()}-icon.webp`} width={64} height={64} alt="" unoptimized />
            </span>
            <span className={styles.pickName}>
              <b>{item.name}</b>
              <small>{item.role}</small>
            </span>
            <span className={styles.track} aria-hidden="true">
              {position === current && !reduced && (
                <i
                  key={current}
                  onAnimationEnd={() => go(current + 1)}
                  style={{
                    animationDuration: `${ROTATE_MS}ms`,
                    animationPlayState: paused ? 'paused' : 'running',
                  }}
                />
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
