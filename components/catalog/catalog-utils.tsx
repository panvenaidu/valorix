import Link from 'next/link';
import type { CatalogOption, ValorantEndpoint } from '@/lib/valorant-catalog';

export const PAGE_SIZE = 36;

export function localizedString(value: unknown, language: string): string | undefined {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const languageValue = record[language];
  if (typeof languageValue === 'string') return languageValue;
  for (const candidate of ['en-US', 'en_us', 'en', 'all']) {
    if (typeof record[candidate] === 'string') return record[candidate] as string;
  }
  const first = Object.values(record).find((candidate) => typeof candidate === 'string');
  return typeof first === 'string' ? first : undefined;
}

export function recordName(value: unknown, language: string): string {
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of [
      'displayName',
      'name',
      'title',
      'localizedNames',
      'display_name',
      'directive',
      'startingLevel',
      'tierName',
      'seasonName',
      'editionName',
    ]) {
      const result = localizedString(record[key], language);
      if (result) return result;
    }
    const assetPath = record.assetPath;
    if (typeof assetPath === 'string' && assetPath.trim()) {
      const parts = assetPath.split('/').filter(Boolean);
      const leaf = parts
        .at(-1)
        ?.replace(/\.[a-z0-9]+$/i, '')
        .replace(/[-_]+/g, ' ')
        .trim();
      if (leaf && !/^[0-9a-f-]{16,}$/i.test(leaf))
        return leaf.replace(/\b\w/g, (letter) => letter.toUpperCase());
    }
    const nested = record.data;
    if (nested && nested !== value) return recordName(nested, language);
    for (const key of [
      'tier',
      'competitiveTier',
      'season',
      'episode',
      'act',
      'startingLevel',
      'uuid',
      'id',
    ]) {
      const candidate = record[key];
      if (typeof candidate === 'string' && candidate.trim()) return candidate;
      if (typeof candidate === 'number')
        return `${key === 'startingLevel' ? 'Level ' : ''}${candidate}`;
    }
  }
  return 'Unnamed record';
}

export function recordId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  for (const key of ['uuid', 'id', 'name', 'identifier', 'key']) {
    const candidate = record[key];
    if (typeof candidate === 'string' && candidate.length > 0 && candidate.length <= 128)
      return candidate;
  }
  return undefined;
}

export function searchText(value: unknown, language: string): string {
  if (!value || typeof value !== 'object') return String(value ?? '').toLowerCase();
  const record = value as Record<string, unknown>;
  const parts = [
    recordName(record, language),
    ...['uuid', 'id', 'name', 'assetPath'].map((key) => record[key]),
  ];
  return parts
    .filter((part) => typeof part === 'string')
    .join(' ')
    .toLowerCase();
}

export function makeFilterOptions(
  endpoint: ValorantEndpoint,
  params: Record<string, string | undefined>,
  locales: CatalogOption[],
) {
  const controls: Array<{
    name: string;
    label: string;
    options?: CatalogOption[];
    type: 'select' | 'text';
    value: string;
  }> = [
    {
      name: 'language',
      label: 'Locale',
      type: 'select',
      value: params.language ?? 'en-US',
      options: locales,
    },
    ...endpoint.queryParams
      .filter((param) => param.name !== 'language')
      .map((param) => ({
        name: param.name,
        label:
          param.name === 'isPlayableCharacter'
            ? 'Playable character'
            : param.name,
        type: param.type === 'string' ? ('text' as const) : ('select' as const),
        value: params[param.name] ?? '',
        options: param.options,
      })),
  ];
  return controls;
}

export function RecordCard({
  endpoint,
  value,
  locale,
  categoryHref,
  query,
}: {
  endpoint: ValorantEndpoint;
  value: unknown;
  locale: string;
  categoryHref: string;
  query: Record<string, string>;
}) {
  const label = recordName(value, locale);
  const id = recordId(value);
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const role = record.role && typeof record.role === 'object'
    ? (record.role as Record<string, unknown>).displayName
    : record.role;
  const description = localizedString(record.description, locale) ?? localizedString(role, locale);
  const roleName = localizedString(role, locale);
  const imageKeys = endpoint.category === 'agents'
    ? ['fullPortrait', 'fullPortraitV2', 'displayIcon']
    : endpoint.category === 'maps'
      ? ['listViewIcon', 'splash', 'displayIcon']
      : endpoint.category === 'weapons'
      ? ['displayIcon', 'killStreamIcon']
        : ['displayIcon', 'displayIconSmall', 'icon', 'image'];
  const image = imageKeys
    .map((key) => record[key])
    .find((candidate) => typeof candidate === 'string');
  const href = id
    ? `${categoryHref}/${encodeURIComponent(id)}?${new URLSearchParams({ ...query, source: endpoint.id }).toString()}`
    : undefined;
  return (
    <article className="border-border bg-surface hover:bg-surface-hover group overflow-hidden rounded-2xl border transition-colors focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-bg-primary">
      {typeof image === 'string' && image.startsWith('https://') ? (
        <div className={`bg-bg-secondary relative grid h-44 place-items-center overflow-hidden p-4 ${endpoint.category === 'agents' ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,70,85,0.14),transparent_70%)]' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Catalog imagery is served by arbitrary upstream hosts. */}
          <img src={image} alt="" loading="lazy" className={endpoint.category === 'agents' ? 'h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105' : 'max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105'} />
        </div>
      ) : null}
      <div className="p-4">
        <h2 className="text-text-primary truncate text-base font-semibold">
          {href ? (
            <Link
              prefetch={false}
              href={href}
              className="group relative after:absolute after:inset-0 focus-visible:outline-none"
            >
              {label}
            </Link>
          ) : (
            label
          )}
        </h2>
        {roleName && endpoint.category === 'agents' ? (
          <p className="text-brand mt-1 text-[10px] font-semibold tracking-[0.16em] uppercase">{roleName}</p>
        ) : null}
        {description ? <p className="text-text-tertiary mt-2 line-clamp-2 text-xs leading-5">{description}</p> : null}
      </div>
    </article>
  );
}

export function Pagination({
  href,
  page,
  pageCount,
  query,
}: {
  href: string;
  page: number;
  pageCount: number;
  query: Record<string, string>;
}) {
  const url = (nextPage: number) => {
    const search = new URLSearchParams({ ...query, page: String(nextPage) });
    return `${href}?${search.toString()}`;
  };
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
      <p className="text-text-tertiary text-sm">
        Page {page} of {Math.max(pageCount, 1)}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            className="border-border bg-surface hover:bg-surface-hover rounded-lg border px-4 py-2 text-sm"
            href={url(page - 1)}
          >
            Previous
          </Link>
        ) : (
          <span className="border-border text-text-tertiary rounded-lg border px-4 py-2 text-sm opacity-50">
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link
            className="border-border bg-surface hover:bg-surface-hover rounded-lg border px-4 py-2 text-sm"
            href={url(page + 1)}
          >
            Next
          </Link>
        ) : (
          <span className="border-border text-text-tertiary rounded-lg border px-4 py-2 text-sm opacity-50">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
