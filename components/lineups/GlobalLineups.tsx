'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { db, useSession } from '@/lib/auth';
import type { LineupMap } from '@/lib/lineup-maps';
import { publicRows, signedUrls } from '@/lib/storage';
import { track } from '@/lib/analytics';
import { type LineupAgent, filesOf } from './lineup';
import { Icon } from './Icons';
import { LineupTile } from './LineupTile';
import { MapShelf } from './MapTiles';
import { Menu } from './Menu';
import { Viewer } from './Viewer';
import styles from './lineups.module.css';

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

export function GlobalLineups({ agents, maps, initialAgent, initialMap }: { agents: LineupAgent[]; maps: LineupMap[]; initialAgent: string; initialMap: string }) {
  const { session } = useSession();
  const [agent, setAgent] = useState(agents.some((item) => item.uuid === initialAgent) ? initialAgent : '');
  const [map, setMap] = useState(maps.some((item) => item.name === initialMap) ? initialMap : '');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<PublicLineup[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const [said, setSaid] = useState('');
  const request = useRef(0);
  const byAgent = useMemo(() => new Map(agents.map((item) => [item.uuid, item])), [agents]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().replace(/[,()*%\\"':.]/g, ' ').trim().slice(0, 60)), 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(''), 3200);
    return () => clearTimeout(timer);
  }, [said]);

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
      const signed = await signedUrls(page.flatMap(filesOf)).catch(() => ({}));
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
    setOpenId(null);
    setReported((current) => new Set(current).add(row.id));
    setSaid('Thanks. It is hidden for you now.');
    track('lineup_report', { map: row.map });
    await db('lineup_reports', { method: 'POST', body: JSON.stringify({ lineup_id: row.id }), headers: { Prefer: 'return=minimal' } }).catch(() => undefined);
  }

  const picked = agent ? byAgent.get(agent) : undefined;
  const shown = rows.filter((row) => !reported.has(row.id));
  const open = shown.find((row) => row.id === openId);
  const mayReport = (row: PublicLineup) => Boolean(session && session.user.id !== row.user_id);
  const caption = (row: PublicLineup) => [byAgent.get(row.agent)?.name ?? 'Agent', row.map, `by ${row.author || 'Player'}`].join(' · ');

  return (
    <div>
      <MapShelf maps={maps} value={map} onChange={setMap} />
      <div className={styles.tools}>
        <label className={styles.search}>
          <span className="sr-only">Search Global lineups</span>
          <Icon name="search" size={18} />
          <input className="field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search, like B site smoke" />
        </label>
        <label className={styles.agentPick}>
          <span className="sr-only">Agent</span>
          <select className="field" value={agent} onChange={(event) => setAgent(event.target.value)}>
            <option value="">All agents</option>
            {agents.map((item) => <option key={item.uuid} value={item.uuid}>{item.name}</option>)}
          </select>
        </label>
      </div>

      {error && <p role="alert" className={styles.alert}>{error}</p>}

      {loading && rows.length === 0 ? (
        <ul className={styles.cards} aria-label="Loading">
          {[0, 1, 2].map((key) => <li key={key} className={styles.ghost} />)}
        </ul>
      ) : shown.length === 0 ? (
        !error && (
          <section className={styles.welcome}>
            <h2>{search ? 'No matches' : 'Be the first'}</h2>
            <p>
              No shared lineups{picked ? ` for ${picked.name}` : ''}{map ? ` on ${map}` : ''}{search ? ` match “${search}”` : ' yet'}. Save one of yours and switch on Share to Global.
            </p>
            <Link href={picked ? `/lineups/${picked.uuid}` : '/lineups'} className="btn btn-primary mt-7">Add a lineup</Link>
          </section>
        )
      ) : (
        <>
          <ul className={styles.cards} aria-busy={loading}>
            {shown.map((row) => {
              const who = byAgent.get(row.agent);
              return (
                <li key={row.id}>
                  <LineupTile row={row} title={row.title} urls={urls} onOpen={() => setOpenId(row.id)} />
                  <div className={styles.cardText}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- small copy of agent art */}
                    {who && <img src={who.icon} alt="" className={`${styles.face} tone-dark`} />}
                    <div className="min-w-0 flex-1">
                      <h3>{row.title}</h3>
                      <p>{caption(row)}</p>
                    </div>
                    {mayReport(row) && <Menu label={`More for ${row.title}`} items={[{ text: 'Report', act: () => report(row), bad: true }]} />}
                  </div>
                </li>
              );
            })}
          </ul>
          {more && (
            <div className="mt-10 text-center">
              <button type="button" disabled={loading} onClick={() => load(rows.length)} className="btn btn-ghost">{loading ? 'Loading…' : 'Show more'}</button>
            </div>
          )}
        </>
      )}

      <p className={styles.foot}><Icon name="globe" size={16} /> Shared by players. Report anything wrong, and it&apos;s hidden after a few reports.</p>

      {open && (
        <Viewer
          key={open.id}
          row={open}
          title={open.title}
          caption={caption(open)}
          note={open.note}
          urls={urls}
          onClose={() => setOpenId(null)}
          actions={mayReport(open) ? <button type="button" className={styles.pill} onClick={() => report(open)}>Report</button> : undefined}
        />
      )}
      <div role="status" className={styles.toast} data-on={said ? '' : undefined}>{said && <><Icon name="check" size={18} />{said}</>}</div>
    </div>
  );
}
