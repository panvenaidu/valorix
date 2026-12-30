'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ICON_WIDTHS, artSet } from '@/lib/art';
import type { AgentLook } from '@/lib/game';
import { whenSettled } from '@/lib/settled';
import styles from './agent-face.module.css';

// How much of the art's width each name takes up, in percent, so every name can be drawn as wide as its card.
// A new agent works without a line here, just a bit smaller or larger.
const LETTERING: Record<string, number> = {
  Astra: 74, Breach: 71, Brimstone: 88, Chamber: 92, Clove: 75, Cypher: 89, Deadlock: 87, Fade: 62, Gekko: 67, Harbor: 77,
  Hush: 75, Iso: 58, Jett: 59, 'KAY/O': 46, Killjoy: 82, Miks: 48, Neon: 53, Omen: 64, Phoenix: 82, Raze: 67,
  Reyna: 66, Sage: 61, Skye: 50, Sova: 47, Tejo: 45, Veto: 58, Viper: 52, Vyse: 53, Waylay: 79, Yoru: 48,
};

function motion(name: string): CSSProperties {
  // Each name starts at a moment of its own, so a row never moves in step.
  const start = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0) * 7, 0) % 13;
  return { ['--name' as string]: (102 / (LETTERING[name] ?? 75)).toFixed(2), ['--start' as string]: `-${start}s` };
}

/** Riot's own art of the agent's name, stacked in rows and cut into their style. */
export const nameArt = (src: string, sizes: string) => artSet(src, [160, 320, 640], sizes);

/** The agent's own colours, for the box their name runs in. */
export function agentGround([top, middle, bottom]: string[]): CSSProperties {
  // A few agents end on plain white, which would swallow the name, so the last colour is held back.
  return {
    background: `linear-gradient(180deg, ${top}, ${middle} 45%, color-mix(in srgb, ${bottom} 45%, ${middle}))`,
    ['--light' as string]: `color-mix(in srgb, ${top} 72%, white)`,
  };
}

const told = new WeakMap<Element, (seen: boolean) => void>();
let watcher: IntersectionObserver | null = null;
/** One watcher for every name on the page, so only the ones on screen load and move. */
function watch(element: Element, tell: (seen: boolean) => void) {
  watcher ??= new IntersectionObserver((entries) => entries.forEach((entry) => told.get(entry.target)?.(entry.isIntersecting)), { rootMargin: '80px' });
  told.set(element, tell);
  watcher.observe(element);
  return () => {
    told.delete(element);
    watcher?.unobserve(element);
  };
}

/**
 * The agent's name running down behind them, like the backdrop in the game. Fills the box it is put in,
 * which needs agentGround. A box taller than it is wide needs three copies to stay filled.
 */
export function AgentNames({ name, src, sizes, copies = 2 }: { name: string; src: string; sizes: string; copies?: 2 | 3 }) {
  const box = useRef<HTMLSpanElement>(null);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = box.current;
    if (!element || !('IntersectionObserver' in window)) return;
    let seen = false;
    const stop = watch(element, (now) => {
      seen = now;
      element.toggleAttribute('data-live', now);
      if (now) void whenSettled().then(() => seen && setWanted(true));
    });
    return () => {
      seen = false;
      stop();
    };
  }, []);
  if (!src) return null;
  return (
    <span ref={box} className={styles.behind} aria-hidden="true">
      <span className={styles.light} />
      <span className={styles.names} style={motion(name)} data-ready={ready || undefined}>
        {wanted && (
          <span className={styles.run} data-copies={copies}>
            {Array.from({ length: copies }, (_, copy) => (
              // eslint-disable-next-line @next/next/no-img-element -- game art
              <img
                key={copy}
                {...nameArt(src, sizes)}
                ref={(node) => {
                  if (!copy && node?.complete && node.naturalWidth) setReady(true);
                }}
                alt=""
                draggable={false}
                decoding="async"
                onLoad={copy ? undefined : () => setReady(true)}
              />
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * An agent's profile picture with their name moving behind it. Use this for every small agent picture on the
 * site. The class gives it its size and corners.
 */
export function AgentFace({
  agent,
  sizes,
  className = '',
  eager = false,
  priority = false,
  fresh = false,
  small = false,
}: {
  agent: AgentLook;
  sizes: string;
  className?: string;
  eager?: boolean;
  priority?: boolean;
  /** Just picked: the name rushes in. */
  fresh?: boolean;
  /** Under about 64px: the letters are drawn larger, so they still read as letters. */
  small?: boolean;
}) {
  return (
    <span className={`tone-dark ${styles.face} ${className}`} style={agentGround(agent.gradient)} data-fresh={fresh || undefined} data-small={small || undefined}>
      <AgentNames name={agent.name} src={agent.names} sizes={small ? '80px' : '(max-width:640px) 105px, 230px'} />
      {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
      <img
        {...artSet(agent.icon, ICON_WIDTHS, sizes)}
        className={styles.picture}
        alt=""
        decoding="async"
        draggable={false}
        loading={eager || priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
      />
    </span>
  );
}
