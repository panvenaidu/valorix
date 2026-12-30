'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import styles from './agents.module.css';

export type Ability = { slot: string; key: string; label: string; name: string; description: string; icon?: string | null };

const TAG_COLOR: Record<string, string> = { debuffred: 'var(--bad)', teal: 'var(--good)', whitebold: 'var(--ink)' };

function Text({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<(?:whitebold|debuffred|teal)>[\s\S]*?<\/>)/g).map((part, index) => {
        const match = /^<(whitebold|debuffred|teal)>([\s\S]*)<\/>$/.exec(part);
        if (!match) return part.replace(/<[^>]+>/g, '');
        return (
          <strong key={index} style={{ color: TAG_COLOR[match[1]!] }}>
            {match[2]}
          </strong>
        );
      })}
    </>
  );
}

export function AbilityKit({ abilities }: { abilities: Ability[] }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = abilities[active] ?? abilities[0];
  if (!current) return null;

  function onKeyDown(event: KeyboardEvent) {
    const step = /^Arrow(Right|Down)$/.test(event.key) ? 1 : /^Arrow(Left|Up)$/.test(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + abilities.length) % abilities.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className={`tone-dark ${styles.kit}`}>
      <div className={styles.panel} id="ability-panel" role="tabpanel" aria-labelledby={`ability-tab-${active}`} key={active}>
        <div className={styles.art}>
          {/* eslint-disable-next-line @next/next/no-img-element -- remote ability icon */}
          {current.icon && <img src={current.icon} alt="" />}
        </div>
        <div>
          <p className={styles.slotLine}>
            <kbd>{current.key}</kbd>
            {current.label}
          </p>
          <h3>{current.name}</h3>
          <p className={styles.words}>
            <Text text={current.description} />
          </p>
        </div>
      </div>
      <div className={styles.tabs} role="tablist" aria-label="Abilities" onKeyDown={onKeyDown}>
        {abilities.map((ability, index) => (
          <button
            key={ability.slot + ability.name}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`ability-tab-${index}`}
            aria-controls="ability-panel"
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            className={styles.tab}
            onClick={() => setActive(index)}
          >
            <span className={styles.tabIcon}>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote ability icon */}
              {ability.icon ? <img src={ability.icon} alt="" /> : ability.key}
            </span>
            <span className={styles.tabName}>{ability.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
