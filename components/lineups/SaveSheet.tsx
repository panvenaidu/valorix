'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { db } from '@/lib/auth';
import type { LineupMap } from '@/lib/lineup-maps';
import { PHOTO_MAX, VIDEO_MAX_BYTES, VIDEO_MAX_SECONDS, MediaError, extFor, probeVideo, shrinkPhoto, shrinkVideo, videoPoster } from '@/lib/media';
import { removeFiles, uploadFile } from '@/lib/storage';
import { track } from '@/lib/analytics';
import { type Lineup, type LineupAgent, uid } from './lineup';
import { Icon } from './Icons';
import { MapPicker } from './MapTiles';
import { Sheet } from './Sheet';
import styles from './lineups.module.css';

export type LineupChanges = Pick<Lineup, 'title' | 'map' | 'folder' | 'note' | 'is_public'>;

type Picked = { key: string; file: File; url: string };
type Missing = 'media' | 'map' | 'title';
const ASK: Record<Missing, string> = { media: 'Add a clip or photos first.', map: 'Pick the map.', title: 'Give it a name.' };

const isVideo = (file: File) => file.type.startsWith('video/') || (!file.type && /\.(mp4|mov|m4v|webm)$/i.test(file.name));
const clock = (seconds: number) => `0:${String(Math.round(seconds)).padStart(2, '0')}`;

/** Adds a lineup, or changes a saved one when `row` is given. */
export function SaveSheet({
  agent,
  maps,
  folders,
  row,
  cover,
  startMap = '',
  startFolder = '',
  top,
  userId,
  author,
  onChange,
  onSaved,
  onClose,
}: {
  agent: LineupAgent;
  maps: LineupMap[];
  folders: string[];
  row?: Lineup;
  cover?: string;
  startMap?: string;
  startFolder?: string;
  top: number;
  userId: string;
  author: string;
  onChange: (id: string, changes: LineupChanges) => void;
  onSaved: (row: Lineup) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<Picked[]>([]);
  const [clip, setClip] = useState<{ seconds: number; width: number; height: number } | null>(null);
  const [map, setMap] = useState(row?.map ?? startMap);
  const [title, setTitle] = useState(row?.title ?? '');
  const [folder, setFolder] = useState(row ? (row.folder && row.folder !== row.map ? row.folder : '') : startFolder);
  const [note, setNote] = useState(row?.note ?? '');
  const [share, setShare] = useState(row?.is_public ?? false);
  const [missing, setMissing] = useState<Missing | null>(null);
  const [problem, setProblem] = useState('');
  const [work, setWork] = useState<{ text: string; done: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const links = useRef(new Set<string>());

  useEffect(() => {
    const all = links.current;
    return () => all.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const busy = Boolean(work);
  const kind = picked[0] && isVideo(picked[0].file) ? 'video' : 'photos';
  const ownFolders = folders.filter((name) => !maps.some((item) => item.name === name));

  function close() {
    if (busy) return;
    if ((picked.length || (title.trim() && title !== row?.title)) && !window.confirm(row ? 'Close without saving your changes?' : 'Close without saving this lineup?')) return;
    onClose();
  }

  async function add(list: File[]) {
    if (!list.length) return;
    setProblem('');
    setMissing(null);
    const hold = (file: File) => {
      const url = URL.createObjectURL(file);
      links.current.add(url);
      return { key: uid(), file, url };
    };
    const video = list.find(isVideo);
    if (video) {
      try {
        const info = await probeVideo(video);
        if (info.seconds > VIDEO_MAX_SECONDS + 0.5) throw new MediaError(`This clip is ${Math.round(info.seconds)} seconds. Trim it to ${VIDEO_MAX_SECONDS} seconds or less, then add it again.`);
        setClip(info);
        setPicked([hold(video)]);
        if (list.length > 1) setProblem('A lineup holds one clip or up to 4 photos, so only the clip was added.');
      } catch (error) {
        setProblem(error instanceof Error ? error.message : 'This video could not be read. Try an MP4 or MOV file.');
      }
      return;
    }
    const before = picked.length && kind === 'photos' ? picked : [];
    const room = PHOTO_MAX - before.length;
    setClip(null);
    setPicked([...before, ...list.slice(0, room).map(hold)]);
    if (list.length > room) setProblem(`A lineup holds up to ${PHOTO_MAX} photos, so only the first ${room === 1 ? 'one was' : `${room} were`} added.`);
  }

  function earlier(index: number) {
    setPicked((current) => {
      const next = [...current];
      [next[index - 1], next[index]] = [next[index]!, next[index - 1]!];
      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (running.current) return;
    const name = title.trim().slice(0, 80);
    const gap: Missing | null = !row && !picked.length ? 'media' : !map ? 'map' : !name ? 'title' : null;
    setMissing(gap);
    setProblem('');
    if (gap) {
      const part = form.current?.querySelector<HTMLElement>(`[data-part="${gap}"]`);
      part?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      part?.querySelector<HTMLElement>(gap === 'title' ? 'input' : 'input, button')?.focus({ preventScroll: true });
      return;
    }
    const details: LineupChanges = { title: name, map, folder: (folder.trim() || map).slice(0, 40), note: note.trim().slice(0, 300) || null, is_public: share };
    if (row) {
      onChange(row.id, details);
      onClose();
      return;
    }

    running.current = true;
    const id = uid();
    const uploaded: string[] = [];
    try {
      const blobs: Blob[] = [];
      let poster: Blob | null = null;
      if (kind === 'video') {
        const file = picked[0]!.file;
        const short = clip ? Math.min(clip.width, clip.height) : Infinity;
        const small = file.type === 'video/mp4' && file.size <= 15 * 1024 * 1024 && short <= 1080;
        setWork({ text: small ? 'Preparing clip' : 'Shrinking clip', done: 0 });
        setPlaying(true);
        if (small) {
          blobs.push(file);
          poster = await videoPoster(file, stage.current);
        } else {
          try {
            const result = await shrinkVideo(file, (done) => setWork({ text: 'Shrinking clip', done: done * 0.6 }), stage.current);
            blobs.push(result.blob);
            poster = result.poster;
          } catch (error) {
            if (file.size > VIDEO_MAX_BYTES) throw error;
            blobs.push(file);
            poster = await videoPoster(file, stage.current);
          }
        }
        setPlaying(false);
      } else {
        for (const { file } of picked) {
          setWork({ text: 'Preparing photos', done: (blobs.length / picked.length) * 0.3 });
          blobs.push(await shrinkPhoto(file));
        }
      }
      const from = kind === 'video' ? 0.6 : 0.3;
      const media: string[] = [];
      for (const [index, blob] of blobs.entries()) {
        const path = `${userId}/${agent.uuid}/${id}/${index + 1}.${extFor(blob)}`;
        const text = blobs.length > 1 ? `Uploading ${index + 1} of ${blobs.length}` : 'Uploading';
        await uploadFile(path, blob, (done) => setWork({ text, done: from + ((index + done) / blobs.length) * (0.97 - from) }));
        uploaded.push(path);
        media.push(path);
      }
      let posterPath: string | null = null;
      if (poster) {
        posterPath = `${userId}/${agent.uuid}/${id}/poster.jpg`;
        try {
          await uploadFile(posterPath, poster);
          uploaded.push(posterPath);
        } catch {
          posterPath = null;
        }
      }
      setWork({ text: 'Saving', done: 0.98 });
      const [saved] = await db<Lineup[]>('lineups', {
        method: 'POST',
        body: JSON.stringify({ id, agent: agent.uuid, ...details, kind, media, poster: posterPath, author, position: top }),
      });
      if (!saved) throw new Error();
      track('lineup_save', { kind, map, shared: share });
      onSaved(saved);
    } catch (error) {
      await removeFiles(uploaded).catch(() => undefined);
      setProblem(error instanceof Error && error.message ? error.message : 'Could not save this lineup. Try again.');
      setWork(null);
      setPlaying(false);
      running.current = false;
    }
  }

  const picker = (text: string, big: boolean) => (
    <label className={big ? styles.drop : styles.addMore}>
      <input
        type="file"
        accept="video/*,image/*"
        multiple
        disabled={busy}
        onChange={(event) => {
          void add([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
      <Icon name={big ? 'media' : 'plus'} size={big ? 34 : 22} />
      <span className={big ? 'text-[17px] font-semibold' : 'sr-only'}>{text}</span>
      {big && <span className="text-[14px] text-ink-3">One clip up to {VIDEO_MAX_SECONDS} seconds, or up to {PHOTO_MAX} photos</span>}
    </label>
  );

  return (
    <Sheet label={row ? `Edit ${row.title}` : `New ${agent.name} lineup`} onClose={close}>
      <form ref={form} onSubmit={submit} noValidate className={styles.form}>
        <div className={styles.formBar}>
          <h2>{row ? 'Edit lineup' : `New ${agent.name} lineup`}</h2>
          {!busy && <button type="button" className={styles.round} onClick={close} aria-label="Close"><Icon name="close" /></button>}
        </div>

        <div className={styles.formBody}>
          <div data-part="media">
            <div
              className={styles.media}
              onDragOver={(event) => !row && event.preventDefault()}
              onDrop={(event) => {
                if (row || busy) return;
                event.preventDefault();
                void add([...event.dataTransfer.files]);
              }}
            >
              {row ? (
                <div className={`${styles.clip} tone-dark`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
                  {cover && <img src={cover} alt="" />}
                </div>
              ) : !picked.length ? (
                picker('Add a clip or photos', true)
              ) : kind === 'video' ? (
                <div className={`${styles.clip} tone-dark`}>
                  {!playing && <video key={picked[0]!.key} src={`${picked[0]!.url}#t=0.4`} muted playsInline disableRemotePlayback preload="metadata" />}
                  {clip && !busy && <span className={styles.count}>{clock(clip.seconds)}</span>}
                </div>
              ) : (
                <ol className={styles.photos}>
                  {picked.map((item, index) => (
                    <li key={item.key} className="tone-dark">
                      {/* eslint-disable-next-line @next/next/no-img-element -- picture on this device */}
                      <img src={item.url} alt={`Step ${index + 1}`} />
                      <span className={styles.count}>{index + 1}</span>
                      {!busy && (
                        <>
                          <button type="button" className={styles.photoRemove} onClick={() => setPicked((current) => current.filter((other) => other.key !== item.key))} aria-label={`Remove photo ${index + 1}`}><Icon name="close" size={16} /></button>
                          {index > 0 && <button type="button" className={styles.photoEarlier} onClick={() => earlier(index)} aria-label={`Move photo ${index + 1} earlier`}><Icon name="back" size={16} /></button>}
                        </>
                      )}
                    </li>
                  ))}
                  {picked.length < PHOTO_MAX && !busy && <li>{picker('Add another photo', false)}</li>}
                </ol>
              )}
              {/* Phones pause clips that are off screen, so the clip plays here, in view, while it is shrunk. */}
              <div ref={stage} className={styles.stage} hidden={!playing} aria-hidden="true" />
            </div>
            {!row && picked.length > 0 && !busy && (
              <p className={styles.hint}>
                {kind === 'video' ? 'It plays through once, without sound, while it saves.' : 'In order: where to stand, where to aim, where it lands.'}{' '}
                {kind === 'video' && <button type="button" onClick={() => { setPicked([]); setClip(null); }}>Choose another</button>}
              </p>
            )}
          </div>

          <div data-part="map">
            <h3 className={styles.partTitle}>Map</h3>
            <MapPicker maps={maps} value={map} disabled={busy} onChange={(name) => { setMap(name); setMissing((gap) => (gap === 'map' ? null : gap)); }} />
          </div>

          <div data-part="title">
            <label className={styles.partTitle} htmlFor="lineup-title">Name</label>
            <input
              id="lineup-title"
              className="field"
              value={title}
              maxLength={80}
              disabled={busy}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="A site smoke from spawn"
              onChange={(event) => { setTitle(event.target.value); setMissing((gap) => (gap === 'title' ? null : gap)); }}
            />
          </div>

          <label className={styles.share}>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] text-ink">Share to Global</span>
              <span className="block text-[14px] leading-snug text-ink-3">{share ? `Anyone can see it, with the name ${author}.` : 'Off. Only you can see it.'}</span>
            </span>
            <input type="checkbox" className="switch" checked={share} disabled={busy} onChange={(event) => setShare(event.target.checked)} />
          </label>

          <details className={styles.extra} open={Boolean(row && (note || folder)) || undefined}>
            <summary>Folder and note<Icon name="next" size={18} /></summary>
            <div className={styles.extraBody}>
              <div>
                <label className={styles.partTitle} htmlFor="lineup-folder">Folder</label>
                <input id="lineup-folder" className="field" value={folder} maxLength={40} disabled={busy} autoComplete="off" placeholder={map || 'Same as the map'} onChange={(event) => setFolder(event.target.value)} />
                {ownFolders.length > 0 && (
                  <div className={styles.folderChips}>
                    {ownFolders.map((name) => (
                      <button key={name} type="button" className="chip" disabled={busy} aria-pressed={folder === name} onClick={() => setFolder(folder === name ? '' : name)}>{name}</button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className={styles.partTitle} htmlFor="lineup-note">Note</label>
                <textarea id="lineup-note" className="field min-h-24" value={note} maxLength={300} disabled={busy} placeholder="Jump throw, aim at the top of the antenna" onChange={(event) => setNote(event.target.value)} />
              </div>
            </div>
          </details>
        </div>

        <div className={styles.formEnd}>
          {(problem || missing) && <p role="alert" className={styles.problem}>{problem || ASK[missing!]}</p>}
          {work ? (
            <div role="status" className={styles.work}>
              <p><span>{work.text}</span><span>{Math.round(work.done * 100)}%</span></p>
              <span className={styles.workBar}><i style={{ transform: `scaleX(${work.done})` }} /></span>
              <p className="text-ink-3">Keep this screen open.</p>
            </div>
          ) : (
            <button type="submit" className="btn btn-primary w-full">{row ? 'Save changes' : 'Save lineup'}</button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
