'use client';

import Link from 'next/link';
import { type FormEvent, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { db, useSession } from '@/lib/auth';
import { PHOTO_MAX, VIDEO_MAX_BYTES, VIDEO_MAX_SECONDS, MediaError, extFor, probeVideo, shrinkPhoto, shrinkVideo, videoPoster } from '@/lib/media';
import { removeFiles, signedUrls, uploadFile } from '@/lib/storage';
import { track } from '@/lib/analytics';
import { LineupMedia, Lightbox } from './LineupMedia';

export type LineupAgent = { uuid: string; name: string; icon: string; color: string };

export type Lineup = {
  id: string;
  agent: string;
  map: string;
  title: string;
  folder: string | null;
  note: string | null;
  kind: 'video' | 'photos';
  media: string[];
  poster: string | null;
  is_public: boolean;
  author: string | null;
  starred: boolean;
  position: number;
  created_at: string;
};

type View = { type: 'all' } | { type: 'starred' } | { type: 'folder'; name: string };
const UNSORTED = 'Unsorted';
const label = 'block text-[10.5px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase';

function uid() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function Star({ on }: { on: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" strokeLinejoin="round" />
    </svg>
  );
}

function Grip() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {[6, 12, 18].map((y) => (
        <g key={y}>
          <circle cx="9" cy={y} r="1.6" />
          <circle cx="15" cy={y} r="1.6" />
        </g>
      ))}
    </svg>
  );
}

export function LineupLibrary({ agent, maps }: { agent: LineupAgent; maps: string[] }) {
  const { session, ready } = useSession();
  const [rows, setRows] = useState<Lineup[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>({ type: 'all' });
  const [adding, setAdding] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    setLoading(true);
    // Everyone's shared lineups can be read too, so ask for this player's only.
    db<Lineup[]>(`lineups?select=*&user_id=eq.${encodeURIComponent(session.user.id)}&agent=eq.${encodeURIComponent(agent.uuid)}&order=position.asc,created_at.desc`)
      .then(async (list) => {
        if (!alive) return;
        setRows(list);
        const signed = await signedUrls(list.flatMap((row) => [...row.media, ...(row.poster ? [row.poster] : [])])).catch(() => ({}));
        if (alive) setUrls(signed);
      })
      .catch(() => alive && setError('Could not load your lineups. Try again in a moment.'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [session, agent.uuid]);

  const folders = useMemo(() => {
    const names = new Set<string>();
    rows.forEach((row) => row.folder && names.add(row.folder));
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (view.type === 'starred' && !row.starred) return false;
      if (view.type === 'folder' && (row.folder ?? UNSORTED) !== view.name) return false;
      if (!q) return true;
      return [row.title, row.map, row.folder ?? '', row.note ?? ''].some((text) => text.toLowerCase().includes(q));
    });
  }, [rows, query, view]);

  const sections = useMemo(() => {
    if (view.type !== 'all' || query.trim()) return [{ name: '', items: filtered }];
    const groups = new Map<string, Lineup[]>();
    for (const row of filtered) {
      const key = row.folder ?? UNSORTED;
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => (a === UNSORTED ? 1 : b === UNSORTED ? -1 : a.localeCompare(b)))
      .map(([name, items]) => ({ name, items }));
  }, [filtered, view, query]);

  async function patch(id: string, body: Partial<Lineup>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...body } : row)));
    try {
      const [saved] = await db<Lineup[]>(`lineups?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) });
      if (saved) setRows((current) => current.map((row) => (row.id === id ? { ...row, ...saved } : row)));
      if (body.is_public && saved && !saved.is_public) setError('This lineup was hidden from Global after reports from other players, so it stays private.');
      else if (body.is_public) track('lineup_share', { map: saved?.map ?? '' });
    } catch {
      setError('Could not save that change. Refresh and try again.');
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
    setRows((current) => current.filter((item) => item.id !== row.id));
    try {
      await db(`lineups?id=eq.${row.id}`, { method: 'DELETE' });
      await removeFiles([...row.media, ...(row.poster ? [row.poster] : [])]);
    } catch {
      setError('Could not delete that lineup. Refresh and try again.');
    }
  }

  if (!ready) return <div className="panel h-48 animate-pulse" aria-label="Loading" />;

  if (!session) {
    return (
      <section className="panel relative overflow-hidden p-8 text-center sm:p-12">
        <h2 className="display text-5xl text-[#f3f1ec]">Save your {agent.name} lineups</h2>
        <p className="mx-auto mt-3 max-w-md leading-7 text-[#a3acb8]">
          Upload short clips or a few screenshots, sort them into folders, star your favorites and find any of them in seconds. Share the best ones to Global.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/login?next=/lineups/${agent.uuid}`} className="btn btn-primary">Sign in</Link>
          <Link href={`/signup?next=/lineups/${agent.uuid}`} className="btn btn-ghost">Create free account</Link>
        </div>
        <Link href={`/lineups/global?agent=${agent.uuid}`} className="mt-5 inline-block text-sm font-semibold text-[#ff6b77] hover:underline">Browse public {agent.name} lineups</Link>
      </section>
    );
  }

  const starred = rows.filter((row) => row.starred).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">Search lineups</span>
          <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8b94a1]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <input className="field pl-10" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${agent.name} lineups`} />
        </label>
        <button type="button" onClick={() => setAdding((open) => !open)} className="btn btn-primary cursor-pointer" aria-expanded={adding}>
          {adding ? 'Close' : '+ Add lineup'}
        </button>
        <Link href={`/lineups/global?agent=${agent.uuid}`} className="btn btn-ghost">Global {agent.name} lineups</Link>
      </div>

      {adding && (
        <AddLineup
          agent={agent}
          suggestions={[...new Set([...folders, ...maps])]}
          defaultFolder={view.type === 'folder' && view.name !== UNSORTED ? view.name : ''}
          top={rows.length ? Math.min(...rows.map((row) => row.position)) - 1 : 0}
          userId={session.user.id}
          author={(session.user.user_metadata?.display_name || session.user.user_metadata?.full_name || 'Player').slice(0, 40)}
          maps={maps}
          onDone={async (row) => {
            setRows((current) => [row, ...current]);
            setAdding(false);
            const signed = await signedUrls([...row.media, ...(row.poster ? [row.poster] : [])]).catch(() => ({}));
            setUrls((current) => ({ ...current, ...signed }));
          }}
        />
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter lineups">
        <button type="button" className="chip shrink-0 cursor-pointer" aria-pressed={view.type === 'all'} onClick={() => setView({ type: 'all' })}>
          All <span className="opacity-60">{rows.length}</span>
        </button>
        <button type="button" className="chip shrink-0 cursor-pointer" aria-pressed={view.type === 'starred'} onClick={() => setView({ type: 'starred' })}>
          ★ Starred <span className="opacity-60">{starred}</span>
        </button>
        {[...folders, ...(rows.some((row) => !row.folder) && folders.length ? [UNSORTED] : [])].map((name) => (
          <button key={name} type="button" className="chip shrink-0 cursor-pointer" aria-pressed={view.type === 'folder' && view.name === name} onClick={() => setView({ type: 'folder', name })}>
            {name} <span className="opacity-60">{rows.filter((row) => (row.folder ?? UNSORTED) === name).length}</span>
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="border border-[#f6b545]/40 bg-[#f6b545]/10 px-4 py-3 text-sm text-[#f6d28a]">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((key) => <div key={key} className="panel aspect-video animate-pulse" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <h2 className="display text-4xl text-[#f3f1ec]">No lineups yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8f98a5]">Add a clip of up to {VIDEO_MAX_SECONDS} seconds, or up to {PHOTO_MAX} screenshots that show where to stand and aim.</p>
          {!adding && <button type="button" onClick={() => setAdding(true)} className="btn btn-primary mt-6 cursor-pointer">+ Add your first lineup</button>}
        </div>
      ) : filtered.length === 0 ? (
        <p className="panel px-6 py-10 text-center text-[#8f98a5]">Nothing matches that. Try another word or folder.</p>
      ) : (
        sections.map((section) => (
          <section key={section.name || 'list'} aria-label={section.name || 'Lineups'}>
            {section.name && (
              <h2 className="mb-3 flex items-baseline gap-3">
                <span className="display text-3xl text-[#f3f1ec]">{section.name}</span>
                <span className="text-xs text-[#8b94a1]">{section.items.length}</span>
              </h2>
            )}
            <Sortable
              items={section.items}
              onCommit={(ids) => reorder(section.items, ids)}
              render={(row, grip, dragging, move) => (
                <LineupCard
                  row={row}
                  urls={urls}
                  grip={grip}
                  dragging={dragging}
                  suggestions={[...new Set([...folders, ...maps])]}
                  onStar={() => patch(row.id, { starred: !row.starred })}
                  maps={maps}
                  onSave={(changes) => patch(row.id, changes)}
                  onDelete={() => remove(row)}
                  onMove={move}
                  onOpen={setLightbox}
                />
              )}
            />
          </section>
        ))
      )}

      <p className="text-xs leading-5 text-[#8b94a1]">
        Only you can see your lineups unless you share one to Global. Drag the dots on a card to change the order.
      </p>

      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}

type GripProps = { onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void };

function Sortable({
  items,
  onCommit,
  render,
}: {
  items: Lineup[];
  onCommit: (ids: string[]) => void;
  render: (row: Lineup, grip: GripProps, dragging: boolean, move: (step: -1 | 1) => void) => React.ReactNode;
}) {
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const nodes = useRef(new Map<string, HTMLLIElement>());
  const ids = order ?? items.map((row) => row.id);
  const byId = new Map(items.map((row) => [row.id, row]));

  function start(id: string, event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    let current = items.map((row) => row.id);
    setOrder(current);
    setDragId(id);
    const moveTo = (y: number) => {
      const others = current.filter((key) => key !== id);
      let index = others.length;
      for (let i = 0; i < others.length; i += 1) {
        const rect = nodes.current.get(others[i]!)?.getBoundingClientRect();
        if (rect && y < rect.top + rect.height / 2) {
          index = i;
          break;
        }
      }
      const next = [...others.slice(0, index), id, ...others.slice(index)];
      if (next.join() !== current.join()) {
        current = next;
        setOrder(next);
      }
    };
    const onMove = (move: PointerEvent) => moveTo(move.clientY);
    const onUp = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
      setDragId(null);
      setOrder(null);
      if (current.join() !== items.map((row) => row.id).join()) onCommit(current);
    };
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onUp);
  }

  function step(id: string, delta: -1 | 1) {
    const list = items.map((row) => row.id);
    const index = list.indexOf(id);
    const swap = index + delta;
    if (swap < 0 || swap >= list.length) return;
    [list[index], list[swap]] = [list[swap]!, list[index]!];
    onCommit(list);
  }

  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {ids.map((id) => {
        const row = byId.get(id);
        if (!row) return null;
        return (
          <li
            key={id}
            ref={(node) => {
              if (node) nodes.current.set(id, node);
              else nodes.current.delete(id);
            }}
          >
            {render(row, { onPointerDown: (event) => start(id, event) }, dragId === id, (delta) => step(id, delta))}
          </li>
        );
      })}
    </ul>
  );
}

function LineupCard({
  row,
  urls,
  grip,
  dragging,
  suggestions,
  maps,
  onStar,
  onSave,
  onDelete,
  onMove,
  onOpen,
}: {
  row: Lineup;
  urls: Record<string, string>;
  grip: GripProps;
  dragging: boolean;
  suggestions: string[];
  maps: string[];
  onStar: () => void;
  onSave: (changes: Partial<Lineup>) => void;
  onDelete: () => void;
  onMove: (step: -1 | 1) => void;
  onOpen: (url: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const listId = `folders-${row.id}`;
  return (
    <article className={`panel overflow-hidden transition-[border-color,opacity] ${dragging ? 'border-[#ff4655] opacity-80' : ''}`}>
      <div className="relative">
        <LineupMedia kind={row.kind} media={row.media} poster={row.poster} urls={urls} onOpen={onOpen} />
        {row.is_public && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-[#3fd8b5] px-2.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-[#06130f] uppercase">Public</span>
        )}
      </div>
      {editing ? (
        <form
          className="space-y-3 p-4"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const title = String(data.get('title') ?? '').trim().slice(0, 80);
            const map = String(data.get('map') ?? '').trim().slice(0, 40);
            const folder = String(data.get('folder') ?? '').trim().slice(0, 40);
            if (!title || !map) return;
            onSave({ title, map, folder: folder || null, is_public: data.get('public') === 'on' });
            setEditing(false);
          }}
        >
          <label className={label}>Name<input name="title" defaultValue={row.title} className="field mt-2" required maxLength={80} /></label>
          <label className={label}>Map
            <select name="map" defaultValue={row.map} className="field mt-2" required>
              {[...new Set([row.map, ...maps])].map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className={label}>Folder
            <input name="folder" defaultValue={row.folder ?? ''} list={listId} className="field mt-2" maxLength={40} placeholder="No folder" />
            <datalist id={listId}>{suggestions.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
          <ShareToggle defaultChecked={row.is_public} />
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary cursor-pointer">Save</button>
            <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost cursor-pointer">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="flex items-start gap-2 p-3">
          <button
            type="button"
            {...grip}
            aria-label={`Drag to reorder ${row.title}`}
            className="mt-0.5 grid size-9 shrink-0 cursor-grab touch-none place-items-center text-[#8b94a1] select-none hover:text-white active:cursor-grabbing"
          >
            <Grip />
          </button>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-[#eef0f3]">{row.title}</h3>
            <p className="mt-0.5 truncate text-xs text-[#7c8592]">
              {row.map}
              {row.folder && row.folder !== row.map ? ` · ${row.folder}` : ''} · {row.kind === 'video' ? 'Clip' : `${row.media.length} ${row.media.length === 1 ? 'photo' : 'photos'}`}
            </p>
            {row.note && <p className="mt-1.5 line-clamp-2 text-sm text-[#a3acb8]">{row.note}</p>}
          </div>
          <button type="button" onClick={onStar} aria-pressed={row.starred} aria-label={row.starred ? 'Remove star' : 'Star this lineup'} className={`grid size-9 shrink-0 cursor-pointer place-items-center ${row.starred ? 'text-[#fad663]' : 'text-[#8b94a1] hover:text-white'}`}>
            <span key={String(row.starred)} className={row.starred ? 'pop' : undefined}><Star on={row.starred} /></span>
          </button>
          <details className="relative shrink-0">
            <summary className="grid size-9 cursor-pointer list-none place-items-center text-xl leading-none text-[#8f98a5] hover:text-white" aria-label="More options">⋯</summary>
            <div className="glass glass-thick pop-menu absolute right-0 bottom-10 z-10 w-48 origin-bottom-right overflow-hidden p-1.5 text-sm">
              {([
                ['Edit', () => setEditing(true)],
                [row.is_public ? 'Make private' : 'Share to Global', () => onSave({ is_public: !row.is_public })],
                ['Move up', () => onMove(-1)],
                ['Move down', () => onMove(1)],
              ] as Array<[string, () => void]>).map(([text, action]) => (
                <button
                  key={text}
                  type="button"
                  onClick={(event) => {
                    (event.currentTarget.closest('details') as HTMLDetailsElement).open = false;
                    action();
                  }}
                  className="block w-full cursor-pointer rounded-2xl px-3 py-2 text-left text-[#d5dae0] hover:bg-white/5"
                >
                  {text}
                </button>
              ))}
              <button type="button" onClick={onDelete} className="block w-full cursor-pointer rounded-2xl px-3 py-2 text-left text-[#ff6b77] hover:bg-white/5">Delete</button>
            </div>
          </details>
        </div>
      )}
    </article>
  );
}

function ShareToggle({ defaultChecked = false }: { defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border border-white/10 bg-white/[0.02] p-3">
      <input type="checkbox" name="public" defaultChecked={defaultChecked} className="switch mt-0.5" />
      <span>
        <span className="block text-sm font-semibold text-[#eef0f3]">Share to Global</span>
        <span className="block text-xs leading-5 text-[#7c8592]">Anyone can find it in Global, with your display name. You can make it private again any time.</span>
      </span>
    </label>
  );
}

function AddLineup({
  agent,
  suggestions,
  defaultFolder,
  top,
  userId,
  author,
  maps,
  onDone,
}: {
  agent: LineupAgent;
  suggestions: string[];
  defaultFolder: string;
  top: number;
  userId: string;
  author: string;
  maps: string[];
  onDone: (row: Lineup) => void;
}) {
  const [kind, setKind] = useState<'video' | 'photos'>('video');
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const running = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current) return;
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') ?? '').trim().slice(0, 80);
    const map = String(data.get('map') ?? '').trim().slice(0, 40);
    const folder = (String(data.get('folder') ?? '').trim() || map).slice(0, 40) || null;
    const note = String(data.get('note') ?? '').trim().slice(0, 300) || null;
    const isPublic = data.get('public') === 'on';
    setError('');
    if (!title) return setError('Give this lineup a name.');
    if (!map) return setError('Pick the map.');
    if (!files.length) return setError(kind === 'video' ? 'Pick a video.' : 'Pick at least one photo.');
    running.current = true;
    setBusy(true);
    const id = uid();
    const uploaded: string[] = [];
    let posterPath: string | null = null;
    try {
      const blobs: Blob[] = [];
      let poster: Blob | null = null;
      if (kind === 'video') {
        const file = files[0]!;
        const info = await probeVideo(file);
        if (info.seconds > VIDEO_MAX_SECONDS + 0.5) throw new MediaError(`This clip is ${Math.round(info.seconds)} seconds. Keep it to ${VIDEO_MAX_SECONDS} seconds or less.`);
        const short = Math.min(info.width, info.height);
        const small = file.type === 'video/mp4' && file.size <= 15 * 1024 * 1024 && short <= 1080;
        setPreparing(true);
        if (small) {
          blobs.push(file);
          setStatus('Preparing clip…');
          poster = await videoPoster(file, stage.current);
        } else {
          setStatus('Shrinking clip… 0%');
          try {
            const result = await shrinkVideo(file, (done) => setStatus(`Shrinking clip… ${Math.round(done * 100)}%`), stage.current);
            blobs.push(result.blob);
            poster = result.poster;
          } catch (problem) {
            if (file.size > VIDEO_MAX_BYTES) throw problem;
            blobs.push(file);
            poster = await videoPoster(file, stage.current);
          }
        }
        setPreparing(false);
      } else {
        setStatus('Preparing photos…');
        for (const file of files.slice(0, PHOTO_MAX)) blobs.push(await shrinkPhoto(file));
      }
      for (let i = 0; i < blobs.length; i += 1) {
        const path = `${userId}/${agent.uuid}/${id}/${i + 1}.${extFor(blobs[i]!)}`;
        await uploadFile(path, blobs[i]!, (done) => setStatus(`Uploading${blobs.length > 1 ? ` ${i + 1} of ${blobs.length}` : ''}… ${Math.round(done * 100)}%`));
        uploaded.push(path);
      }
      if (poster) {
        posterPath = `${userId}/${agent.uuid}/${id}/poster.jpg`;
        await uploadFile(posterPath, poster).catch(() => {
          posterPath = null;
        });
        if (posterPath) uploaded.push(posterPath);
      }
      setStatus('Saving…');
      const [row] = await db<Lineup[]>('lineups', {
        method: 'POST',
        body: JSON.stringify({ id, agent: agent.uuid, map, title, folder, note, kind, media: uploaded.filter((path) => path !== posterPath), poster: posterPath, is_public: isPublic, author, position: top }),
      });
      if (!row) throw new Error();
      track('lineup_save', { kind, map, shared: isPublic });
      onDone(row);
    } catch (problem) {
      await removeFiles(uploaded);
      setError(problem instanceof Error && problem.message ? problem.message : 'Could not save this lineup. Try again.');
    } finally {
      running.current = false;
      setPreparing(false);
      setBusy(false);
      setStatus('');
    }
  }

  return (
    <form onSubmit={submit} className="rise panel relative space-y-4 p-5 sm:p-6">
      <span aria-hidden="true" className="absolute top-0 left-6 h-0.5 w-10" style={{ background: agent.color }} />
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>Name
          <input name="title" className="field mt-2" required maxLength={80} placeholder="e.g. A site smoke from spawn" disabled={busy} />
        </label>
        <label className={label}>Map
          <select name="map" className="field mt-2" required defaultValue={maps.includes(defaultFolder) ? defaultFolder : ''} disabled={busy}>
            <option value="" disabled>Pick a map</option>
            {maps.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className={label}>Folder (optional)
          <input name="folder" className="field mt-2" list="lineup-folders" maxLength={40} defaultValue={maps.includes(defaultFolder) ? '' : defaultFolder} placeholder="Same as the map" disabled={busy} />
          <datalist id="lineup-folders">{suggestions.map((name) => <option key={name} value={name} />)}</datalist>
        </label>
      </div>
      <div>
        <span className={label}>Type</span>
        <div className="segment glass mt-2" data-lens="" role="group" aria-label="Lineup type">
          {(['video', 'photos'] as const).map((value) => (
            <button key={value} type="button" disabled={busy} aria-pressed={kind === value} onClick={() => { setKind(value); setFiles([]); setError(''); }}>
              {value === 'video' ? 'Video' : 'Photos'}
            </button>
          ))}
        </div>
      </div>
      <label className={label}>{kind === 'video' ? 'Clip' : `Photos (up to ${PHOTO_MAX})`}
        <input
          key={kind}
          type="file"
          disabled={busy}
          className="field mt-2 cursor-pointer file:mr-3 file:cursor-pointer file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white"
          accept={kind === 'video' ? 'video/mp4,video/quicktime,video/webm,video/*' : 'image/*'}
          multiple={kind === 'photos'}
          onChange={(event) => {
            const list = [...(event.target.files ?? [])];
            if (kind === 'photos' && list.length > PHOTO_MAX) setError(`Only the first ${PHOTO_MAX} photos will be used.`);
            else setError('');
            setFiles(kind === 'photos' ? list.slice(0, PHOTO_MAX) : list.slice(0, 1));
          }}
        />
        <span className="mt-2 block text-[12px] font-normal tracking-normal text-[#7c8592] normal-case">
          {kind === 'video'
            ? `Up to ${VIDEO_MAX_SECONDS} seconds. Big clips are shrunk to 720p on your device first, without sound. Keep this screen open while it plays through once.`
            : 'Add them in order: where to stand, where to aim, where it lands.'}
        </span>
      </label>
      <div ref={stage} className={preparing ? 'overflow-hidden border border-white/10' : 'hidden'} aria-hidden="true" />
      <label className={label}>Note (optional)
        <textarea name="note" className="field mt-2 min-h-20" maxLength={300} placeholder="e.g. Jump throw, aim at the top of the antenna" disabled={busy} />
      </label>
      <ShareToggle />
      {error && <p role="alert" className="text-sm text-[#f6b545]">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full cursor-pointer disabled:cursor-wait disabled:opacity-60 sm:w-auto">
        {busy ? status || 'Working…' : 'Save lineup'}
      </button>
    </form>
  );
}
