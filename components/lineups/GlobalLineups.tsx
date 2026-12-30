'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { db, useSession } from '@/lib/auth';
import { publicRows, signedUrls } from '@/lib/storage';
import { track } from '@/lib/analytics';
import { LineupMedia, Lightbox } from './LineupMedia';

export type GlobalAgent = { uuid: string; name: string; icon: string; color: string };

type PublicLineup = {
  id: string;
  user_id: string;
  agent: string;
  map: string;
  title: string;
  note: string | null;
  kind: 'video' | 'photos';
  media: string[];
  poster: string | null;
  author: string | null;
  created_at: string;
};

const PAGE = 24;
const label = 'block text-[10.5px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase';

export function GlobalLineups({ agents, maps, initialAgent, initialMap }: { agents: GlobalAgent[]; maps: string[]; initialAgent: string; initialMap: string }) {
  const { session } = useSession();
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = chips.current;
    const picked = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && picked) box.scrollLeft = picked.offsetLeft - box.offsetLeft - 16;
  }, []);
  const [agent, setAgent] = useState(agents.some((item) => item.uuid === initialAgent) ? initialAgent : '');
  const [map, setMap] = useState(maps.includes(initialMap) ? initialMap : '');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<PublicLineup[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const request = useRef(0);
  const byAgent = new Map(agents.map((item) => [item.uuid, item]));

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().replace(/[,()*%\\"':.]/g, ' ').trim().slice(0, 60)), 300);
    return () => clearTimeout(timer);
  }, [query]);

  async function load(offset: number) {
    const id = ++request.current;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      select: 'id,user_id,agent,map,title,note,kind,media,poster,author,created_at',
      is_public: 'eq.true',
      order: 'created_at.desc',
      limit: String(PAGE + 1),
      offset: String(offset),
    });
    if (agent) params.set('agent', `eq.${agent}`);
    if (map) params.set('map', `eq.${map}`);
    if (search) {
      const pattern = search.split(/\s+/).join('*');
      params.set('or', `(title.ilike.*${pattern}*,note.ilike.*${pattern}*)`);
    }
    try {
      const list = await publicRows<PublicLineup[]>(`lineups?${params}`);
      if (id !== request.current) return;
      const page = list.slice(0, PAGE);
      setMore(list.length > PAGE);
      setRows((current) => (offset ? [...current, ...page] : page));
      const signed = await signedUrls(page.flatMap((row) => [...row.media, ...(row.poster ? [row.poster] : [])])).catch(() => ({}));
      if (id === request.current) setUrls((current) => ({ ...current, ...signed }));
    } catch {
      if (id === request.current) setError('Could not load Global lineups. Try again in a moment.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    void load(0);
    if (agent || map || search) track('lineup_filter', { agent: agent ? (byAgent.get(agent)?.name ?? agent) : 'all', map: map || 'all', searched: Boolean(search) });
    const params = new URLSearchParams();
    if (agent) params.set('agent', agent);
    if (map) params.set('map', map);
    window.history.replaceState(null, '', `/lineups/global${params.size ? `?${params}` : ''}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when a filter changes
  }, [agent, map, search]);

  async function report(row: PublicLineup) {
    if (!window.confirm(`Report "${row.title}" as wrong or not OK to show? After a few reports it's hidden from Global.`)) return;
    setReported((current) => new Set(current).add(row.id));
    track('lineup_report', { map: row.map });
    await db('lineup_reports', { method: 'POST', body: JSON.stringify({ lineup_id: row.id }), headers: { Prefer: 'return=minimal' } }).catch(() => undefined);
  }

  const agentInfo = agent ? byAgent.get(agent) : undefined;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <label className="relative block">
          <span className="sr-only">Search Global lineups</span>
          <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8b94a1]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <input className="field pl-10" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search, like B site smoke" />
        </label>
        <label>
          <span className="sr-only">Agent</span>
          <select className="field" value={agent} onChange={(event) => setAgent(event.target.value)}>
            <option value="">All agents</option>
            {agents.map((item) => <option key={item.uuid} value={item.uuid}>{item.name}</option>)}
          </select>
        </label>
      </div>
      <div>
        <span className={label}>Map</span>
        <div className="glass rail mt-2">
        <div ref={chips} className="rail-track no-scrollbar" data-lens="" role="group" aria-label="Filter by map">
          <button type="button" className="chip shrink-0 cursor-pointer" aria-pressed={!map} onClick={() => setMap('')}>All maps</button>
          {maps.map((name) => (
            <button key={name} type="button" className="chip shrink-0 cursor-pointer" aria-pressed={map === name} onClick={() => setMap(map === name ? '' : name)}>
              {name}
            </button>
          ))}
        </div>
        </div>
      </div>

      {error && <p role="alert" className="border border-[#f6b545]/40 bg-[#f6b545]/10 px-4 py-3 text-sm text-[#f6d28a]">{error}</p>}

      {loading && rows.length === 0 ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => <div key={key} className="panel aspect-video animate-pulse" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <h2 className="display text-4xl text-[#f3f1ec]">Nothing here yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8f98a5]">
            No public lineups{agentInfo ? ` for ${agentInfo.name}` : ''}{map ? ` on ${map}` : ''} yet. Save one and switch on Share to Global to be the first.
          </p>
          <Link href={agentInfo ? `/lineups/${agentInfo.uuid}` : '/lineups'} className="btn btn-primary mt-6">Add a lineup</Link>
        </div>
      ) : (
        <>
          <ul className="quick grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.filter((row) => !reported.has(row.id)).map((row) => {
              const who = byAgent.get(row.agent);
              return (
                <li key={row.id}>
                  <article className="panel overflow-hidden">
                    <LineupMedia kind={row.kind} media={row.media} poster={row.poster} urls={urls} onOpen={setLightbox} />
                    <div className="flex items-start gap-3 p-3">
                      {who && (
                        // eslint-disable-next-line @next/next/no-img-element -- remote agent icon
                        <img src={who.icon} alt="" className="size-10 shrink-0 rounded-xl border border-white/10 object-cover" style={{ boxShadow: `inset 0 -2px 0 ${who.color}` }} />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-[#eef0f3]">{row.title}</h3>
                        <p className="mt-0.5 truncate text-xs text-[#7c8592]">
                          {who?.name ?? 'Agent'} · {row.map} · by {row.author || 'Player'}
                        </p>
                        {row.note && <p className="mt-1.5 line-clamp-3 text-sm text-[#a3acb8]">{row.note}</p>}
                      </div>
                      {session && session.user.id !== row.user_id && (
                        <button type="button" onClick={() => report(row)} className="shrink-0 cursor-pointer px-1 py-1 text-xs text-[#8b94a1] hover:text-[#ff6b77]">
                          Report
                        </button>
                      )}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
          {more && (
            <div className="text-center">
              <button type="button" disabled={loading} onClick={() => load(rows.length)} className="btn btn-ghost cursor-pointer disabled:opacity-50">
                {loading ? 'Loading…' : 'Show more'}
              </button>
            </div>
          )}
        </>
      )}
      <p className="text-xs leading-5 text-[#8b94a1]">Lineups here were shared by players. Report anything that&apos;s wrong or not OK, and it&apos;s hidden after a few reports.</p>
      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
