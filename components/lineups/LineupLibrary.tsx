'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { db, useSession } from '@/lib/auth';
import type { LineupMap } from '@/lib/lineup-maps';
import { PHOTO_MAX, VIDEO_MAX_SECONDS } from '@/lib/media';
import { removeFiles, signedUrls } from '@/lib/storage';
import { track } from '@/lib/analytics';
import { type Lineup, type LineupAgent, filesOf } from './lineup';
import { Icon, StarIcon } from './Icons';
import { LineupTile } from './LineupTile';
import { Menu } from './Menu';
import { ReorderList } from './ReorderList';
import { SaveSheet } from './SaveSheet';
import { Viewer } from './Viewer';
import styles from './lineups.module.css';

type View = { type: 'all' } | { type: 'starred' } | { type: 'folder'; name: string };
const UNSORTED = 'Unsorted';
const folderOf = (row: Lineup) => row.folder ?? UNSORTED;

/** One quiet line under a name, or nothing when the heading above has said it all. */
function Caption({ parts }: { parts: Array<string | false | null> }) {
  const text = parts.filter(Boolean).join(' · ');
  return text ? <p>{text}</p> : null;
}

export function LineupLibrary({ agent, maps }: { agent: LineupAgent; maps: LineupMap[] }) {
  const { session, ready } = useSession();
  const [rows, setRows] = useState<Lineup[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>({ type: 'all' });
  const [sheet, setSheet] = useState<'new' | Lineup | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    setLoading(true);
    db<Lineup[]>(`lineups?select=*&agent=eq.${encodeURIComponent(agent.uuid)}&user_id=eq.${userId}&order=position.asc,created_at.desc`)
      .then(async (list) => {
        if (!alive) return;
        setRows(list);
        setLoading(false);
        const signed = await signedUrls(list.flatMap(filesOf)).catch(() => ({}));
        if (alive) setUrls(signed);
      })
      .catch(() => {
        if (!alive) return;
        setLoading(false);
        setError('Could not load your lineups. Try again in a moment.');
      });
    return () => {
      alive = false;
    };
  }, [userId, agent.uuid]);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(''), 3200);
    return () => clearTimeout(timer);
  }, [said]);

  const folders = useMemo(() => {
    const names = [...new Set(rows.map(folderOf))];
    return names.sort((a, b) => (a === UNSORTED ? 1 : b === UNSORTED ? -1 : a.localeCompare(b)));
  }, [rows]);

  const filtered = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((row) => {
      if (view.type === 'starred' && !row.starred) return false;
      if (view.type === 'folder' && folderOf(row) !== view.name) return false;
      const text = [row.title, row.map, row.folder ?? '', row.note ?? ''].join(' ').toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [rows, query, view]);

  const grouped = view.type === 'all' && !query.trim() && folders.length > 1;
  const sections = grouped ? folders.map((name) => ({ name, items: filtered.filter((row) => folderOf(row) === name) })) : [{ name: '', items: filtered }];

  async function patch(id: string, body: Partial<Lineup>) {
    const before = rows.find((row) => row.id === id);
    setError('');
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...body } : row)));
    try {
      const [saved] = await db<Lineup[]>(`lineups?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      if (saved) setRows((current) => current.map((row) => (row.id === id ? { ...row, ...saved } : row)));
      if (body.is_public && !before?.is_public) {
        if (saved && !saved.is_public) setError('This lineup was hidden from Global after reports from other players, so it stays private.');
        else {
          track('lineup_share', { map: saved?.map ?? '' });
          setSaid('Shared to Global');
        }
      } else if (body.is_public === false && before?.is_public) setSaid('Only you can see it now');
      else if (body.title) setSaid('Changes saved');
    } catch {
      if (before) setRows((current) => current.map((row) => (row.id === id ? before : row)));
      setError('Could not save that change. Try again.');
    }
  }

  async function reorder(visible: Lineup[], ids: string[]) {
    const slots = new Set(visible.map((row) => row.id));
    const byId = new Map(rows.map((row) => [row.id, row]));
    const queue = ids.map((id) => byId.get(id)!).filter(Boolean);
    const merged = rows.map((row) => (slots.has(row.id) ? queue.shift()! : row));
    const changed = merged.map((row, index) => ({ row, index })).filter(({ row, index }) => row.position !== index);
    setRows(merged.map((row, index) => ({ ...row, position: index })));
    try {
      await Promise.all(changed.map(({ row, index }) => db(`lineups?id=eq.${row.id}`, { method: 'PATCH', body: JSON.stringify({ position: index }) })));
    } catch {
      setError('Could not save the new order. Refresh and try again.');
    }
  }

  async function remove(row: Lineup) {
    if (!window.confirm(`Delete "${row.title}"? This can't be undone.`)) return;
    setOpenId(null);
    setRows((current) => current.filter((item) => item.id !== row.id));
    if (rows.filter((item) => folderOf(item) === folderOf(row)).length < 2) setView((now) => (now.type === 'folder' ? { type: 'all' } : now));
    try {
      await db(`lineups?id=eq.${row.id}`, { method: 'DELETE' });
      await removeFiles(filesOf(row));
      setSaid('Deleted');
    } catch {
      setRows((current) => [...current, row].sort((a, b) => a.position - b.position));
      setError('Could not delete that lineup. Try again.');
    }
  }

  if (ready && !session) {
    return (
      <section className={styles.welcome}>
        <h2>Save it once. Find it mid-round.</h2>
        <p>Add a clip of up to {VIDEO_MAX_SECONDS} seconds or up to {PHOTO_MAX} photos, pick the map and give it a name. Your {agent.name} lineups stay private unless you share one.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={`/signup?next=/lineups/${agent.uuid}`} className="btn btn-primary">Create free account</Link>
          <Link href={`/login?next=/lineups/${agent.uuid}`} className="btn btn-ghost">Sign in</Link>
        </div>
        <Link href={`/lineups/global?agent=${agent.uuid}`} className={styles.link}>See {agent.name} lineups from other players</Link>
      </section>
    );
  }

  const open = rows.find((row) => row.id === openId);
  const starred = rows.filter((row) => row.starred).length;
  const filters: Array<{ key: string; text: string; count: number; on: boolean; view: View }> = [
    { key: 'all', text: 'All', count: rows.length, on: view.type === 'all', view: { type: 'all' } },
    ...(starred || view.type === 'starred' ? [{ key: 'starred', text: 'Starred', count: starred, on: view.type === 'starred', view: { type: 'starred' } as View }] : []),
    ...(folders.length > 1 ? folders.map((name) => ({ key: `folder-${name}`, text: name, count: rows.filter((row) => folderOf(row) === name).length, on: view.type === 'folder' && view.name === name, view: { type: 'folder', name } as View })) : []),
  ];

  return (
    <div>
      {rows.length > 0 && (
        <>
          <div className={styles.tools}>
            {ordering ? (
              <>
                <p className="flex-1 text-[15px] text-ink-2">Drag the lines to change the order.</p>
                <button type="button" className="btn btn-primary" onClick={() => setOrdering(false)}>Done</button>
              </>
            ) : (
              <>
                <label className={styles.search}>
                  <span className="sr-only">Search {agent.name} lineups</span>
                  <Icon name="search" size={18} />
                  <input className="field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your lineups" />
                </label>
                <button type="button" className={`btn btn-primary ${styles.add}`} onClick={() => setSheet('new')} aria-label="Add lineup"><Icon name="plus" size={20} /><span>Add lineup</span></button>
              </>
            )}
          </div>
          {!ordering && (
            <div className={styles.filters}>
              <div className={`${styles.filterRow} no-scrollbar`} role="group" aria-label="Filter lineups">
                {filters.map((item) => (
                  <button key={item.key} type="button" className="chip" aria-pressed={item.on} onClick={() => setView(item.on ? { type: 'all' } : item.view)}>
                    {item.text} <span className={styles.chipCount}>{item.count}</span>
                  </button>
                ))}
              </div>
              {filtered.length > 1 && (
                <button type="button" className={styles.link} onClick={() => { setQuery(''); setOrdering(true); }}>Reorder</button>
              )}
            </div>
          )}
        </>
      )}

      {error && <p role="alert" className={styles.alert}>{error}</p>}

      {!ready || loading ? (
        <ul className={styles.cards} aria-label="Loading">
          {[0, 1, 2].map((key) => <li key={key} className={styles.ghost} />)}
        </ul>
      ) : rows.length === 0 ? (
        !error && (
          <section className={styles.welcome}>
            <h2>Your first {agent.name} lineup</h2>
            <p>Add a clip or a few photos, pick the map, give it a name. That&apos;s it.</p>
            <button type="button" className="btn btn-primary mt-7" onClick={() => setSheet('new')}>Add lineup</button>
            <Link href={`/lineups/global?agent=${agent.uuid}`} className={styles.link}>See {agent.name} lineups from other players</Link>
          </section>
        )
      ) : filtered.length === 0 ? (
        <section className={styles.welcome}>
          <h2>No matches</h2>
          <p>Try another word, or look in all your {agent.name} lineups.</p>
          <button type="button" className="btn btn-ghost mt-7" onClick={() => { setQuery(''); setView({ type: 'all' }); }}>Show all</button>
        </section>
      ) : (
        sections.map((section) => (
          <section key={section.name || 'list'} aria-label={section.name || 'Lineups'} className={styles.group}>
            {section.name && <h2 className={styles.groupTitle}>{section.name}</h2>}
            {ordering ? (
              <ReorderList items={section.items} urls={urls} onCommit={(ids) => reorder(section.items, ids)} />
            ) : (
              <ul className={styles.cards}>
                {section.items.map((row) => (
                  <li key={row.id}>
                    <LineupTile row={row} title={row.title} urls={urls} onOpen={() => setOpenId(row.id)}>
                      <button type="button" className={`${styles.round} ${styles.star}`} aria-pressed={row.starred} aria-label={row.starred ? `Remove star from ${row.title}` : `Star ${row.title}`} onClick={() => patch(row.id, { starred: !row.starred })}>
                        <StarIcon on={row.starred} />
                      </button>
                    </LineupTile>
                    <div className={styles.cardText}>
                      <div className="min-w-0 flex-1">
                        <h3>{row.title}</h3>
                        <Caption parts={[row.map !== section.name && row.map, row.folder && row.folder !== row.map && row.folder !== section.name && row.folder, row.is_public && 'Shared', row.note]} />
                      </div>
                      <Menu
                        label={`More for ${row.title}`}
                        items={[
                          { text: 'Edit', act: () => setSheet(row) },
                          { text: row.is_public ? 'Make private' : 'Share to Global', act: () => patch(row.id, { is_public: !row.is_public }) },
                          { text: 'Delete', act: () => remove(row), bad: true },
                        ]}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}

      {rows.length > 0 && !ordering && (
        <p className={styles.foot}>
          <Icon name="lock" size={16} /> Only you can see these unless you share one. <Link href={`/lineups/global?agent=${agent.uuid}`}>{agent.name} on Global</Link>
        </p>
      )}

      {open && (
        <Viewer
          key={open.id}
          row={open}
          title={open.title}
          caption={[open.map, open.folder && open.folder !== open.map && open.folder, open.is_public ? 'Shared' : 'Only you'].filter(Boolean).join(' · ')}
          note={open.note}
          urls={urls}
          onClose={() => setOpenId(null)}
          actions={
            <>
              <button type="button" className={styles.round} aria-pressed={open.starred} aria-label={open.starred ? 'Remove star' : 'Star'} onClick={() => patch(open.id, { starred: !open.starred })}><StarIcon on={open.starred} /></button>
              <button type="button" className={styles.pill} onClick={() => { setOpenId(null); setSheet(open); }}>Edit</button>
            </>
          }
        />
      )}

      {sheet && session && (
        <SaveSheet
          key={sheet === 'new' ? 'new' : sheet.id}
          agent={agent}
          maps={maps}
          folders={folders.filter((name) => name !== UNSORTED)}
          row={sheet === 'new' ? undefined : sheet}
          cover={sheet === 'new' ? undefined : urls[(sheet.kind === 'video' ? sheet.poster : sheet.media[0]) ?? '']}
          startMap={view.type === 'folder' && maps.some((map) => map.name === view.name) ? view.name : ''}
          startFolder={view.type === 'folder' && view.name !== UNSORTED && !maps.some((map) => map.name === view.name) ? view.name : ''}
          top={rows.length ? Math.min(...rows.map((row) => row.position)) - 1 : 0}
          userId={session.user.id}
          author={(session.user.user_metadata?.display_name || session.user.user_metadata?.full_name || 'Player').slice(0, 40)}
          onClose={() => setSheet(null)}
          onChange={patch}
          onSaved={async (row) => {
            setSheet(null);
            setQuery('');
            setView((now) => (now.type === 'folder' && now.name === folderOf(row) ? now : { type: 'all' }));
            setRows((current) => [row, ...current]);
            setSaid(`Saved to ${folderOf(row)}`);
            const signed = await signedUrls(filesOf(row)).catch(() => ({}));
            setUrls((current) => ({ ...current, ...signed }));
          }}
        />
      )}

      <div role="status" className={styles.toast} data-on={said ? '' : undefined}>{said && <><Icon name="check" size={18} />{said}</>}</div>
    </div>
  );
}
