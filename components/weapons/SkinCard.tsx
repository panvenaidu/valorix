'use client';

import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from 'react';
import { QuickLink } from '@/components/ui/QuickLink';
import { kit } from '@/components/catalog/kit';
import { art } from '@/lib/art';
import { ART_ORIGIN } from '@/lib/art-path.mjs';
import { TIER_FALLBACK } from '@/lib/game';
import { showcasePath } from '@/lib/showcase.mjs';
import styles from './weapons.module.css';

export type ShownSkin = { id: string; name: string; tier: number };

const TIERS = Object.values(TIER_FALLBACK);

let list: Promise<Record<string, ShownSkin[]>> | undefined;
/** Every gun's skins, asked for once and shared by all the cards. */
function allSkins() {
  list ??= fetch('/api/skins')
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error('No skins'))))
    .catch(() => {
      list = undefined; // Asks again next time.
      return {};
    });
  return list;
}

const picture = (skin: ShownSkin) => art(ART_ORIGIN + showcasePath(skin.id), 640);

type Shown = { skin: ShownSkin | null; under: ShownSkin | null; on: boolean };
type Props = { href: string; id: string; gun: string; src: string; first: boolean; hasSkins: boolean; children: ReactNode };

/**
 * One gun in the list. Pointing at it, or reaching it with the keyboard, puts on a random skin and leaving takes
 * it off again. Touch screens have no pointing, so a gun gets its skin when it is scrolled to the middle of the
 * screen and keeps it, and a button puts on another. A skin is only downloaded when it is about to be shown.
 */
export function SkinCard({ href, id, gun, src, first, hasSkins, children }: Props) {
  // `under` is the skin being replaced: it stays until the new one covers it, so the stage is never empty.
  const [{ skin, under, on }, setShown] = useState<Shown>({ skin: null, under: null, on: false });
  const card = useRef<HTMLDivElement>(null);
  const last = useRef<ShownSkin | null>(null);
  // Counts up on every show and hide, so a picture that arrives too late is dropped.
  const turn = useRef(0);

  async function show() {
    const mine = ++turn.current;
    // A pointer only passing over on its way somewhere else downloads no picture.
    const [skins] = await Promise.all([allSkins(), new Promise((done) => setTimeout(done, 60))]);
    if (mine !== turn.current) return;
    const others = (skins[id] ?? []).filter((item) => item !== last.current);
    const next = others[Math.floor(Math.random() * others.length)] ?? last.current;
    if (!next) return;
    const image = new Image();
    image.src = picture(next);
    try {
      await image.decode();
    } catch {
      return; // The plain gun stays.
    }
    if (mine !== turn.current) return;
    last.current = next;
    setShown((now) => ({ skin: next, under: now.on && now.skin !== next ? now.skin : null, on: true }));
  }

  function hide() {
    turn.current += 1;
    setShown((now) => ({ ...now, under: null, on: false }));
  }

  const latest = useRef(show);
  useEffect(() => {
    latest.current = show;
  });

  useEffect(() => {
    if (!hasSkins) return;
    // By the time the pointer reaches a gun, the list is there.
    window.addEventListener('pointermove', allSkins, { once: true, passive: true });
    return () => window.removeEventListener('pointermove', allSkins);
  }, [hasSkins]);

  useEffect(() => {
    const element = card.current;
    const calm = window.matchMedia('(hover: hover), (prefers-reduced-motion: reduce)').matches;
    if (!element || calm || !hasSkins || !('IntersectionObserver' in window)) return;
    const middle = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        middle.disconnect();
        void latest.current();
      },
      { rootMargin: '-42% 0px -42% 0px' },
    );
    // Waits for the first scroll, so opening the page downloads nothing extra.
    const start = () => middle.observe(element);
    window.addEventListener('scroll', start, { once: true, passive: true });
    return () => {
      window.removeEventListener('scroll', start);
      middle.disconnect();
    };
  }, [hasSkins]);

  const tier = skin && TIERS.find((item) => item.rank === skin.tier);
  const events = {
    onPointerEnter: (event: PointerEvent) => event.pointerType !== 'touch' && void show(),
    onPointerLeave: (event: PointerEvent) => event.pointerType !== 'touch' && !card.current?.querySelector('a:focus-visible') && hide(),
    onFocus: (event: FocusEvent) => event.target.matches('a:focus-visible') && void show(),
    onBlur: (event: FocusEvent) => event.target.matches('a') && !card.current?.matches(':hover') && hide(),
  };

  return (
    <div ref={card} className={styles.card} {...(hasSkins ? events : {})}>
      <QuickLink href={href} className={kit.item}>
        <span className={`${kit.stage} ${styles.peek}`} data-shape="wide" data-on={on ? '' : undefined} style={{ '--edition': tier?.color } as CSSProperties}>
          {/* One size only: the pictures share a scale, so a pistol looks smaller than a rifle. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
          <img src={src} alt="" loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
          {[under, skin].map(
            (item) =>
              item && (
                // eslint-disable-next-line @next/next/no-img-element -- small copy from /art, already loaded
                <img key={item.id} className={styles.skin} data-out={item === skin ? undefined : ''} src={picture(item)} alt="" />
              ),
          )}
          {skin && tier && (
            <span className={styles.skinName} aria-hidden="true">
              <i className={styles.dot} style={{ background: tier.color }} />
              {skin.name}
            </span>
          )}
        </span>
        {children}
      </QuickLink>
      {hasSkins && (
        <button
          type="button"
          className={`glass gel orb ${styles.another}`}
          aria-label={skin && on ? `${skin.name} ${gun}. Show another skin` : `Show a ${gun} skin`}
          onClick={() => void show()}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 7h3a5 5 0 0 1 4 2l4 6a5 5 0 0 0 4 2h3M3 17h3a5 5 0 0 0 4-2M14 9a5 5 0 0 1 4-2h3M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" />
          </svg>
        </button>
      )}
    </div>
  );
}
