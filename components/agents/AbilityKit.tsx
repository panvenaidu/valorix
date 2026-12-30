'use client';

import { useState } from 'react';
import styles from './agents.module.css';

export type Ability = { slot: string; key: string; label: string; name: string; description: string; icon?: string | null };

function Text({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<(?:whitebold|debuffred|teal)>[\s\S]*?<\/>)/g).map((part, index) => {
        const match = /^<(whitebold|debuffred|teal)>([\s\S]*)<\/>$/.exec(part);
        if (!match) return part.replace(/<[^>]+>/g, '');
        const color = match[1] === 'debuffred' ? 'var(--brand-ink)' : match[1] === 'teal' ? 'var(--good)' : '#fff';
        return (
          <strong key={index} style={{ color }}>
            {match[2]}
          </strong>
        );
      })}
    </>
  );
}

export function AbilityKit({ abilities }: { abilities: Ability[] }) {
  const [active, setActive] = useState(0);
  const current = abilities[active] ?? abilities[0];
  if (!current) return null;
  return (
    <div className={styles.kitGrid}>
      <div className={styles.slots} role="tablist" aria-label="Abilities">
        {abilities.map((ability, index) => (
          <button
            key={ability.slot + ability.name}
            role="tab"
            id={`ability-tab-${index}`}
            aria-controls="ability-panel"
            aria-selected={index === active}
            className={styles.slot}
            onClick={() => setActive(index)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
                event.preventDefault();
                const next = (index + 1) % abilities.length;
                setActive(next);
                document.getElementById(`ability-tab-${next}`)?.focus();
              }
              if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
                event.preventDefault();
                const next = (index - 1 + abilities.length) % abilities.length;
                setActive(next);
                document.getElementById(`ability-tab-${next}`)?.focus();
              }
            }}
          >
            <span className={styles.slotIcon}>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote ability icon */}
              {ability.icon && <img src={ability.icon} alt="" />}
            </span>
            <span>
              <b>{ability.name}</b>
              <small>{ability.label}</small>
            </span>
            <kbd aria-hidden="true">{ability.key}</kbd>
          </button>
        ))}
      </div>
      <div className={styles.detail} id="ability-panel" role="tabpanel" aria-labelledby={`ability-tab-${active}`} key={active}>
        <span className={styles.detailSlot} aria-hidden="true">
          {current.key}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote ability icon */}
        {current.icon && <img className={styles.detailIcon} src={current.icon} alt="" />}
        <span className="eyebrow" style={{ marginTop: 22 }}>
          {current.label}
        </span>
        <h3 className="display">{current.name}</h3>
        <p>
          <Text text={current.description} />
        </p>
      </div>
    </div>
  );
}
