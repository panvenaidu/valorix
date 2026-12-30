'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ICON_WIDTHS, art, artSet } from '@/lib/art';
import { ROLES, roleColor } from '@/lib/game';

export type PickAgent = { uuid: string; name: string; role: string; icon: string; roleIcon?: string; gradient?: string[]; bg?: string };

const SIZE = 5;
// The slots reuse the picture the grid already loaded.
const face = (icon: string) => artSet(icon, ICON_WIDTHS, '(max-width:640px) 31vw, (max-width:1024px) 19vw, 170px');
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

export function TeamBuilder({ agents }: { agents: PickAgent[] }) {
  const [team, setTeam] = useState<string[]>([]);
  const [filter, setFilter] = useState('All');
  const [copied, setCopied] = useState(false);
  const byId = useMemo(() => new Map(agents.map((agent) => [agent.uuid, agent])), [agents]);

  useEffect(() => {
    const names = new URLSearchParams(window.location.search).get('team')?.split(',') ?? [];
    const picks = names
      .map((name) => agents.find((agent) => agent.name.toLowerCase() === name.toLowerCase())?.uuid)
      .filter((id): id is string => Boolean(id));
    if (picks.length) setTeam([...new Set(picks)].slice(0, SIZE));
  }, [agents]);

  useEffect(() => setCopied(false), [team]);

  function shareUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('team', team.map((id) => byId.get(id)?.name ?? '').join(','));
    return url.toString();
  }

  const picked = team.map((id) => byId.get(id)).filter((agent): agent is PickAgent => Boolean(agent));
  const counts = Object.fromEntries(ROLES.map((role) => [role, picked.filter((agent) => agent.role === role).length]));
  const missing = ROLES.filter((role) => counts[role] === 0);
  const stacked = ROLES.filter((role) => (counts[role] ?? 0) >= 3);
  const score = Math.max(0, 100 - missing.length * 22 - stacked.length * 15);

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

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label="Pick agents">
        <div className="glass rail mb-4">
        <div className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by role">
          {['All', ...ROLES].map((role) => (
            <button
              key={role}
              type="button"
              className="chip shrink-0"
              aria-pressed={filter === role}
              style={{ ['--chip' as string]: role === 'All' ? '#ff4655' : roleColor(role) }}
              onClick={() => setFilter(role)}
            >
              {role}
            </button>
          ))}
        </div>
        </div>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6">
          {shown.map((agent, index) => {
            const on = team.includes(agent.uuid);
            const full = !on && team.length >= SIZE;
            return (
              <li key={agent.uuid}>
                <button
                  type="button"
                  onClick={() => toggle(agent.uuid)}
                  disabled={full}
                  aria-pressed={on}
                  className={`soft-sm relative block w-full cursor-pointer touch-manipulation overflow-hidden border text-left select-none transition-[border-color,opacity] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35 ${on ? 'agent-glow' : 'bg-[#0f141b] hover:border-white/25'}`}
                  style={{
                    borderColor: on ? roleColor(agent.role) : 'rgba(255,255,255,0.07)',
                    boxShadow: on ? `inset 0 0 0 1px ${roleColor(agent.role)}` : undefined,
                    ...(on && agent.gradient
                      ? { ['--g1' as string]: agent.gradient[0], ['--g2' as string]: agent.gradient[1], ['--g3' as string]: agent.gradient[2], ['--g4' as string]: agent.gradient[3] }
                      : {}),
                  }}
                >
                  <span className="relative block aspect-square w-full overflow-hidden">
                    {on && agent.bg && <span className="name-scroll" style={{ backgroundImage: `url(${art(agent.bg, 320)})` }} aria-hidden="true" />}
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote agent icon */}
                    <img {...face(agent.icon)} alt="" decoding="async" loading={index < 9 ? 'eager' : 'lazy'} draggable={false} className={`pointer-events-none relative h-full w-full object-cover ${on ? '' : 'opacity-80'}`} />
                  </span>
                  <span className="block truncate px-2 pt-1.5 text-[13px] font-semibold text-[#e5e8ec]">{agent.name}</span>
                  <span className="block px-2 pb-2 text-[10px] font-bold tracking-[0.14em] uppercase" style={{ color: roleColor(agent.role) }}>
                    {agent.role}
                  </span>
                  {on && (
                    <span className="pop display absolute top-1.5 right-1.5 grid size-6 rounded-full place-items-center text-sm text-[#090d12]" style={{ background: roleColor(agent.role) }}>
                      {team.indexOf(agent.uuid) + 1}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="panel p-5 lg:sticky lg:top-24" aria-label="Your team">
        <div className="flex items-baseline justify-between">
          <h2 className="display text-4xl text-[#f3f1ec]">Your five</h2>
          <span className="font-mono-hud text-sm text-[#8b94a1]">{picked.length}/{SIZE}</span>
        </div>
        <ol className="mt-4 grid grid-cols-5 gap-2">
          {Array.from({ length: SIZE }, (_, slot) => {
            const agent = picked[slot];
            return (
              <li key={slot} className="soft-sm aspect-square overflow-hidden border border-dashed border-white/15 bg-white/[0.02]">
                {agent ? (
                  <button type="button" onClick={() => toggle(agent.uuid)} className="h-full w-full cursor-pointer" aria-label={`Remove ${agent.name}`} title={`Remove ${agent.name}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- remote agent icon */}
                    <img key={agent.uuid} {...face(agent.icon)} alt="" className="pop h-full w-full object-cover" />
                  </button>
                ) : (
                  <span className="grid h-full place-items-center text-lg text-white/20" aria-hidden="true">+</span>
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-5 space-y-2">
          {ROLES.map((role) => (
            <div key={role} className="flex items-center gap-3 text-sm">
              <span className="w-24 text-[#a9b1bd]">{role}</span>
              <span className="flex flex-1 gap-1">
                {[0, 1, 2].map((step) => (
                  <span key={step} className="role-fill h-2 flex-1" style={{ background: (counts[role] ?? 0) > step ? roleColor(role) : 'rgba(255,255,255,0.07)' }} />
                ))}
              </span>
              <span className="font-mono-hud w-4 text-right text-[#8b94a1]">{counts[role]}</span>
            </div>
          ))}
        </div>

        {picked.length > 0 && (
          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <p className="text-[10.5px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">Balance</p>
            <p className="display mt-1 text-5xl" style={{ color: score >= 80 ? '#3fd8b5' : score >= 50 ? '#f6b545' : '#ff5b64' }}>
              <span key={score} className="pop inline-block">{score}</span>
              <span className="text-2xl text-[#8b94a1]">/100</span>
            </p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-[#a9b1bd]">
              {missing.map((role) => <li key={role}>{ADVICE[role]}</li>)}
              {stacked.map((role) => <li key={role}>Three or more {role.toLowerCase()}s leaves other jobs uncovered.</li>)}
              {!missing.length && !stacked.length && <li>Every role is covered. This is a solid starting comp.</li>}
            </ul>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={balanced} className="btn btn-primary cursor-pointer">Random balanced team</button>
          {picked.length > 0 && (
            <>
              <button
                type="button"
                className="btn btn-ghost cursor-pointer"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareUrl());
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? 'Link copied' : 'Copy link'}
              </button>
              <button type="button" className="btn btn-ghost cursor-pointer" onClick={() => setTeam([])}>Clear</button>
            </>
          )}
        </div>
        {picked.length > 0 && (
          <p className="mt-4 text-xs text-[#8b94a1]">
            Tap an agent to see their kit: {picked.map((agent, i) => (
              <span key={agent.uuid}>
                {i ? ', ' : ''}
                <Link className="text-[#a9b1bd] underline-offset-2 hover:underline" href={`/catalog/agents/${agent.uuid}`}>{agent.name}</Link>
              </span>
            ))}
          </p>
        )}
      </aside>
    </div>
  );
}
