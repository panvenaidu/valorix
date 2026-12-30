'use client';

import { useEffect, useRef } from 'react';
import { track } from '@/lib/analytics';

/** Shows a lineup's clip, with its poster so nothing downloads until play, or its photos as steps. */
export function LineupMedia({
  kind,
  media,
  poster,
  urls,
  onOpen,
}: {
  kind: 'video' | 'photos';
  media: string[];
  poster: string | null;
  urls: Record<string, string>;
  onOpen: (url: string) => void;
}) {
  if (kind === 'video') {
    const src = urls[media[0]!];
    return src ? (
      <video
        src={src}
        poster={poster ? urls[poster] : undefined}
        controls
        playsInline
        preload="none"
        loop={false}
        aria-label="Lineup clip"
        onPlay={() => track('video_play', { kind: 'lineup' })}
        className="aspect-video w-full bg-black"
      />
    ) : (
      <div className="grid aspect-video place-items-center bg-black text-sm text-[#8b94a1]">Loading clip…</div>
    );
  }
  return (
    <div className="no-scrollbar flex aspect-video snap-x snap-mandatory overflow-x-auto bg-black">
      {media.map((path, index) => (
        <button key={path} type="button" onClick={() => urls[path] && onOpen(urls[path]!)} className="relative h-full w-full shrink-0 cursor-zoom-in snap-center">
          {urls[path] ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed storage link
            <img src={urls[path]} alt={`Step ${index + 1}`} className="h-full w-full object-contain" loading="lazy" />
          ) : (
            <span className="grid h-full place-items-center text-sm text-[#8b94a1]">Loading…</span>
          )}
          {media.length > 1 && (
            <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-bold tracking-[0.12em] text-white uppercase">
              Step {index + 1}/{media.length} · swipe
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const open = Boolean(src);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [open]);
  if (!src) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Photo" className="fade-in fixed inset-0 z-[80] grid place-items-center bg-black/90 p-4" onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
      <img src={src} alt="Lineup step, full size" className="pop max-h-full max-w-full object-contain" />
      <button ref={close} type="button" className="btn btn-ghost absolute top-4 right-4 cursor-pointer" onClick={onClose}>Close</button>
    </div>
  );
}
