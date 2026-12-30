'use client';

import { useId, useState } from 'react';
import { Crumbs, SectionHead } from '@/components/catalog/kit';
import { art } from '@/lib/art';
import type { SkinTier } from '@/lib/game';
import { words } from './format';
import styles from './weapons.module.css';

/** One record from /v1/weapons/skins/{uuid}, with only what this page reads. */
export type SkinRecord = {
  uuid: string;
  displayName: string;
  displayIcon?: string | null;
  contentTierUuid?: string | null;
  chromas?: Array<{ uuid: string; displayName: string; displayIcon?: string | null; fullRender?: string | null; swatch?: string | null }> | null;
  levels?: Array<{ uuid: string; displayName: string; levelItem?: string | null; displayIcon?: string | null; streamedVideo?: string | null }> | null;
};

/** "Reaver Vandal Level 4\r\n(Variant 1 Red)" is simply "Red". */
function colorName(name: string, index: number) {
  if (index === 0) return 'Original';
  const variant = /\(\s*Variant\s*\d*\s*([^)]*)\)/i.exec(name)?.[1]?.trim();
  return variant || `Color ${index + 1}`;
}

export function SkinProfile({ skin, weapon, tier }: { skin: SkinRecord; weapon?: { uuid: string; displayName: string }; tier?: SkinTier }) {
  const group = useId();
  const levels = skin.levels ?? [];
  const colors = (skin.chromas ?? [])
    .map((chroma, index) => ({ id: chroma.uuid, name: colorName(chroma.displayName, index), image: chroma.fullRender || chroma.displayIcon, swatch: chroma.swatch }))
    .filter((color): color is typeof color & { image: string } => Boolean(color.image));
  const [picked, setPicked] = useState(0);
  const color = colors[picked];
  const image = color?.image ?? skin.displayIcon ?? levels.find((level) => level.displayIcon)?.displayIcon ?? null;
  const facts = [
    tier && `${tier.name} edition`,
    levels.length > 1 && `${levels.length} levels`,
    colors.length > 1 && `${colors.length} colors`,
  ].filter(Boolean);

  return (
    <article>
      <section className={styles.hero} aria-label={`${skin.displayName} overview`}>
        <div className="wrap">
          <Crumbs
            items={[['Weapons', '/catalog/weapons'], weapon ? [weapon.displayName, `/catalog/weapons/${weapon.uuid}`] : ['Skins', '/catalog/weapons?endpoint=weapon-skins']]}
            current={skin.displayName}
          />
          <div className={styles.heroCopy}>
            <h1 data-long={skin.displayName.length > 14}>{skin.displayName}</h1>
            {facts.length > 0 && (
              <p className={styles.lead}>
                {tier && <i className={styles.dot} style={{ background: tier.color }} aria-hidden="true" />}
                {facts.join(' · ')}
              </p>
            )}
          </div>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element -- small copy from /art
            <img className={styles.gun} src={art(image, 640)} alt={color && colors.length > 1 ? `${skin.displayName}, ${color.name}` : skin.displayName} fetchPriority="high" />
          )}
          {colors.length > 1 && (
            <div className={styles.colors}>
              <p aria-live="polite">{color?.name}</p>
              <div role="radiogroup" aria-label="Color">
                {colors.map((item, index) => (
                  <label
                    key={item.id}
                    title={item.name}
                    // The picture is on its way before the press, so the swap feels instant.
                    onPointerEnter={() => {
                      new Image().src = art(item.image, 640);
                    }}
                  >
                    <input type="radio" name={group} checked={index === picked} onChange={() => setPicked(index)} aria-label={item.name} />
                    {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
                    <img src={art(item.swatch || item.image, 160)} alt="" />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      {(levels.length > 1 || levels.some((level) => level.streamedVideo)) && <Upgrades name={skin.displayName} levels={levels} image={image} />}
    </article>
  );
}

function Upgrades({ name, levels, image }: { name: string; levels: NonNullable<SkinRecord['levels']>; image: string | null }) {
  const first = levels.findIndex((level) => level.streamedVideo);
  const [open, setOpen] = useState(Math.max(first, 0));
  const [playing, setPlaying] = useState(false);
  const clip = levels[open]?.streamedVideo;
  const label = (index: number) => (index === 0 ? 'The skin itself' : (words(levels[index]?.levelItem) ?? 'Extra effects'));
  const play = (index: number) => {
    setOpen(index);
    setPlaying(true);
  };

  return (
    <section className="wrap section" aria-labelledby="levels-title">
      <SectionHead
        id="levels-title"
        title={levels.length > 1 ? 'Upgrades' : 'In the game'}
        text={first < 0 ? 'What each level adds.' : levels.length > 1 ? 'Pick a level to watch it.' : 'Watch how it looks.'}
      />
      <div className={styles.upgrades} data-clip={first >= 0}>
        {first >= 0 && (
          <div className={`tone-dark ${styles.player}`}>
            {/* Nothing is fetched until someone presses play. */}
            {playing && clip ? (
              <video key={clip} src={clip} controls autoPlay playsInline preload="none" aria-label={`${name}, level ${open + 1}`} />
            ) : (
              <button type="button" onClick={() => play(open)} aria-label={`Play the ${name} clip`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small copy from /art */}
                {image && <img src={art(image, 640)} alt="" loading="lazy" />}
                <span aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 4.6v14.8a.8.8 0 0 0 1.2.7l12.2-7.4a.8.8 0 0 0 0-1.4L8.2 3.9a.8.8 0 0 0-1.2.7Z" />
                  </svg>
                </span>
              </button>
            )}
          </div>
        )}
        {levels.length > 1 && (
          <ol className={styles.levels}>
            {levels.map((level, index) => {
              const inside = (
                <>
                  <i aria-hidden="true">{index + 1}</i>
                  <span>
                    <b>{label(index)}</b>
                    <small>Level {index + 1}</small>
                  </span>
                </>
              );
              return (
                <li key={level.uuid}>
                  {level.streamedVideo ? (
                    <button type="button" aria-pressed={playing && open === index} onClick={() => play(index)}>
                      {inside}
                      <em>{playing && open === index ? 'Playing' : 'Play'}</em>
                    </button>
                  ) : (
                    <div>{inside}</div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
