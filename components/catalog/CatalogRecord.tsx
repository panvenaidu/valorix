'use client';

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
  return (
    <article className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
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

      <header className="mb-8 border-b border-white/10 pb-6">
        <h1 className="break-words text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
          {title || inferTitle(record) || 'Untitled record'}
        </h1>
        {locale ? <p className="mt-2 text-sm text-text-tertiary">Preferred language: {locale}</p> : null}
      </header>

      {heroImage || highlights.length ? (
        <section aria-label="Record overview" className="mb-8 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {heroImage ? (
            <a href={heroImage} target="_blank" rel="noreferrer" className="group flex min-h-64 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_center,rgba(255,70,85,0.12),rgba(20,20,28,0.9)_68%)] p-5">
              {/* eslint-disable-next-line @next/next/no-img-element -- Arbitrary API hosts cannot be enumerated in next.config. */}
              <img src={heroImage} alt={title || inferTitle(record) || 'Record artwork'} loading="eager" className="max-h-[28rem] max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]" />
            </a>
          ) : null}
          {highlights.length ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
              <h2 className="mb-4 text-sm font-semibold text-text-primary">Overview</h2>
              <dl className="space-y-4">
                {highlights.map(([key, value]) => (
                  <div key={key} className="border-b border-white/[0.07] pb-4 last:border-0 last:pb-0">
                    <dt className="mb-1.5 text-xs font-medium uppercase tracking-wide text-text-tertiary">{displayLabel(key)}</dt>
                    <dd className="text-sm leading-relaxed text-text-primary"><RecordValue value={value} locale={locale} depth={1} root /></dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </section>
      ) : null}

      {record === null || record === undefined ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-text-secondary">
          This record has no data.
        </div>
      ) : (
        <section aria-label="All record data">
          <h2 className="mb-3 text-sm font-semibold text-text-secondary">All record data</h2>
          <RecordValue value={record} locale={locale} depth={0} root />
        </section>
      )}
    </article>
  );
}

const HERO_IMAGE_KEYS = [
  'fullPortrait', 'fullPortraitV2', 'displayIcon', 'displayIconSmall', 'splash',
  'listViewIcon', 'killStreamIcon', 'imageUrl', 'image', 'icon', 'cover', 'wallpaper',
];
const HIGHLIGHT_KEYS = [
  'description', 'narrativeDescription', 'tacticalDescription', 'role', 'abilities', 'weaponStats', 'skins', 'callouts', 'coordinates',
  'cost', 'shopData', 'damageRanges', 'gear', 'levels', 'chromas', 'timers',
];

function getHeroImage(record: Record<string, unknown> | null): string | null {
  if (!record) return null;
  for (const key of HERO_IMAGE_KEYS) {
    const candidate = record[key];
    if (typeof candidate === 'string' && isSafeLink(candidate) && mediaKind(candidate) === 'image') return candidate;
  }
  return null;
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
