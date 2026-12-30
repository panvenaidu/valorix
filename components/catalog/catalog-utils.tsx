import Link from 'next/link';
import { SCENE_WIDTHS, artSet } from '@/lib/art';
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
    const asset = record.assetObjectName;
    if (typeof asset === 'string') {
      const episode = asset.match(/Episode\s*(\d+)/i);
      if (episode) return `Episode ${episode[1]} ranks`;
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
      label: 'Language',
      type: 'select',
      value: params.language ?? 'en-US',
      options: locales,
    },
    ...endpoint.queryParams
      .filter((param) => param.name !== 'language')
      .map((param) => ({
        name: param.name,
        label: param.name === 'isPlayableCharacter' ? 'Playable character' : param.name,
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
  first = false,
}: {
  endpoint: ValorantEndpoint;
  value: unknown;
  locale: string;
  categoryHref: string;
  query: Record<string, string>;
  /** On screen when the page opens, so its picture is not held back. */
  first?: boolean;
}) {
  const label = recordName(value, locale);
  const id = recordId(value);
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const role =
    record.role && typeof record.role === 'object'
      ? (record.role as Record<string, unknown>).displayName
      : record.role;
  const description =
    localizedString(record.description, locale) ??
    localizedString(record.tacticalDescription, locale);
  const roleName = localizedString(role, locale);
  const imageKeys =
    endpoint.category === 'agents'
      ? ['displayIcon', 'bustPortrait', 'fullPortrait']
      : endpoint.category === 'maps'
        ? ['listViewIcon', 'splash', 'displayIcon']
        : endpoint.category === 'weapons'
          ? ['displayIcon', 'killStreamIcon']
          : endpoint.category === 'bundles'
            ? ['displayIcon', 'displayIcon2', 'verticalPromoImage']
            : endpoint.category === 'competitive-tiers'
              ? ['largeIcon', 'smallIcon']
          : ['displayIcon', 'displayIconSmall', 'icon', 'image'];
  const tierList = Array.isArray(record.tiers) ? (record.tiers as Record<string, unknown>[]) : [];
  const image =
    imageKeys.map((key) => record[key]).find((candidate) => typeof candidate === 'string') ??
    [...tierList].reverse().map((tier) => tier.largeIcon).find((candidate) => typeof candidate === 'string');
  const href = id
    ? `${categoryHref}/${encodeURIComponent(id)}?${new URLSearchParams({ ...query, source: endpoint.id }).toString()}`
    : undefined;
  const agent = endpoint.category === 'agents';
  const map = endpoint.category === 'maps' || endpoint.category === 'bundles';
  const card = (
    <article data-fx="" className="group relative h-full overflow-hidden border border-white/[0.14] bg-[#0f151c] hover:border-[#ff4655]/50 hover:bg-[#121a23]">
      {typeof image === 'string' && image.startsWith('https://') ? (
        <div
          className={
            agent
              ? 'aspect-[6/5] overflow-hidden bg-[radial-gradient(ellipse_at_bottom,#58313e,#15202d)]'
              : map
                ? 'aspect-video overflow-hidden bg-[#121a24]'
                : 'grid h-44 place-items-center overflow-hidden bg-[radial-gradient(70%_60%_at_50%_50%,rgba(255,255,255,0.05),transparent_70%)]'
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Catalog imagery is served by arbitrary upstream hosts. */}
          <img
            {...(agent || map ? artSet(image, SCENE_WIDTHS, agent ? '(max-width:768px) 46vw, 300px' : '(max-width:640px) 105vw, (max-width:1024px) 54vw, 440px') : { src: image })}
            alt=""
            loading={first ? 'eager' : 'lazy'}
            fetchPriority={first ? 'high' : 'auto'}
            className={`h-full w-full transition-transform duration-500 motion-safe:group-hover:scale-105 ${map ? 'object-cover' : agent ? 'object-contain object-bottom' : 'object-contain p-5 drop-shadow-[0_12px_18px_rgba(0,0,0,0.5)]'}`}
          />
        </div>
      ) : (
        <div className="grid h-20 place-items-center border-b border-white/[0.05] bg-[repeating-linear-gradient(135deg,rgba(255,255,255,0.02)_0_8px,transparent_8px_16px)]">
          <span className="font-mono-hud text-[10px] tracking-[0.2em] text-[#8b94a1] uppercase">{endpoint.label}</span>
        </div>
      )}
      <div className="p-4">
        <h2
          className={
            agent || map
              ? 'display text-3xl break-words text-[#f3f1ec]'
              : 'text-[15px] font-semibold break-words text-[#e5e8ec] group-hover:text-white'
          }
        >
          {label}
        </h2>
        {agent && (
          <p className="mt-1.5 text-[10.5px] font-bold tracking-[0.16em] text-[#ff6b77] uppercase">
            {roleName || 'Non-playable'}
          </p>
        )}
        {!agent && description && description.trim().toLowerCase() !== label.trim().toLowerCase() ? (
          <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-[#8a93a1]">{description}</p>
        ) : null}
      </div>
      <span aria-hidden="true" className="absolute top-3 right-3 size-3 border-t-2 border-r-2 border-white/25 transition-all group-hover:size-4 group-hover:border-white/70" />
    </article>
  );
  return href ? (
    <Link
      href={href}
      prefetch={false}
      className="min-w-0"
    >
      {card}
    </Link>
  ) : (
    card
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
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
      <p className="font-mono-hud text-xs tracking-[0.12em] text-[#8b94a1] uppercase">
        Page {String(page).padStart(2, '0')} / {String(Math.max(pageCount, 1)).padStart(2, '0')}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            className="btn btn-ghost"
            href={url(page - 1)}
          >
            Previous
          </Link>
        ) : (
          <span className="btn btn-ghost pointer-events-none opacity-30">
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link
            className="btn btn-primary"
            href={url(page + 1)}
          >
            Next
          </Link>
        ) : (
          <span className="btn btn-ghost pointer-events-none opacity-30">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
