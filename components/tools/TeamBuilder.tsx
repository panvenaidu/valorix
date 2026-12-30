'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ICON_WIDTHS, art, artSet } from '@/lib/art';
import { ROLES, roleColor } from '@/lib/game';
import styles from './team-builder.module.css';

export type PickAgent = { uuid: string; name: string; role: string; icon: string; portrait: string; gradient: string[] };

const SIZE = 5;
// The five reuse the picture the grid already loaded, so a pick shows at once.
const face = (icon: string) => artSet(icon, ICON_WIDTHS, '(max-width:640px) 22vw, (max-width:1024px) 14vw, 110px');
// The portrait is about square and fills the height of its slot, so its width follows that height.
const portrait = (src: string) => artSet(src, [320, 480, 640, 960], '(max-width:640px) 36vw, (max-width:1100px) 26vw, 400px');
const ADVICE: Record<string, string> = {
  Controller: 'No controller means no smokes. Sites get hard to take and hold.',
  Initiator: 'No initiator means nobody gathers info or flushes corners before your team walks in.',
  Sentinel: 'No sentinel leaves flanks open and makes retakes harder.',
  Duelist: 'No duelist means nobody is built to take first contact on entry.',
};

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

const warmed = new Set<string>();
/** Fetches the tall picture as the pointer lands, before the pick itself. */
function warm(src: string) {
  if (warmed.has(src)) return;
  warmed.add(src);
  const { sizes, srcSet, src: plain } = portrait(src);
  const image = new Image();
  if (sizes) image.sizes = sizes;
  if (srcSet) image.srcset = srcSet;
  image.src = plain;
}

function ground(agent: PickAgent) {
  return { background: `linear-gradient(180deg, ${agent.gradient[0]}, ${agent.gradient[1]} 45%, ${agent.gradient[2]})` };
}

function list(words: string[]) {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

function Portrait({ agent }: { agent: PickAgent }) {
  const [ready, setReady] = useState(false);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- small copy the grid already loaded */}
      <img {...face(agent.icon)} alt="" draggable={false} className={styles.quick} data-gone={ready || undefined} />
      {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
      <img
        {...portrait(agent.portrait)}
        ref={(node) => {
          if (node?.complete && node.naturalWidth) setReady(true);
        }}
        alt=""
        draggable={false}
        decoding="async"
        onLoad={() => setReady(true)}
        className={styles.full}
        data-ready={ready || undefined}
      />
    </>
  );
}

export function TeamBuilder({ agents }: { agents: PickAgent[] }) {
  const [team, setTeam] = useState<string[]>([]);
  const [filter, setFilter] = useState('All');
  const [copied, setCopied] = useState(false);
  const [away, setAway] = useState(false);
  const hero = useRef<HTMLOListElement>(null);
  const byId = useMemo(() => new Map(agents.map((agent) => [agent.uuid, agent])), [agents]);

  useEffect(() => {
    const names = new URLSearchParams(window.location.search).get('team')?.split(',') ?? [];
    const picks = names
      .map((name) => agents.find((agent) => agent.name.toLowerCase() === name.toLowerCase())?.uuid)
      .filter((id): id is string => Boolean(id));
    if (picks.length) setTeam([...new Set(picks)].slice(0, SIZE));
  }, [agents]);

  useEffect(() => setCopied(false), [team]);

  useEffect(() => {
    if (!hero.current || !('IntersectionObserver' in window)) return;
    // The top bar covers the first 72px of the screen.
    const seen = new IntersectionObserver(([entry]) => setAway(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 72)), { rootMargin: '-72px 0px 0px' });
    seen.observe(hero.current);
    return () => seen.disconnect();
  }, []);

  function shareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('team', team.map((id) => byId.get(id)?.name ?? '').join(','));
    return url.toString();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const picked = team.map((id) => byId.get(id)).filter((agent): agent is PickAgent => Boolean(agent));
  const counts = Object.fromEntries(ROLES.map((role) => [role, picked.filter((agent) => agent.role === role).length]));
  const missing = ROLES.filter((role) => counts[role] === 0);
  const stacked = ROLES.filter((role) => (counts[role] ?? 0) >= 3);
  const score = Math.max(0, 100 - missing.length * 22 - stacked.length * 15);

  let verdict = 'Pick five agents.';
  let detail = 'See at a glance which roles your team covers and what it’s missing.';
  if (picked.length && missing.length) {
    verdict = `You still need ${list(missing.map((role) => `${role === 'Initiator' ? 'an' : 'a'} ${role.toLowerCase()}`))}.`;
    detail = ADVICE[missing[0]!]!;
  } else if (picked.length && stacked.length) {
    verdict = 'Every role is covered, but one is crowded.';
    detail = `Three or more ${stacked[0]!.toLowerCase()}s leaves other jobs uncovered.`;
  } else if (picked.length) {
    verdict = 'Every role is covered.';
    detail = picked.length < SIZE ? 'The last pick is yours to play with.' : 'This is a solid starting comp.';
  }

  function toggle(id: string) {
    setTeam((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : current.length >= SIZE ? current : [...current, id],
    );
  }

  function balanced() {
    const pick = ROLES.map((role) => shuffle(agents.filter((agent) => agent.role === role))[0]?.uuid).filter(Boolean) as string[];
    const rest = shuffle(agents.filter((agent) => !pick.includes(agent.uuid)))[0]?.uuid;
    setTeam(rest ? [...pick, rest] : pick);
  }

  const shown = agents.filter((agent) => filter === 'All' || agent.role === filter);
  const bar = away && picked.length > 0;

  return (
    <div>
      <section aria-label="Your team">
        <ol ref={hero} className={styles.stage}>
          {Array.from({ length: SIZE }, (_, slot) => {
            const agent = picked[slot];
            return (
              <li key={slot} className="min-w-0">
                {agent ? (
                  <button
                    key={agent.uuid}
                    type="button"
                    onClick={() => toggle(agent.uuid)}
                    className={`tone-dark ${styles.slot} ${styles.filled}`}
                    style={ground(agent)}
                    aria-label={`Remove ${agent.name}`}
                    title={`Remove ${agent.name}`}
                  >
                    <Portrait agent={agent} />
                    <span className={styles.remove} aria-hidden="true">
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m2 2 6 6m0-6L2 8" /></svg>
                    </span>
                  </button>
                ) : (
                  <span className={`${styles.slot} bg-fill text-ink-3`} aria-hidden="true">{slot + 1}</span>
                )}
                {/* This line keeps its height when a slot is empty, so the page never moves under a tap. */}
                <span className={styles.caption}>
                  {agent && <Link href={`/catalog/agents/${agent.uuid}`} title={`${agent.name}'s abilities`} className="text-ink hover:text-brand-ink">{agent.name}</Link>}
                </span>
              </li>
            );
          })}
        </ol>

        <div className={styles.verdict}>
          <h2 className="text-ink" aria-live="polite">{verdict}</h2>
          <p className="text-ink-2">{detail}</p>
        </div>

        <dl className={styles.counts}>
          {ROLES.map((role) => (
            <div key={role}>
              <dd className="text-ink">{counts[role]}</dd>
              <dt className="text-ink-2"><i style={{ background: roleColor(role) }} aria-hidden="true" />{role}</dt>
            </div>
          ))}
          <div>
            <dd className="text-ink">{picked.length ? score : '–'}</dd>
            <dt className="text-ink-2">Balance<span className="sr-only"> out of 100</span></dt>
          </div>
        </dl>

        <div className={styles.actions}>
          <button type="button" onClick={balanced} className={`btn cursor-pointer ${picked.length ? 'btn-ghost' : 'btn-primary'}`}>Random balanced team</button>
          <button type="button" onClick={copy} disabled={!picked.length} className={`btn cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${picked.length ? 'btn-primary' : 'btn-ghost'}`}>
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button type="button" onClick={() => setTeam([])} disabled={!picked.length} className="btn btn-ghost cursor-pointer disabled:cursor-not-allowed disabled:opacity-40">Clear</button>
        </div>
      </section>

      <section aria-label="Pick agents" className={styles.picker}>
        <div className="glass rail">
          <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by role">
            {['All', ...ROLES].map((role) => (
              <button key={role} type="button" className="chip shrink-0" aria-pressed={filter === role} onClick={() => setFilter(role)}>
                {role}
              </button>
            ))}
          </div>
        </div>
        <ul className={styles.grid}>
          {shown.map((agent, index) => {
            const on = team.includes(agent.uuid);
            return (
              <li key={agent.uuid} className="min-w-0">
                <button
                  type="button"
                  onClick={() => toggle(agent.uuid)}
                  onPointerEnter={(event) => event.pointerType === 'mouse' && warm(agent.portrait)}
                  onPointerDown={() => warm(agent.portrait)}
                  disabled={!on && team.length >= SIZE}
                  aria-pressed={on}
                  className={styles.pick}
                >
                  <span className={`${styles.tile} ${on ? 'tone-dark' : 'bg-fill'}`} style={on ? ground(agent) : undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
                    <img {...face(agent.icon)} alt="" decoding="async" loading={index < 8 ? 'eager' : 'lazy'} draggable={false} />
                  </span>
                  {on && <span className={`${styles.number} bg-brand text-on-brand`} aria-hidden="true">{team.indexOf(agent.uuid) + 1}</span>}
                  <span className={`${styles.name} text-ink`}>{agent.name}</span>
                  <span className="sr-only">, {agent.role}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className={styles.dock} data-open={bar || undefined} inert={!bar}>
        <div className={`glass glass-thick ${styles.dockBar}`}>
          <span className={styles.faces} aria-hidden="true">
            {Array.from({ length: SIZE }, (_, slot) => {
              const agent = picked[slot];
              return (
                <span key={slot} className={agent ? 'tone-dark' : 'bg-fill'} style={agent ? ground(agent) : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
                  {agent && <img src={art(agent.icon, 160)} alt="" />}
                </span>
              );
            })}
          </span>
          <span className="text-ink text-sm whitespace-nowrap tabular-nums">{picked.length} of {SIZE}</span>
          <button type="button" onClick={copy} className="btn btn-primary cursor-pointer">{copied ? 'Copied' : 'Copy link'}</button>
        </div>
      </div>
    </div>
  );
}
