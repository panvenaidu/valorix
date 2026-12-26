'use client';

import Link from 'next/link';
import { type FormEvent, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { db, useSession } from '@/lib/auth';
import { PHOTO_MAX, VIDEO_MAX_BYTES, VIDEO_MAX_SECONDS, MediaError, extFor, probeVideo, shrinkPhoto, shrinkVideo } from '@/lib/media';
import { removeFiles, signedUrls, uploadFile } from '@/lib/storage';

export type LineupAgent = { uuid: string; name: string; icon: string; color: string };

type Lineup = {
  id: string;
  agent: string;
  title: string;
  folder: string | null;
  note: string | null;
  kind: 'video' | 'photos';
  media: string[];
  starred: boolean;
  position: number;
  created_at: string;
};

type View = { type: 'all' } | { type: 'starred' } | { type: 'folder'; name: string };
const UNSORTED = 'Unsorted';
const label = 'block text-[10.5px] font-bold tracking-[0.16em] text-[#6f7885] uppercase';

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
    db<Lineup[]>(`lineups?select=*&agent=eq.${encodeURIComponent(agent.uuid)}&order=position.asc,created_at.desc`)
      .then(async (list) => {
        if (!alive) return;
        setRows(list);
        const signed = await signedUrls(list.flatMap((row) => row.media)).catch(() => ({}));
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
      return [row.title, row.folder ?? '', row.note ?? ''].some((text) => text.toLowerCase().includes(q));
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
      await db(`lineups?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) });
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
      await removeFiles(row.media);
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
          Upload short clips or a few screenshots, sort them into folders like Ascent or Lotus, star your favorites and find any of them in seconds.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/login?next=/lineups/${agent.uuid}`} className="btn btn-primary">Sign in</Link>
          <Link href={`/signup?next=/lineups/${agent.uuid}`} className="btn btn-ghost">Create free account</Link>
        </div>
      </section>
    );
  }

  const starred = rows.filter((row) => row.starred).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">Search lineups</span>
          <svg className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6f7885]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <input className="field pl-10" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${agent.name} lineups`} />
        </label>
        <button type="button" onClick={() => setAdding((open) => !open)} className="btn btn-primary cursor-pointer" aria-expanded={adding}>
          {adding ? 'Close' : '+ Add lineup'}
        </button>
      </div>

      {adding && (
        <AddLineup
          agent={agent}
          suggestions={[...new Set([...folders, ...maps])]}
          defaultFolder={view.type === 'folder' && view.name !== UNSORTED ? view.name : ''}
          top={rows.length ? Math.min(...rows.map((row) => row.position)) - 1 : 0}
          userId={session.user.id}
          onDone={async (row) => {
            setRows((current) => [row, ...current]);
            setAdding(false);
            const signed = await signedUrls(row.media).catch(() => ({}));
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
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
                <span className="text-xs text-[#6f7885]">{section.items.length}</span>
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
                  onSave={(title, folder) => patch(row.id, { title, folder })}
                  onDelete={() => remove(row)}
                  onMove={move}
                  onOpen={setLightbox}
                />
              )}
            />
          </section>
        ))
      )}

      <p className="text-xs leading-5 text-[#6f7885]">
        Only you can see your lineups. Drag the dots on a card to change the order.
      </p>

      {lightbox && (
        <div role="dialog" aria-modal="true" aria-label="Photo" className="fixed inset-0 z-[80] grid place-items-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
          <img src={lightbox} alt="" className="max-h-full max-w-full object-contain" />
          <button type="button" className="btn btn-ghost absolute top-4 right-4 cursor-pointer" onClick={() => setLightbox(null)}>Close</button>
        </div>
      )}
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
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
  onStar: () => void;
  onSave: (title: string, folder: string | null) => void;
  onDelete: () => void;
  onMove: (step: -1 | 1) => void;
  onOpen: (url: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const listId = `folders-${row.id}`;
  return (
    <article className={`panel overflow-hidden transition-[border-color,opacity] ${dragging ? 'border-[#ff4655] opacity-80' : ''}`}>
      <div className="relative bg-black">
        {row.kind === 'video' ? (
          urls[row.media[0]!] ? (
            <video src={urls[row.media[0]!]} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
          ) : (
            <div className="grid aspect-video place-items-center text-sm text-[#6f7885]">Loading clip…</div>
          )
        ) : (
          <div className="no-scrollbar flex aspect-video snap-x snap-mandatory overflow-x-auto">
            {row.media.map((path, index) => (
              <button key={path} type="button" onClick={() => urls[path] && onOpen(urls[path]!)} className="relative h-full w-full shrink-0 cursor-zoom-in snap-center">
                {urls[path] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed storage link
                  <img src={urls[path]} alt={`Step ${index + 1}`} className="h-full w-full object-contain" loading="lazy" />
                ) : (
                  <span className="grid h-full place-items-center text-sm text-[#6f7885]">Loading…</span>
                )}
                {row.media.length > 1 && (
                  <span className="absolute bottom-2 left-2 bg-black/70 px-2 py-0.5 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
                    Step {index + 1}/{row.media.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      {editing ? (
        <form
          className="space-y-3 p-4"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const title = String(data.get('title') ?? '').trim().slice(0, 80);
            const folder = String(data.get('folder') ?? '').trim().slice(0, 40);
            if (!title) return;
            onSave(title, folder || null);
            setEditing(false);
          }}
        >
          <label className={label}>Name<input name="title" defaultValue={row.title} className="field mt-2" required maxLength={80} /></label>
          <label className={label}>Folder
            <input name="folder" defaultValue={row.folder ?? ''} list={listId} className="field mt-2" maxLength={40} placeholder="No folder" />
            <datalist id={listId}>{suggestions.map((name) => <option key={name} value={name} />)}</datalist>
          </label>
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
            className="mt-0.5 grid size-9 shrink-0 cursor-grab touch-none place-items-center text-[#6f7885] select-none hover:text-white active:cursor-grabbing"
          >
            <Grip />
          </button>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-[#eef0f3]">{row.title}</h3>
            <p className="mt-0.5 truncate text-xs text-[#7c8592]">
              {row.folder ?? 'No folder'} · {row.kind === 'video' ? 'Clip' : `${row.media.length} ${row.media.length === 1 ? 'photo' : 'photos'}`}
            </p>
            {row.note && <p className="mt-1.5 line-clamp-2 text-sm text-[#a3acb8]">{row.note}</p>}
          </div>
          <button type="button" onClick={onStar} aria-pressed={row.starred} aria-label={row.starred ? 'Remove star' : 'Star this lineup'} className={`grid size-9 shrink-0 cursor-pointer place-items-center ${row.starred ? 'text-[#fad663]' : 'text-[#6f7885] hover:text-white'}`}>
            <Star on={row.starred} />
          </button>
          <details className="relative shrink-0">
            <summary className="grid size-9 cursor-pointer list-none place-items-center text-xl leading-none text-[#8f98a5] hover:text-white" aria-label="More options">⋯</summary>
            <div className="absolute right-0 bottom-10 z-10 w-40 border border-white/10 bg-[#121823] py-1 text-sm shadow-xl">
              {[
                ['Rename or move', () => setEditing(true)],
                ['Move up', () => onMove(-1)],
                ['Move down', () => onMove(1)],
              ].map(([text, action]) => (
                <button key={text as string} type="button" onClick={(event) => { (event.currentTarget.closest('details') as HTMLDetailsElement).open = false; (action as () => void)(); }} className="block w-full cursor-pointer px-3 py-2 text-left text-[#d5dae0] hover:bg-white/5">
                  {text as string}
                </button>
              ))}
              <button type="button" onClick={onDelete} className="block w-full cursor-pointer px-3 py-2 text-left text-[#ff6b77] hover:bg-white/5">Delete</button>
            </div>
          </details>
        </div>
      )}
    </article>
  );
}

function AddLineup({
  agent,
  suggestions,
  defaultFolder,
  top,
  userId,
  onDone,
}: {
  agent: LineupAgent;
  suggestions: string[];
  defaultFolder: string;
  top: number;
  userId: string;
  onDone: (row: Lineup) => void;
}) {
  const [kind, setKind] = useState<'video' | 'photos'>('video');
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') ?? '').trim().slice(0, 80);
    const folder = String(data.get('folder') ?? '').trim().slice(0, 40) || null;
    const note = String(data.get('note') ?? '').trim().slice(0, 300) || null;
    setError('');
    if (!title) return setError('Give this lineup a name.');
    if (!files.length) return setError(kind === 'video' ? 'Pick a video.' : 'Pick at least one photo.');
    setBusy(true);
    const id = uid();
    const uploaded: string[] = [];
    try {
      const blobs: Blob[] = [];
      if (kind === 'video') {
        const file = files[0]!;
        const info = await probeVideo(file);
        if (info.seconds > VIDEO_MAX_SECONDS + 0.5) throw new MediaError(`This clip is ${Math.round(info.seconds)} seconds. Keep it to ${VIDEO_MAX_SECONDS} seconds or less.`);
        const short = Math.min(info.width, info.height);
        const ok = file.size <= VIDEO_MAX_BYTES && short <= 1080 && /^video\/(mp4|quicktime|webm)/.test(file.type);
        if (ok) blobs.push(file);
        else {
          setStatus('Shrinking video… 0%');
          blobs.push(await shrinkVideo(file, (done) => setStatus(`Shrinking video… ${Math.round(done * 100)}%`)));
        }
      } else {
        setStatus('Preparing photos…');
        for (const file of files.slice(0, PHOTO_MAX)) blobs.push(await shrinkPhoto(file));
      }
      for (let i = 0; i < blobs.length; i += 1) {
        const path = `${userId}/${agent.uuid}/${id}/${i + 1}.${extFor(blobs[i]!)}`;
        await uploadFile(path, blobs[i]!, (done) => setStatus(`Uploading${blobs.length > 1 ? ` ${i + 1} of ${blobs.length}` : ''}… ${Math.round(done * 100)}%`));
        uploaded.push(path);
      }
      setStatus('Saving…');
      const [row] = await db<Lineup[]>('lineups', {
        method: 'POST',
        body: JSON.stringify({ id, agent: agent.uuid, title, folder, note, kind, media: uploaded, position: top }),
      });
      if (!row) throw new Error();
      onDone(row);
    } catch (problem) {
      await removeFiles(uploaded);
      setError(problem instanceof Error && problem.message ? problem.message : 'Could not save this lineup. Try again.');
    } finally {
      setBusy(false);
      setStatus('');
    }
  }

  return (
    <form onSubmit={submit} className="panel relative space-y-4 p-5 sm:p-6">
      <span aria-hidden="true" className="absolute top-0 left-6 h-0.5 w-10" style={{ background: agent.color }} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Name
          <input name="title" className="field mt-2" required maxLength={80} placeholder="e.g. A site smoke from spawn" />
        </label>
        <label className={label}>Folder
          <input name="folder" className="field mt-2" list="lineup-folders" maxLength={40} defaultValue={defaultFolder} placeholder="e.g. Ascent" />
          <datalist id="lineup-folders">{suggestions.map((name) => <option key={name} value={name} />)}</datalist>
        </label>
      </div>
      <div>
        <span className={label}>Type</span>
        <div className="mt-2 inline-flex border border-white/10" role="group" aria-label="Lineup type">
          {(['video', 'photos'] as const).map((value) => (
            <button key={value} type="button" aria-pressed={kind === value} onClick={() => { setKind(value); setFiles([]); }} className={`cursor-pointer px-5 py-2.5 text-sm font-semibold ${kind === value ? 'bg-[#ff4655] text-white' : 'text-[#a3acb8] hover:text-white'}`}>
              {value === 'video' ? 'Video' : 'Photos'}
            </button>
          ))}
        </div>
      </div>
      <label className={label}>{kind === 'video' ? 'Clip' : `Photos (up to ${PHOTO_MAX})`}
        <input
          key={kind}
          type="file"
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
        <span className="mt-2 block normal-case tracking-normal text-[12px] font-normal text-[#7c8592]">
          {kind === 'video'
            ? `Up to ${VIDEO_MAX_SECONDS} seconds. Clips over 25 MB or above 1080p are shrunk to 720p on your device first, without sound.`
            : 'Add them in order: where to stand, where to aim, where it lands.'}
        </span>
      </label>
      <label className={label}>Note (optional)
        <textarea name="note" className="field mt-2 min-h-20" maxLength={300} placeholder="e.g. Jump throw, aim at the top of the antenna" />
      </label>
      {error && <p role="alert" className="text-sm text-[#f6b545]">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary w-full cursor-pointer disabled:cursor-wait disabled:opacity-60 sm:w-auto">
        {busy ? status || 'Working…' : 'Save lineup'}
      </button>
    </form>
  );
}
