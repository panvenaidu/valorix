'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import { QuickLink } from '@/components/ui/QuickLink';
import { db, useSession } from '@/lib/auth';
import styles from './picker.module.css';

export type ShelfAgent = { uuid: string; name: string; icon: string; gradient: string[] };

type Count = [agent: string, count: number];
const CACHE = 'valorix-lineup-agents-v1';

function parse<T>(key: string): T | null {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function save(user: string | null, counts: Count[]) {
  try {
    if (user && counts.length) window.localStorage.setItem(CACHE, JSON.stringify({ user, counts }));
    else window.localStorage.removeItem(CACHE);
  } catch {
    // Without storage the shelf still loads, just a moment later.
  }
}

/** The agents a signed-in player already has lineups for, most first. */
export function YourAgents({ agents }: { agents: ShelfAgent[] }) {
  const { session, ready } = useSession();
  const [counts, setCounts] = useState<Count[]>([]);
  const user = session?.user.id ?? null;

  // The last known list goes up before the first paint, so the page below it doesn't jump.
  useLayoutEffect(() => {
    const cached = parse<{ user?: string; counts?: Count[] }>(CACHE);
    const signedIn = parse<{ user?: { id?: string } }>('valorix-session-v1')?.user?.id;
    if (cached?.user && cached.user === signedIn && Array.isArray(cached.counts)) setCounts(cached.counts);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setCounts([]);
      save(null, []);
      return;
    }
    const cached = parse<{ user?: string }>(CACHE);
    if (cached && cached.user !== user) {
      setCounts([]);
      save(null, []);
    }
    let alive = true;
    db<Array<{ agent: string }>>(`lineups?select=agent&user_id=eq.${encodeURIComponent(user)}`)
      .then((rows) => {
        const tally = new Map<string, number>();
        rows.forEach((row) => tally.set(row.agent, (tally.get(row.agent) ?? 0) + 1));
        const next = [...tally].sort((a, b) => b[1] - a[1]);
        save(user, next);
        if (alive) setCounts(next);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [ready, user]);

  const byId = new Map(agents.map((agent) => [agent.uuid, agent]));
  const shelf = counts.flatMap(([id, count]) => {
    const agent = byId.get(id);
    return agent ? [{ ...agent, count }] : [];
  });
  if (!shelf.length) return null;

  return (
    <section aria-labelledby="your-agents">
      <h2 id="your-agents" className={`${styles.heading} text-ink`}>Your agents</h2>
      <ul className={`${styles.shelf} no-scrollbar`}>
        {shelf.map((agent) => (
          <li key={agent.uuid}>
            <QuickLink href={`/lineups/${agent.uuid}`} className={`${styles.agent} bg-fill`}>
              <span className={`tone-dark ${styles.dot}`} style={{ background: `linear-gradient(180deg, ${agent.gradient[0]}, ${agent.gradient[2]})` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- game art */}
                <img src={agent.icon} alt="" />
              </span>
              <span>
                <span className="text-ink block text-[15px] leading-tight font-semibold">{agent.name}</span>
                <span className="text-ink-3 block text-[13px]">{agent.count} {agent.count === 1 ? 'lineup' : 'lineups'}</span>
              </span>
            </QuickLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
