'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AgentFace, AgentNames, agentGround, nameArt } from '@/components/ui/AgentFace';
import { ICON_WIDTHS, artSet } from '@/lib/art';
import { ROLES, roleColor, type AgentLook } from '@/lib/game';
import styles from './team-builder.module.css';

export type PickAgent = AgentLook & { uuid: string; role: string; portrait: string };

const SIZE = 5;
// The five reuse the picture the grid already loaded, so a pick shows at once.
const FACE_SIZES = '(max-width:640px) 22vw, (max-width:1024px) 14vw, 110px';
const face = (icon: string) => artSet(icon, ICON_WIDTHS, FACE_SIZES);
// The portrait is about square and fills the height of its slot, so its width follows that height.
const portrait = (src: string) => artSet(src, [320, 480, 640, 960], '(max-width:640px) 36vw, (max-width:1100px) 26vw, 400px');
const NAME_SIZES = '(max-width:640px) 32vw, (max-width:1100px) 26vw, 330px';
const names = (src: string) => nameArt(src, NAME_SIZES);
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
/** Fetches the two big pictures as the pointer lands, before the pick itself. */
function warm(agent: PickAgent) {
  if (warmed.has(agent.uuid)) return;
  warmed.add(agent.uuid);
  for (const { sizes, srcSet, src } of [portrait(agent.portrait), names(agent.names)]) {
    if (!src) continue;
    const image = new Image();
    if (sizes) image.sizes = sizes;
    if (srcSet) image.srcset = srcSet;
    image.src = src;
  }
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
  // The agents just added. They make an entrance; the ones that only move up a place do not.
  const [fresh, setFresh] = useState<string[]>([]);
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
    if (!picks.length) return;
    const shared = [...new Set(picks)].slice(0, SIZE);
    setTeam(shared);
    setFresh(shared);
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
    setFresh([id]);
    setTeam((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : current.length >= SIZE ? current : [...current, id],
    );
  }

  function balanced() {
    const pick = ROLES.map((role) => shuffle(agents.filter((agent) => agent.role === role))[0]?.uuid).filter(Boolean) as string[];
    const rest = shuffle(agents.filter((agent) => !pick.includes(agent.uuid)))[0]?.uuid;
    const next = rest ? [...pick, rest] : pick;
    setTeam(next);
    setFresh(next);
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
                    style={{ ...agentGround(agent.gradient), ['--turn' as string]: Math.max(0, fresh.indexOf(agent.uuid)) }}
                    data-fresh={fresh.includes(agent.uuid) || undefined}
                    aria-label={`Remove ${agent.name}`}
                    title={`Remove ${agent.name}`}
                  >
                    <AgentNames name={agent.name} src={agent.names} sizes={NAME_SIZES} copies={3} />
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
          <p className={`t-small ${styles.balance}`}>{picked.length > 0 && <>Role balance <span className="text-ink font-semibold">{score}</span> of 100</>}</p>
        </div>

        <div className={styles.actions}>
          <button type="button" onClick={balanced} className={`btn ${picked.length ? 'btn-ghost' : 'btn-primary'}`}>Random team</button>
          <button type="button" onClick={copy} disabled={!picked.length} className={`btn ${picked.length ? 'btn-primary' : 'btn-ghost'}`}>
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <button type="button" onClick={() => setTeam([])} disabled={!picked.length} className="btn btn-ghost">Clear</button>
        </div>
      </section>

      <section aria-label="Pick agents" className={styles.picker}>
        <div className="glass rail">
          <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by role">
            {['All', ...ROLES].map((role) => (
              <button key={role} type="button" className="chip shrink-0" aria-pressed={filter === role} onClick={() => setFilter(role)}>
                {role !== 'All' && <i className={styles.dot} style={{ background: roleColor(role) }} aria-hidden="true" />}
                {role}
                {role !== 'All' && counts[role]! > 0 && <span className={styles.have}>{counts[role]}<span className="sr-only"> picked</span></span>}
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
                  onPointerEnter={(event) => event.pointerType === 'mouse' && warm(agent)}
                  onPointerDown={() => warm(agent)}
                  disabled={!on && team.length >= SIZE}
                  aria-pressed={on}
                  className={styles.pick}
                >
                  <AgentFace agent={agent} sizes={FACE_SIZES} className={styles.tile} eager={index < 8} fresh={on && fresh.includes(agent.uuid)} />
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
              return agent ? <AgentFace key={slot} agent={agent} small sizes="36px" className={styles.dockFace} /> : <span key={slot} className={`${styles.dockFace} bg-fill`} />;
            })}
          </span>
          <span className="text-ink text-sm whitespace-nowrap tabular-nums">{picked.length} of {SIZE}</span>
          <button type="button" onClick={copy} className="btn btn-primary btn-sm">{copied ? 'Copied' : 'Copy link'}</button>
        </div>
      </div>
    </div>
  );
}
