'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';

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

const PAGE_SIZE = 80;
const MAX_DEPTH = 24;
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

function summarize(value: unknown): string {
  if (Array.isArray(value)) return `${value.length} ${value.length === 1 ? 'item' : 'items'}`;
  if (isObject(value)) return `${Object.keys(value).length} ${Object.keys(value).length === 1 ? 'field' : 'fields'}`;
  if (value === null) return 'null';
  if (typeof value === 'string') return value.length > 72 ? `${value.slice(0, 69)}…` : value;
  return String(value);
}

/** Renders a record with nested values kept discoverable without flooding the page. */
export function CatalogRecord({ record, title, locale, backHref, collectionHref }: CatalogRecordProps) {
  const collectionLink = backHref || collectionHref;
  const recordObject = isObject(record) ? record : null;
  const heroImage = getHeroImage(recordObject);
  const highlights = getHighlights(recordObject);
  const mapBanner = heroImage && recordObject?.splash === heroImage && 'mapUrl' in recordObject;
  const description = recordObject ? localizedText(recordObject.description, locale) ?? localizedText(recordObject.tacticalDescription, locale) : undefined;
  const role = recordObject && isObject(recordObject.role) ? localizedText(recordObject.role.displayName, locale) : undefined;
  const abilities = recordObject && Array.isArray(recordObject.abilities) ? recordObject.abilities.filter(isObject) : [];
  const weaponStats = recordObject && isObject(recordObject.weaponStats) ? recordObject.weaponStats : null;
  const callouts = recordObject && Array.isArray(recordObject.callouts) ? recordObject.callouts : [];
  return (
    <article className="mx-auto w-full max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-sm text-text-tertiary">
        {collectionLink ? (
          <>
            <a className="transition-colors hover:text-text-primary" href={collectionLink}>
              Catalog
            </a>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span aria-current="page" className="truncate text-text-secondary">
          {title || inferTitle(record) || 'Record'}
        </span>
      </nav>

      <section aria-label="Record overview" className="mb-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]">
        {mapBanner ? (
          <a href={heroImage} target="_blank" rel="noreferrer" className="relative isolate flex min-h-48 flex-col justify-end overflow-hidden p-6 sm:min-h-64 sm:p-9">
            <Image src={heroImage} alt="" fill unoptimized priority className="-z-20 object-cover" />
            <span className="absolute inset-0 -z-10 bg-gradient-to-tr from-black/95 via-black/25 to-transparent" />
            <h1 className="font-display text-5xl font-bold uppercase sm:text-6xl">{title || inferTitle(record)}</h1>
            {description && <p className="mt-2 text-sm">{description}</p>}
          </a>
        ) : <div className={`grid min-w-0 ${heroImage ? 'lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]' : ''}`}>
          {heroImage ? (
            <a href={heroImage} target="_blank" rel="noreferrer" className="group flex min-h-64 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(255,70,85,0.15),rgba(20,20,28,0.88)_72%)] p-6 sm:min-h-80">
              {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary API hosts cannot be enumerated in next.config. */}
              <img src={heroImage} alt={title || inferTitle(record) || 'Record artwork'} loading="eager" className="max-h-[32rem] max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]" />
            </a>
          ) : null}
          <div className="min-w-0 p-6 sm:p-8">
            {role ? <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-brand uppercase">{role}</p> : null}
            <h1 className="font-display break-words text-5xl font-bold uppercase text-text-primary sm:text-6xl">{title || inferTitle(record) || 'Untitled record'}</h1>
            {description ? <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-text-secondary sm:text-base">{description}</p> : null}
            {weaponStats ? <WeaponStats value={weaponStats} /> : null}
            {abilities.length ? <AbilityList abilities={abilities} locale={locale} /> : null}
            {!description && !role && !weaponStats && !abilities.length && !callouts.length && highlights.length ? (
              <dl className="mt-6 space-y-4">
                {highlights.map(([key, value]) => <div key={key}><dt className="mb-1 text-[10px] font-semibold tracking-[0.15em] text-text-tertiary uppercase">{displayLabel(key)}</dt><dd className="text-sm leading-relaxed text-text-primary"><RecordValue value={value} locale={locale} depth={1} root /></dd></div>)}
              </dl>
            ) : null}
          </div>
        </div>}
      </section>

      {recordObject && callouts.length ? <CalloutList map={recordObject} callouts={callouts} locale={locale} /> : null}

      {record === null || record === undefined ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-text-secondary">
          This record has no data.
        </div>
      ) : (
        <section aria-label="All record data">
          <details className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-text-secondary hover:text-text-primary">
              Complete data <span className="text-xs font-normal text-text-tertiary">{recordObject ? Object.keys(recordObject).length : 0} fields</span>
            </summary>
            <div className="border-t border-white/[0.08]">
              <RecordValue value={record} locale={locale} depth={0} root />
            </div>
          </details>
        </section>
      )}
    </article>
  );
}

const HERO_IMAGE_KEYS = ['fullPortrait', 'fullPortraitV2', 'splash', 'displayIcon', 'displayIconSmall', 'listViewIcon', 'killStreamIcon', 'imageUrl', 'image', 'icon', 'cover', 'wallpaper'];
const HIGHLIGHT_KEYS = [
  'description', 'narrativeDescription', 'tacticalDescription', 'role', 'abilities', 'weaponStats', 'skins', 'callouts', 'coordinates',
  'cost', 'shopData', 'damageRanges', 'gear', 'levels', 'chromas', 'timers',
];

function getHeroImage(record: Record<string, unknown> | null): string | null {
  if (!record) return null;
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

function localizedText(value: unknown, locale?: string): string | undefined {
  if (typeof value === 'string') return value;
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
    const color = match[1] === 'debuffred' ? 'text-brand-light' : match[1] === 'teal' ? 'text-teal-300' : 'text-text-primary';
    return <strong className={color} key={index}>{match[2]}</strong>;
  });
}

function AbilityList({ abilities, locale }: { abilities: Record<string, unknown>[]; locale?: string }) {
  return (
    <section className="mt-6">
      <h2 className="font-display mb-3 text-2xl font-bold uppercase">Abilities</h2>
      <div className="divide-border divide-y border-y border-border">
        {abilities.map((ability, index) => {
          const name = localizedText(ability.displayName, locale) ?? `Ability ${index + 1}`;
          const detail = localizedText(ability.description, locale);
          const icon = ability.displayIcon;
          return (
            <details key={index} className="group" open={index === 0}>
              <summary className="flex list-none cursor-pointer items-center gap-3 py-3 text-sm font-semibold hover:text-brand-light">
                {typeof icon === 'string' && icon.startsWith('https://') &&
                  <Image src={icon} width={32} height={32} unoptimized alt="" className="size-8 object-contain" />}
                {name}
                <span aria-hidden="true" className="ml-auto text-xl text-brand-light group-open:rotate-45">+</span>
              </summary>
              <p className="whitespace-pre-wrap pb-4 text-sm leading-6 text-text-secondary">{detail ? abilityText(detail) : 'No description available.'}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}

function WeaponStats({ value }: { value: Record<string, unknown> }) {
  const keys = ['fireRate', 'magazineSize', 'runSpeedMultiplier', 'equipTimeSeconds', 'reloadTimeSeconds', 'firstBulletAccuracy'];
  const stats = keys.filter((key) => value[key] !== undefined && value[key] !== null);
  const damage = Array.isArray(value.damageRanges) ? value.damageRanges.filter(isObject) : [];
  if (!stats.length && !damage.length) return null;
  return <div className="mt-7"><h2 className="mb-3 text-[10px] font-semibold tracking-[0.16em] text-text-tertiary uppercase">Weapon stats</h2>{stats.length ? <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">{stats.map((key) => <div key={key} className="rounded-xl border border-white/[0.08] bg-black/15 px-3 py-2"><dt className="text-[10px] text-text-tertiary">{displayLabel(key)}</dt><dd className="mt-1 font-mono text-sm tabular-nums text-text-primary">{String(value[key])}</dd></div>)}</dl> : null}{damage.length ? <div className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08]"><table className="w-full min-w-[26rem] text-left text-xs"><thead className="bg-white/[0.04] text-text-tertiary"><tr><th className="px-3 py-2">Range</th><th className="px-3 py-2">Head</th><th className="px-3 py-2">Body</th><th className="px-3 py-2">Leg</th></tr></thead><tbody>{damage.map((range, index) => <tr key={index} className="border-t border-white/[0.07] text-text-primary"><td className="px-3 py-2">{String(range.rangeStartMeters ?? '—')}–{String(range.rangeEndMeters ?? '—')} m</td>{['headDamage', 'bodyDamage', 'legDamage'].map((key) => <td key={key} className="px-3 py-2 font-mono tabular-nums">{String(range[key] ?? '—')}</td>)}</tr>)}</tbody></table></div> : null}</div>;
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
  const places = callouts.filter(isObject).map(item => ({
    name: [localizedText(item.superRegionName, locale), localizedText(item.regionName, locale) ?? localizedText(item.name, locale)].filter(Boolean).join(' '),
    point: mapPoint(map, item.location),
  })).filter(place => place.name);
  const current = places[selected] ?? places[0];
  if (!current) return null;
  const icon = typeof map.displayIcon === 'string' && map.displayIcon.startsWith('https://') && places.some(place => place.point) ? map.displayIcon : null;

  return (
    <section aria-label="Map callouts" className="mb-6 rounded-xl border border-border bg-surface p-4 sm:p-7">
      <h2 className="font-display mb-4 text-3xl font-bold uppercase">Map callouts</h2>
      <div className={icon ? 'grid items-center gap-5 md:grid-cols-2' : ''}>
        {icon && <div className="relative mx-auto aspect-square w-full max-w-md">
          <Image src={icon} fill unoptimized alt="Map layout" className="object-contain" />
          {current.point && <span role="img" aria-label={current.name} style={current.point} className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow-[0_0_0_7px_#ff46554d]"/>}
        </div>}
        <div>
          {icon && <>
            <label className="block text-sm text-text-secondary md:hidden">Show on map
              <select value={selected} onChange={event => setSelected(Number(event.target.value))} className="mt-2 block w-full rounded-md border bg-bg-secondary p-3 text-base text-text-primary">
                {places.map(({name}, index) => <option key={index} value={index}>{name}</option>)}
              </select>
            </label>
            <p aria-live="polite" className="mb-4 hidden text-xl font-semibold md:block">{current.name}</p>
            {!current.point && <p className="my-2 text-sm text-text-secondary">No coordinates available for this callout.</p>}
          </>}
          <div className={icon ? 'hidden flex-wrap gap-2 md:flex' : 'flex flex-wrap gap-2'}>
            {places.map(({name}, index) => icon ?
              <button key={index} type="button" onClick={() => setSelected(index)} aria-pressed={index === selected}
                className="cursor-pointer rounded-md border border-border bg-bg-secondary px-3 py-2 text-sm hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand-muted">{name}</button> :
              <span key={index} className="rounded-md border border-border px-3 py-2 text-sm">{name}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}

function getHighlights(record: Record<string, unknown> | null): [string, unknown][] {
  if (!record) return [];
  const entries: [string, unknown][] = [];
  for (const key of HIGHLIGHT_KEYS) {
    if (key in record && record[key] !== null && record[key] !== undefined && record[key] !== '') {
      entries.push([key, record[key]]);
    }
  }
  return entries;
}

function inferTitle(record: unknown): string | null {
  if (!isObject(record)) return null;
  for (const key of ['displayName', 'title', 'name', 'label', 'id', 'slug']) {
    const value = record[key];
    if (typeof value === 'string' || typeof value === 'number') return String(value);
  }
  return null;
}

function RecordValue({
  value,
  locale,
  depth,
  root = false,
}: {
  value: unknown;
  locale?: string;
  depth: number;
  root?: boolean;
}) {
  if (value === null) return <span className="italic text-text-tertiary">null</span>;
  if (typeof value === 'boolean') {
    return <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-info">{String(value)}</span>;
  }
  if (typeof value === 'number') return <span className="font-mono text-sm tabular-nums text-emerald-300">{String(value)}</span>;
  if (typeof value === 'string') return <StringValue value={value} />;

  if (depth >= MAX_DEPTH) {
    return (
      <details className="rounded-lg border border-white/10 bg-black/20 p-3">
        <summary className="cursor-pointer text-xs text-text-secondary">Deep value · show raw JSON</summary>
        <pre className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap break-words text-xs text-text-tertiary">
          {safeStringify(value)}
        </pre>
      </details>
    );
  }

  if (Array.isArray(value)) {
    const content = <ArrayValue value={value} locale={locale} depth={depth} root={root} />;
    return root ? content : <ExpandableValue summary={`List · ${summarize(value)}`} content={content} />;
  }
  if (isObject(value)) {
    if (isLocaleMap(value)) {
      const content = <LocalizedValue value={value} locale={locale} depth={depth} />;
      return root ? content : <ExpandableValue summary={`Localized value · ${summarize(value)}`} content={content} />;
    }
    const content = <ObjectValue value={value} locale={locale} depth={depth} root={root} />;
    return root ? content : <ExpandableValue summary={`Object · ${summarize(value)}`} content={content} />;
  }
  return <span className="text-text-tertiary">{String(value)}</span>;
}

function ExpandableValue({ summary, content }: { summary: string; content: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.025]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-text-secondary hover:text-text-primary"
      >
        <span aria-hidden="true" className="w-3 text-brand">{open ? '−' : '+'}</span>
        {summary}
      </button>
      {open ? <div className="border-t border-white/[0.07] p-3">{content}</div> : null}
    </div>
  );
}

function ObjectValue({
  value,
  locale,
  depth,
  root,
}: {
  value: Record<string, unknown>;
  locale?: string;
  depth: number;
  root: boolean;
}) {
  const entries = Object.entries(value);
  const [shown, setShown] = useState(PAGE_SIZE);
  const visibleEntries = entries.slice(0, shown);

  if (!entries.length) return <span className="italic text-text-tertiary">Empty object</span>;

  return (
    <div className={root ? 'overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]' : 'space-y-2'}>
      {root ? null : <span className="sr-only">Object with {entries.length} fields</span>}
      <dl className={root ? 'divide-y divide-white/[0.07]' : 'space-y-2'}>
        {visibleEntries.map(([key, child]) => (
          <div
            key={key}
            className={root ? 'grid gap-2 px-4 py-4 sm:grid-cols-[minmax(10rem,0.32fr)_minmax(0,1fr)] sm:gap-6 sm:px-6' : 'rounded-xl border border-white/[0.07] bg-white/[0.025] p-3'}
          >
            <dt className="break-words text-sm font-medium text-text-secondary">{displayLabel(key)}</dt>
            <dd className="min-w-0 break-words text-sm text-text-primary">
              <RecordValue value={child} locale={locale} depth={depth + 1} />
            </dd>
          </div>
        ))}
      </dl>
      {shown < entries.length ? (
        <ShowMore count={entries.length - shown} onClick={() => setShown((current) => current + PAGE_SIZE)} />
      ) : null}
    </div>
  );
}

function ArrayValue({ value, locale, depth, root }: { value: unknown[]; locale?: string; depth: number; root: boolean }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  if (value.length === 0) return <span className="italic text-text-tertiary">Empty list</span>;
  return (
    <div className={root ? 'space-y-3' : 'space-y-2'}>
      {value.slice(0, shown).map((item, index) => (
        <div key={index} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 sm:p-4">
          <p className="mb-2 font-mono text-[11px] text-text-tertiary">[{index}]</p>
          <RecordValue value={item} locale={locale} depth={depth + 1} />
        </div>
      ))}
      {shown < value.length ? <ShowMore count={value.length - shown} onClick={() => setShown((n) => n + PAGE_SIZE)} /> : null}
    </div>
  );
}

function LocalizedValue({ value, locale, depth }: { value: Record<string, unknown>; locale?: string; depth: number }) {
  const locales = Object.keys(value);
  const requested = locale ? normalizeLocale(locale) : '';
  const initial = locales.find((key) => normalizeLocale(key) === requested)
    || locales.find((key) => normalizeLocale(key).split('-')[0] === requested.split('-')[0])
    || locales[0]
    || '';
  const [selected, setSelected] = useState(initial);
  return (
    <div className="rounded-xl border border-white/10 bg-black/15 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-text-tertiary">Localized value</span>
        <label className="flex items-center gap-2 text-xs text-text-secondary">
          Language
          <select
            aria-label="Language"
            className="max-w-48 rounded-lg border border-white/10 bg-[#171720] px-2.5 py-1.5 text-text-primary"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            {locales.map((key) => <option key={key} value={key}>{key}</option>)}
          </select>
        </label>
      </div>
      <RecordValue value={value[selected]} locale={locale} depth={depth + 1} />
      {locales.length > 1 ? (
        <details className="mt-4 border-t border-white/[0.08] pt-3">
          <summary className="cursor-pointer text-xs text-text-tertiary">View all {locales.length} languages</summary>
          <div className="mt-3 space-y-3">
            {locales.filter((key) => key !== selected).map((key) => (
              <div key={key} className="border-l border-brand/40 pl-3">
                <p className="mb-1 text-xs font-semibold text-brand">{key}</p>
                <RecordValue value={value[key]} locale={key} depth={depth + 1} />
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function StringValue({ value }: { value: string }) {
  const kind = isSafeLink(value) ? mediaKind(value) : null;
  if (kind === 'image') {
    return (
      <figure className="space-y-2">
        <a href={value} target="_blank" rel="noreferrer" className="inline-block max-w-full">
          {/* Native image keeps arbitrary catalog hosts usable without remote image configuration. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- Catalog image URLs use arbitrary API hosts. */}
          <img src={value} alt="Catalog image" loading="lazy" className="max-h-[32rem] max-w-full rounded-lg border border-white/10 object-contain" />
        </a>
        <MediaLink href={value} label="Open image" />
      </figure>
    );
  }
  if (kind === 'audio') {
    return <div className="space-y-2"><audio controls preload="none" className="max-w-full">{value ? <source src={value} /> : null}</audio><MediaLink href={value} label="Open audio" /></div>;
  }
  if (kind === 'video') {
    return <div className="space-y-2"><video controls preload="none" className="max-h-[32rem] max-w-full rounded-lg bg-black"><source src={value} /></video><MediaLink href={value} label="Open video" /></div>;
  }
  if (kind === 'file') return <MediaLink href={value} label={value.split('/').pop() || 'Open file'} />;
  if (isSafeLink(value)) {
    return <a href={value} target={value.startsWith('/') || /^(mailto:|tel:)/i.test(value) ? undefined : '_blank'} rel="noreferrer" className="break-all text-info underline decoration-info/40 underline-offset-4 hover:decoration-info">{value}</a>;
  }
  if (value.length > LONG_TEXT_LIMIT) return <LongText value={value} />;
  return <span className="whitespace-pre-wrap">{value === '' ? <span className="italic text-text-tertiary">Empty string</span> : value}</span>;
}

function LongText({ value }: { value: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="whitespace-pre-wrap">
      {expanded ? value : `${value.slice(0, LONG_TEXT_LIMIT)}…`}
      <button type="button" onClick={() => setExpanded((open) => !open)} className="ml-2 inline-flex text-xs font-medium text-info hover:underline">
        {expanded ? 'Show less' : `Show full text (${value.length.toLocaleString()} characters)`}
      </button>
    </div>
  );
}

function MediaLink({ href, label }: { href: string; label: string }) {
  return <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-medium text-info hover:underline">{label}<span aria-hidden="true">↗</span></a>;
}

function ShowMore({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <div className="border-t border-white/[0.07] px-4 py-3">
      <button type="button" onClick={onClick} className="text-xs font-medium text-info hover:underline">
        Show next {Math.min(count, PAGE_SIZE)} fields <span className="text-text-tertiary">({count.toLocaleString()} remaining)</span>
      </button>
    </div>
  );
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}
