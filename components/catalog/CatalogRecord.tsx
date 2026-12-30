'use client';

import { useState, type ReactNode } from 'react';
import { ICON_WIDTHS, PORTRAIT_WIDTHS, SCENE_WIDTHS, artSet } from '@/lib/art';
import { TIER_FALLBACK } from '@/lib/game';
import { dateRange } from './catalog-utils';
import { Caption, Stage, kit } from './kit';
import styles from './collections.module.css';

export interface CatalogRecordProps {
  /** The complete record returned by the catalog API. */
  record: unknown;
  /** Optional page heading. */
  title?: string;
  /** Preferred language for fields stored as a locale map (for example { en: ..., fr: ... }). */
  locale?: string;
  /** Optional destination for the collection breadcrumb. */
  backHref?: string;
  /** Alias used by detail routes to link back to the collection. */
  collectionHref?: string;
}

const PAGE_SIZE = 60;
const MAX_DEPTH = 12;
const LONG_TEXT_LIMIT = 2_400;
const LOCALE_KEY = /^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*$/i;

type MediaKind = 'image' | 'audio' | 'video' | 'file';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLocaleMap(value: Record<string, unknown>): boolean {
  const keys = Object.keys(value);
  // Coordinate pairs are commonly represented as { x, y } and must stay ordinary data.
  if (keys.length === 2 && keys.includes('x') && keys.includes('y')) return false;
  return keys.length > 0 && keys.every((key) => LOCALE_KEY.test(key));
}

function normalizeLocale(locale: string): string {
  return locale.replaceAll('_', '-').toLowerCase();
}

function mediaKind(url: string): MediaKind | null {
  if (/^data:image\//i.test(url)) return 'image';
  let pathname = url;
  try {
    pathname = new URL(url, 'https://catalog.invalid').pathname;
  } catch {
    // Keep the original string for extension matching.
  }
  const path = (pathname.toLowerCase().split('?')[0] ?? '').split('#')[0] ?? '';
  if (/\.(avif|bmp|gif|jpe?g|png|svg|webp)$/.test(path)) return 'image';
  if (/\.(aac|flac|m4a|mp3|oga|ogg|wav|weba)$/.test(path)) return 'audio';
  if (/\.(m3u8|m4v|mov|mp4|mpeg|mpg|ogv|webm)$/.test(path)) return 'video';
  if (/\.(pdf|csv|docx?|json|md|txt|xlsx?|zip)$/.test(path)) return 'file';
  return null;
}

function isSafeLink(value: string): boolean {
  return /^(https?:\/\/|mailto:|tel:|\/)/i.test(value);
}

function displayLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (first) => first.toUpperCase());
}

/** How each kind of picture is shown, read from its own address because the record does not say what it is. */
function artLook(url: string): { shape: 'square' | 'wide' | 'tall'; fill?: boolean; dark?: boolean; art: { src: string; srcSet?: string; sizes?: string } } {
  const kind = /valorant-api\.com\/([a-z]+)\//.exec(url)?.[1] ?? '';
  const file = url.split('/').pop() ?? '';
  if (kind === 'playercards') return { shape: 'tall', fill: true, art: artSet(url, [240, 320], '320px') };
  if (kind === 'maps' || kind === 'bundles') return { shape: 'wide', fill: true, dark: true, art: artSet(url, SCENE_WIDTHS, '(max-width:860px) 150vw, 88vw') };
  if (kind === 'gamemodes' && file.startsWith('listview')) return { shape: 'wide', fill: true, dark: true, art: artSet(url, SCENE_WIDTHS, '(max-width:860px) 125vw, 88vw') };
  if (kind === 'agents') return { shape: 'square', dark: true, art: artSet(url, file.startsWith('fullportrait') ? PORTRAIT_WIDTHS : ICON_WIDTHS, '(max-width:860px) 92vw, 46vw') };
  if (kind.startsWith('weapon')) return { shape: 'square', art: artSet(url, [320, 480], '(max-width:860px) 80vw, 480px') };
  if (['gamemodes', 'gamemodeequippables', 'gear', 'currencies', 'themes'].includes(kind)) return { shape: 'square', dark: true, art: { src: url } };
  return { shape: 'square', art: kind ? artSet(url, ICON_WIDTHS, '(max-width:860px) 70vw, 400px') : { src: url } };
}

/** One record: its art on a plain stage, its name, what it is, and whatever else is worth knowing. */
export function CatalogRecord({ record, title, locale, backHref, collectionHref }: CatalogRecordProps) {
  const collectionLink = backHref || collectionHref;
  const data = isObject(record) ? record : {};
  const name = localizedText(data.titleText, locale) || localizedText(data.title, locale) || title || inferTitle(record) || 'Untitled';
  const heroImage = getHeroImage(data);
  const look = heroImage ? artLook(heroImage) : null;
  const text = localizedText(data.description, locale) ?? localizedText(data.tacticalDescription, locale);
  const description = text && text.trim().toLowerCase() !== name.trim().toLowerCase() ? text : undefined;
  const abilities = Array.isArray(data.abilities) ? data.abilities.filter(isObject) : [];
  const weaponStats = isObject(data.weaponStats) ? data.weaponStats : null;
  const callouts = Array.isArray(data.callouts) ? data.callouts : [];
  const fields = getFields(data, locale);
  const chapters = isObject(data.content) && Array.isArray(data.content.chapters) ? data.content.chapters.filter(isObject) : [];
  return (
    <article>
      <nav aria-label="Breadcrumb" className={kit.crumbs}>
        {collectionLink && (
          <>
            <a href={collectionLink}>Catalog</a>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span aria-current="page">{name}</span>
      </nav>

      <section aria-label="Overview" className={styles.record} data-art={look?.shape}>
        {heroImage && look && (
          <a href={heroImage} target="_blank" rel="noreferrer" className={styles.art} aria-label={`Open the full picture of ${name}`}>
            <Stage shape={look.shape} fill={look.fill} tone={look.dark ? 'tone-dark' : ''} {...look.art} alt={name} loading="eager" fetchPriority="high" />
          </a>
        )}
        <div className="min-w-0">
          <h1>{name}</h1>
          {description && <p className={styles.lead}>{description}</p>}
          {fields.length > 0 && (
            <dl className={styles.fields}>
              {fields.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {weaponStats ? <WeaponStats value={weaponStats} /> : null}
      {abilities.length ? <AbilityList abilities={abilities} locale={locale} /> : null}
      {callouts.length ? <CalloutList map={data} callouts={callouts} locale={locale} /> : null}
      {chapters.length ? <Chapters chapters={chapters} /> : null}
      {PARTS.map(([key, label]) => (
        <Parts key={key} label={label} list={data[key]} locale={locale} />
      ))}
      <Extra record={data} locale={locale} />
    </article>
  );
}

const HERO_IMAGE_KEYS = [
  'largeArt', 'fullPortrait', 'fullPortraitV2', 'splash', 'fullTransparentIcon', 'listViewIconTall', 'fullRender', 'largeIcon', 'displayIcon', 'displayIconSmall',
  'smallPlayerCardAppearance', 'levelNumberAppearance', 'listViewIcon', 'killStreamIcon', 'imageUrl', 'image', 'icon', 'cover', 'wallpaper',
];

function getHeroImage(record: Record<string, unknown>): string | null {
  const keys = typeof record.tacticalDescription === 'string'
    ? ['splash', 'displayIcon', 'listViewIcon', ...HERO_IMAGE_KEYS]
    : record.weaponStats
      ? ['displayIcon', 'killStreamIcon', ...HERO_IMAGE_KEYS]
      : HERO_IMAGE_KEYS;
  for (const key of keys) {
    const candidate = record[key];
    if (typeof candidate === 'string' && isSafeLink(candidate) && mediaKind(candidate) === 'image') return candidate;
  }
  return null;
}

/** "EAresSeasonType::Act" is simply "Act". */
function plainEnum(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value.split('::').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') : undefined;
}

/** The short facts about a record, in words. Anything empty is left out. */
function getFields(record: Record<string, unknown>, locale?: string): Array<[string, ReactNode]> {
  const number = (value: unknown, unit = '') => (typeof value === 'number' && value > 0 ? `${value.toLocaleString('en-US')}${unit}` : undefined);
  const role = isObject(record.role) ? localizedText(record.role.displayName, locale) : undefined;
  const shop = isObject(record.shopData) ? record.shopData : {};
  const details = Array.isArray(record.details) ? record.details.filter(isObject) : [];
  const tier = TIER_FALLBACK[String(record.contentTierUuid)];
  const swatch = typeof record.highlightColor === 'string' && /^[0-9a-f]{6}/i.test(record.highlightColor) ? `#${record.highlightColor.slice(0, 6)}` : undefined;
  const list: Array<[string, ReactNode]> = [
    ['Role', role],
    ['Edition', tier && <span className={styles.tierNote}><i aria-hidden="true" style={{ background: tier.color }} />{tier.name}</span>],
    ['Color', swatch && <span className={styles.tierNote}><i aria-hidden="true" style={{ background: swatch }} />{swatch}</span>],
    ['Type', plainEnum(record.type) ?? plainEnum(record.editionType)],
    ['Category', plainEnum(record.category)],
    ['Upgrade', plainEnum(record.levelItem)],
    ['Dates', dateRange(record.startTime, record.endTime) ?? dateRange(record.activationDate, record.expirationDate)],
    ['Match length', localizedText(record.duration, locale)?.toLowerCase()],
    ['Economy', plainEnum(record.economyType)],
    ['Cost', number(shop.cost, ' credits')],
    ['Reward', number(record.xpGrant, ' XP')],
    ['Goal', number(record.progressToComplete)],
    ['Starts at level', number(record.startingLevel)],
    ['Coordinates', localizedText(record.coordinates, locale)],
    ...details.map((item): [string, ReactNode] => {
      const label = localizedText(item.name, locale) ?? '';
      return [label.charAt(0).toUpperCase() + label.slice(1).toLowerCase(), localizedText(item.value, locale)];
    }),
  ];
  return list.filter(([label, value]) => label && value);
}

const REWARDS: Record<string, string> = { EquippableSkinLevel: 'Weapon skin', EquippableCharmLevel: 'Gun buddy', PlayerCard: 'Player card', Spray: 'Spray', Title: 'Title', Currency: 'Currency', Totem: 'Flex', Character: 'Agent' };

/** A contract's chapters, with what each step gives and costs. */
function Chapters({ chapters }: { chapters: Record<string, unknown>[] }) {
  return (
    <>
      {chapters.map((chapter, index) => {
        const levels = Array.isArray(chapter.levels) ? chapter.levels.filter(isObject) : [];
        if (!levels.length) return null;
        return (
          <section key={index} className={styles.block}>
            <h2>{chapter.isEpilogue ? 'Epilogue' : `Chapter ${index + 1}`}</h2>
            <ol className={kit.rows}>
              {levels.map((level, step) => {
                const reward = isObject(level.reward) ? level.reward : {};
                const type = String(reward.type ?? '');
                const amount = typeof reward.amount === 'number' && reward.amount > 1 ? ` × ${reward.amount}` : '';
                return (
                  <li key={step} className={kit.row}>
                    <span>
                      <b>{(REWARDS[type] ?? displayLabel(type || 'Reward')) + amount}</b>
                    </span>
                    {typeof level.xp === 'number' && level.xp > 0 && <span className="text-right text-ink-3 tabular-nums">{level.xp.toLocaleString('en-US')} XP</span>}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </>
  );
}

const PARTS: Array<[key: string, label: string]> = [['chromas', 'Colors'], ['levels', 'Levels'], ['skins', 'Skins'], ['borders', 'Act rank borders'], ['tiers', 'Ranks']];

/** Pieces that belong to the record: skin colors, upgrade levels, rank borders. A single piece only repeats the record, so it is left out. */
function Parts({ label, list, locale }: { label: string; list: unknown; locale?: string }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const parts = (Array.isArray(list) ? list : []).filter(isObject).map((item, index) => ({
    key: String(item.uuid ?? index),
    title: (localizedText(item.displayName, locale) ?? localizedText(item.tierName, locale) ?? `${label} ${index + 1}`).replace(/\s+/g, ' '),
    note: plainEnum(item.levelItem) ?? (typeof item.winsRequired === 'number' && item.winsRequired > 0 ? `${item.winsRequired} wins` : undefined),
    image: getHeroImage(item),
    video: typeof item.streamedVideo === 'string' ? item.streamedVideo : null,
  }));
  if (!parts.length || (parts.length === 1 && !parts[0]?.video)) return null;
  const pictures = parts.some((part) => part.image || part.video);
  const more = parts.length > shown && (
    <button type="button" className="btn btn-ghost mt-8" onClick={() => setShown((count) => count + PAGE_SIZE)}>
      Show more
    </button>
  );
  return (
    <section className={styles.block}>
      <h2>{label}</h2>
      {pictures ? (
        <ul className={`${styles.grid} ${styles[parts.some((part) => part.video) ? 'wide' : 'square']}`}>
          {parts.slice(0, shown).map((part) => {
            const look = part.image ? artLook(part.image) : null;
            return (
              <li key={part.key} className="min-w-0">
                {part.video ? (
                  // eslint-disable-next-line jsx-a11y/media-has-caption -- game clips have no speech
                  <video controls preload="none" playsInline poster={look?.art.src} className="aspect-video w-full rounded-[22px] bg-black object-contain">
                    <source src={part.video} />
                  </video>
                ) : (
                  <Stage shape={look?.shape ?? 'square'} fill={look?.fill} tone={look?.dark ? 'tone-dark' : ''} {...(look?.art ?? {})} />
                )}
                <Caption title={part.title}>{part.note}</Caption>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className={kit.rows}>
          {parts.slice(0, shown).map((part) => (
            <li key={part.key} className={kit.row}>
              <span>
                <b>{part.title}</b>
                {part.note && <small>{part.note}</small>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {more}
    </section>
  );
}

/** Fields already shown above, plus the ones that only mean something to the game itself. */
const KNOWN = new Set([
  ...HERO_IMAGE_KEYS, ...PARTS.map(([key]) => key),
  'uuid', 'assetPath', 'displayName', 'title', 'titleText', 'description', 'tacticalDescription', 'role', 'abilities', 'weaponStats', 'callouts', 'content', 'contentTierUuid',
  'highlightColor', 'type', 'editionType', 'category', 'levelItem', 'startTime', 'endTime', 'activationDate', 'expirationDate', 'duration', 'economyType', 'shopData', 'xpGrant',
  'progressToComplete', 'startingLevel', 'levelNumber', 'coordinates', 'details', 'descriptions', 'objectives', 'tags',
]);
const WORTH_READING = ['directive', 'narrativeDescription', 'extraDescription', 'promoDescription', 'displayNameSubText', 'customTimerLabel', 'streamedVideo', 'animationGif', 'timers', 'gear'];

/** The remaining readable fields, including clips and animations. Empty when there is nothing to add. */
function Extra({ record, locale }: { record: Record<string, unknown>; locale?: string }) {
  // Records in every language at once keep all their translations here.
  const translated = Object.entries(record).filter(([key, value]) => isObject(value) && isLocaleMap(value) && key !== 'role');
  const list = [
    ...WORTH_READING.filter((key) => !KNOWN.has(key) && !isEmpty(record[key]) && !translated.some(([name]) => name === key)).map((key): [string, unknown] => [key, record[key]]),
    ...translated,
  ];
  if (!list.length) return null;
  return (
    <section className={styles.block}>
      <h2>Details</h2>
      <dl className={styles.fields} style={{ marginTop: 0 }}>
        {list.map(([key, value]) => (
          <div key={key}>
            <dt>{displayLabel(key)}</dt>
            <dd>
              <RecordValue value={value} locale={locale} depth={1} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length) || (isObject(value) && !Object.keys(value).length);
}

function localizedText(value: unknown, locale?: string): string | undefined {
  if (typeof value === 'string') return value || undefined;
  if (!isObject(value)) return undefined;
  if (locale && typeof value[locale] === 'string') return value[locale] as string;
  const english = value['en-US'] ?? value.en;
  if (typeof english === 'string') return english;
  const first = Object.values(value).find((entry) => typeof entry === 'string');
  return typeof first === 'string' ? first : undefined;
}

// The API uses game-specific text tags. Render only known emphasis as React nodes.
function abilityText(text: string) {
  return text.split(/(<(?:whitebold|debuffred|teal)>[\s\S]*?<\/>)/g).map((part, index) => {
    const match = /^<(whitebold|debuffred|teal)>([\s\S]*)<\/>$/.exec(part);
    if (!match) return part;
    const color = match[1] === 'debuffred' ? 'text-bad' : match[1] === 'teal' ? 'text-good' : 'text-ink';
    return <strong className={color} key={index}>{match[2]}</strong>;
  });
}

function AbilityList({ abilities, locale }: { abilities: Record<string, unknown>[]; locale?: string }) {
  return (
    <section className={styles.block}>
      <h2>Abilities</h2>
      <ul className={kit.rows}>
        {abilities.map((ability, index) => {
          const name = localizedText(ability.displayName, locale) ?? `Ability ${index + 1}`;
          const detail = localizedText(ability.description, locale);
          const icon = ability.displayIcon;
          return (
            <li key={index}>
              <details className={styles.ability} open={index === 0}>
                <summary className={kit.row}>
                  {typeof icon === 'string' && icon.startsWith('https://') && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote ability icon
                    <img src={icon} width={32} height={32} alt="" loading="lazy" className="size-8 object-contain" style={{ filter: 'var(--icon-flip, none)' }} />
                  )}
                  <span>
                    <b>{name}</b>
                  </span>
                </summary>
                <p>{detail ? abilityText(detail) : 'No description available.'}</p>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STATS: Array<[key: string, label: string, unit: string]> = [
  ['fireRate', 'Fire rate', ' per second'], ['magazineSize', 'Magazine', ' rounds'], ['runSpeedMultiplier', 'Run speed', '× normal'],
  ['equipTimeSeconds', 'Equip time', ' s'], ['reloadTimeSeconds', 'Reload time', ' s'], ['firstBulletAccuracy', 'First shot spread', '°'],
];

function WeaponStats({ value }: { value: Record<string, unknown> }) {
  const stats = STATS.filter(([key]) => !isEmpty(value[key]));
  const damage = Array.isArray(value.damageRanges) ? value.damageRanges.filter(isObject) : [];
  if (!stats.length && !damage.length) return null;
  const cell = (entry: unknown) => (typeof entry === 'number' ? String(Math.round(entry)) : '—');
  return (
    <section className={styles.block}>
      <h2>Stats</h2>
      {stats.length > 0 && (
        <dl className={styles.fields} style={{ marginTop: 0 }}>
          {stats.map(([key, label, unit]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{`${value[key]}${unit}`}</dd>
            </div>
          ))}
        </dl>
      )}
      {damage.length > 0 && (
        <div className={`${styles.table} mt-8`}>
          <table>
            <thead>
              <tr>
                <th scope="col">Range</th>
                <th scope="col">Head</th>
                <th scope="col">Body</th>
                <th scope="col">Legs</th>
              </tr>
            </thead>
            <tbody>
              {damage.map((range, index) => (
                <tr key={index}>
                  <td>{String(range.rangeStartMeters ?? '—')}–{String(range.rangeEndMeters ?? '—')} m</td>
                  <td>{cell(range.headDamage)}</td>
                  <td>{cell(range.bodyDamage)}</td>
                  <td>{cell(range.legDamage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function mapPoint(map: Record<string, unknown>, location: unknown) {
  if (!isObject(location)) return null;
  const { xMultiplier, yMultiplier, xScalarToAdd, yScalarToAdd } = map;
  if (typeof xMultiplier !== 'number' || !xMultiplier || typeof yMultiplier !== 'number' || !yMultiplier ||
      typeof xScalarToAdd !== 'number' || typeof yScalarToAdd !== 'number' ||
      typeof location.x !== 'number' || typeof location.y !== 'number') return null;

  // The game world's Y axis runs horizontally on the minimap.
  const left = location.y * xMultiplier + xScalarToAdd;
  const top = location.x * yMultiplier + yScalarToAdd;
  if (left < 0 || left > 1 || top < 0 || top > 1) return null;
  return { left: `${left * 100}%`, top: `${top * 100}%` };
}

function CalloutList({ map, callouts, locale }: { map: Record<string, unknown>; callouts: unknown[]; locale?: string }) {
  const [selected, setSelected] = useState(0);
  const places = callouts.filter(isObject).map((item) => ({
    name: [localizedText(item.superRegionName, locale), localizedText(item.regionName, locale) ?? localizedText(item.name, locale)].filter(Boolean).join(' '),
    point: mapPoint(map, item.location),
  })).filter((place) => place.name);
  const current = places[selected] ?? places[0];
  if (!current) return null;
  const icon = typeof map.displayIcon === 'string' && map.displayIcon.startsWith('https://') && places.some((place) => place.point) ? map.displayIcon : null;

  return (
    <section aria-label="Map callouts" className={styles.block}>
      <h2>Callouts</h2>
      <div className={`${styles.callouts} tone-dark`} data-map={icon ? '' : undefined}>
        {icon && (
          <div className={styles.minimap}>
            {/* eslint-disable-next-line @next/next/no-img-element -- remote minimap */}
            <img src={icon} alt="Map layout" loading="lazy" />
            {current.point && <i role="img" aria-label={current.name} style={current.point} />}
          </div>
        )}
        <div className="min-w-0">
          {icon && (
            <>
              <label className="block text-sm text-ink-2 md:hidden">
                Show on map
                <select value={selected} onChange={(event) => setSelected(Number(event.target.value))} className="field mt-2">
                  {places.map(({ name }, index) => (
                    <option key={index} value={index}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <p aria-live="polite" className="mb-5 hidden text-2xl font-bold tracking-tight text-ink md:block">
                {current.name}
              </p>
              {!current.point && <p className="my-2 text-sm text-ink-2">No coordinates available for this callout.</p>}
            </>
          )}
          <div className={icon ? 'hidden md:block' : ''}>
            <div className={styles.places}>
              {places.map(({ name }, index) =>
                icon ? (
                  <button key={index} type="button" onClick={() => setSelected(index)} aria-pressed={index === selected} className="chip">
                    {name}
                  </button>
                ) : (
                  <span key={index} className="chip">
                    {name}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function inferTitle(record: unknown): string | null {
  if (!isObject(record)) return null;
  for (const key of ['displayName', 'title', 'name', 'label', 'id', 'slug']) {
    const value = record[key];
    if (typeof value === 'string' || typeof value === 'number') return String(value);
  }
  return null;
}

/** Any other value. Empty ones are skipped, and long lists open a page at a time. */
function RecordValue({ value, locale, depth }: { value: unknown; locale?: string; depth: number }) {
  if (isEmpty(value)) return null;
  if (typeof value === 'boolean') return <>{value ? 'Yes' : 'No'}</>;
  if (typeof value === 'number') return <span className="tabular-nums">{value.toLocaleString('en-US')}</span>;
  if (typeof value === 'string') return <StringValue value={value} />;
  if (depth >= MAX_DEPTH) return <pre className="max-h-96 overflow-auto text-xs whitespace-pre-wrap text-ink-3">{safeStringify(value)}</pre>;
  if (Array.isArray(value)) return <ArrayValue value={value} locale={locale} depth={depth} />;
  if (isObject(value)) {
    return isLocaleMap(value) ? <LocalizedValue value={value} locale={locale} depth={depth} /> : <ObjectValue value={value} locale={locale} depth={depth} />;
  }
  return <>{String(value)}</>;
}

function ObjectValue({ value, locale, depth }: { value: Record<string, unknown>; locale?: string; depth: number }) {
  const entries = Object.entries(value).filter(([key, child]) => !isEmpty(child) && key !== 'uuid' && key !== 'assetPath');
  return (
    <dl className="grid gap-2">
      {entries.map(([key, child]) => (
        <div key={key}>
          <dt className="text-sm text-ink-3">{displayLabel(key)}</dt>
          <dd>
            <RecordValue value={child} locale={locale} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ArrayValue({ value, locale, depth }: { value: unknown[]; locale?: string; depth: number }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  return (
    <div className="grid gap-3">
      {value.slice(0, shown).map((item, index) => (
        <div key={index}>
          <RecordValue value={item} locale={locale} depth={depth + 1} />
        </div>
      ))}
      {shown < value.length ? <ShowMore count={value.length - shown} onClick={() => setShown((n) => n + PAGE_SIZE)} /> : null}
    </div>
  );
}

function LocalizedValue({ value, locale, depth }: { value: Record<string, unknown>; locale?: string; depth: number }) {
  const locales = Object.keys(value);
  const requested = locale && locale !== 'all' ? normalizeLocale(locale) : 'en-us';
  const initial = locales.find((key) => normalizeLocale(key) === requested)
    || locales.find((key) => normalizeLocale(key).split('-')[0] === requested.split('-')[0])
    || locales[0]
    || '';
  const [selected, setSelected] = useState(initial);
  return (
    <div className="grid gap-3">
      <RecordValue value={value[selected]} locale={locale} depth={depth + 1} />
      {locales.length > 1 && (
        <select aria-label="Language" className="field max-w-48" value={selected} onChange={(event) => setSelected(event.target.value)}>
          {locales.map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function StringValue({ value }: { value: string }) {
  const kind = isSafeLink(value) ? mediaKind(value) : null;
  if (kind === 'image') {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-block max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element -- Catalog image URLs use arbitrary API hosts. */}
        <img src={value} alt="" loading="lazy" className="max-h-80 max-w-full rounded-[18px] object-contain" />
      </a>
    );
  }
  if (kind === 'audio') return <audio controls preload="none" src={value} className="max-w-full" />;
  if (kind === 'video') {
    return (
      <video controls preload="none" playsInline className="max-h-[32rem] max-w-full rounded-[18px] bg-black">
        <source src={value} />
      </video>
    );
  }
  if (isSafeLink(value)) {
    return (
      <a href={value} target={value.startsWith('/') || /^(mailto:|tel:)/i.test(value) ? undefined : '_blank'} rel="noreferrer" className="break-all text-brand-ink underline underline-offset-4">
        {kind === 'file' ? value.split('/').pop() || 'Open file' : value}
      </a>
    );
  }
  if (value.length > LONG_TEXT_LIMIT) return <LongText value={value} />;
  return <span className="whitespace-pre-wrap">{value}</span>;
}

function LongText({ value }: { value: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="whitespace-pre-wrap">
      {expanded ? value : `${value.slice(0, LONG_TEXT_LIMIT)}…`}
      <button type="button" onClick={() => setExpanded((open) => !open)} className="ml-2 cursor-pointer text-brand-ink hover:underline">
        {expanded ? 'Show less' : 'Show all'}
      </button>
    </div>
  );
}

function ShowMore({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-fit cursor-pointer text-brand-ink hover:underline">
      Show {Math.min(count, PAGE_SIZE)} more
    </button>
  );
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}
