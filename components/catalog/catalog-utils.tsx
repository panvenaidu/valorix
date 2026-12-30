import Link from 'next/link';
import { ICON_WIDTHS, SCENE_WIDTHS, artSet } from '@/lib/art';
import { TIER_FALLBACK } from '@/lib/game';
import type { CatalogOption, ValorantEndpoint, ValorantEndpointCategory } from '@/lib/valorant-catalog';
import { Caption, Stage, kit } from './kit';
import styles from './collections.module.css';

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

/** "Purchase {Num} {Num}|plural(one=Shield,other=Shields)" is the game's own template for "Purchase Shields". */
function tidyDirective(text: string) {
  return text
    .replace(/\{\w+\}\|plural\([^)]*other=([^),]+)[^)]*\)/gi, '$1')
    .replace(/\{\w+\}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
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
      if (result) return key === 'directive' ? tidyDirective(result) : result;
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
        .replace(/_?(?:Primary|Data)Asset(?:V\d+)?$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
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

/** One line about each category, used on the catalog page and at the top of the category itself. */
export const CATEGORY_COPY: Record<string, string> = {
  agents: 'Meet the agents and explore their abilities.',
  buddies: 'Gun buddies, levels, and the details behind every charm.',
  bundles: 'Featured collections and store bundles.',
  ceremonies: 'Finishing moments and end-of-match effects.',
  contracts: 'Progression paths, chapters, and contract rewards.',
  'competitive-tiers': 'Rank emblems and competitive progression.',
  'content-editions': 'The collection editions behind weapon releases.',
  'content-tiers': 'Rarity tiers and their visual identity.',
  currencies: 'The currencies used throughout VALORANT.',
  events: 'Limited-time events and their game content.',
  gamemodes: 'Modes, equipment, and ways to play.',
  flex: 'The expressive items players can show off in game.',
  gear: 'Equipment and tools used in the field.',
  'level-borders': 'Player card borders earned as you level up.',
  maps: 'Battlefields, layout details, and callouts.',
  missions: 'Daily and weekly objectives for your next session.',
  objectives: 'The goals that shape each round and mission.',
  'player-cards': 'Artwork and banners for your player profile.',
  'player-titles': 'Titles that add a little character to your name.',
  seasons: 'Episodes, acts, and competitive season history.',
  sprays: 'Sprays, their levels, and in-game animations.',
  themes: 'The visual themes behind in-game releases.',
  weapons: 'Weapons, skin collections, upgrades, and chromas.',
  version: 'The current live game build and client version.',
};

const DAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** "Apr 30 – Jun 26, 2024". Undefined for the year 1 dates the game uses to say "none". */
export function dateRange(start: unknown, end: unknown): string | undefined {
  const read = (value: unknown) => {
    const date = typeof value === 'string' ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) && date.getUTCFullYear() > 1970 ? date : null;
  };
  const from = read(start);
  const to = read(end);
  // Servers and browsers put different thin spaces around the dash, so they are all made plain.
  if (from && to && to > from) return DAY.formatRange(from, to).replace(/\s*[–-]\s*/g, ' – ');
  if (from) return `From ${DAY.format(from)}`;
  if (to) return `Until ${DAY.format(to)}`;
  return undefined;
}

export type ArtShape = {
  shape: 'square' | 'wide' | 'tall';
  /** The picture covers the whole tile. */
  fill?: boolean;
  /** White cutouts, and art painted for a dark ground, only show on near-black. */
  dark?: boolean;
};

const SHAPES: Partial<Record<ValorantEndpointCategory, ArtShape>> = {
  agents: { shape: 'square', fill: true, dark: true },
  maps: { shape: 'wide', fill: true, dark: true },
  bundles: { shape: 'wide', fill: true, dark: true },
  weapons: { shape: 'wide' },
  'player-cards': { shape: 'tall', fill: true },
  // The Radiant badge glows white, so it needs a dark ground.
  'competitive-tiers': { shape: 'square', dark: true },
  gamemodes: { shape: 'square', dark: true },
  gear: { shape: 'square', dark: true },
  currencies: { shape: 'square', dark: true },
  themes: { shape: 'square', dark: true },
};
const IMAGE_KEYS: Partial<Record<ValorantEndpointCategory, string[]>> = {
  agents: ['displayIcon', 'bustPortrait', 'fullPortrait'],
  maps: ['listViewIcon', 'splash', 'displayIcon'],
  weapons: ['displayIcon', 'fullRender', 'killStreamIcon'],
  bundles: ['displayIcon', 'displayIcon2', 'verticalPromoImage'],
  'competitive-tiers': ['largeIcon', 'smallIcon'],
  'player-cards': ['largeArt', 'displayIcon'],
  sprays: ['fullTransparentIcon', 'displayIcon'],
  'level-borders': ['smallPlayerCardAppearance', 'levelNumberAppearance'],
  currencies: ['largeIcon', 'displayIcon'],
};
/** Collections that are words, not pictures. They read better as a list. */
const TEXT_ONLY: ValorantEndpointCategory[] = ['ceremonies', 'content-editions', 'contracts', 'events', 'missions', 'objectives', 'player-titles', 'seasons'];

export function isTextOnly(endpoint: ValorantEndpoint) {
  return TEXT_ONLY.includes(endpoint.category);
}

export function gridClass(endpoint: ValorantEndpoint) {
  if (isTextOnly(endpoint)) return kit.rows!;
  const { shape } = SHAPES[endpoint.category] ?? { shape: 'square' as const };
  return `${styles.grid} ${styles[shape]}`;
}

type Loose = Record<string, unknown>;

function recordImage(endpoint: ValorantEndpoint, record: Loose): string | undefined {
  const keys = IMAGE_KEYS[endpoint.category] ?? ['displayIcon', 'displayIconSmall', 'icon', 'image'];
  const tiers = Array.isArray(record.tiers) ? (record.tiers as Loose[]) : [];
  const image =
    keys.map((key) => record[key]).find((candidate) => typeof candidate === 'string') ??
    [...tiers].reverse().map((tier) => tier.largeIcon).find((candidate) => typeof candidate === 'string');
  return typeof image === 'string' && image.startsWith('https://') ? image : undefined;
}

/** A small copy of the picture, no wider than its tile needs. */
function tileArt(endpoint: ValorantEndpoint, image: string) {
  switch (endpoint.category) {
    case 'maps':
    case 'bundles':
      return artSet(image, SCENE_WIDTHS, '(max-width:640px) 105vw, (max-width:1024px) 54vw, 460px');
    case 'agents':
      return artSet(image, ICON_WIDTHS, '(max-width:640px) 46vw, 300px');
    case 'player-cards':
      return artSet(image, [160, 240, 320], '(max-width:640px) 46vw, 220px');
    case 'weapons':
      return artSet(image, [320, 480], '(max-width:640px) 80vw, 380px');
    case 'sprays':
      return artSet(image, [160, 240, 320], '(max-width:640px) 36vw, 200px');
    default:
      return { src: image };
  }
}

function lastPart(value: unknown) {
  return typeof value === 'string' ? value.split('::').pop()?.replace(/([a-z])([A-Z])/g, '$1 $2') : undefined;
}

/** "ACT I" says little on its own, so the episode comes from the season's file name: "Episode 8, Act 3". */
export function seasonName(record: Record<string, unknown>): string | undefined {
  const file = typeof record.assetPath === 'string' ? /Season_Episode([A-Z]?\d+(?:-\d+)?)(?:_Act(\d+))?_/i.exec(record.assetPath) : null;
  if (!file) return undefined;
  const episode = /^\d+$/.test(file[1]!) ? `Episode ${file[1]}` : file[2] ? file[1]!.replace(/-\d+$/, '') : file[1]!.replace('-', ', part ');
  return file[2] ? `${episode}, Act ${file[2]}` : episode;
}

/** The small line under a name. */
function recordNote(endpoint: ValorantEndpoint, record: Loose, label: string, locale: string): string | undefined {
  if (endpoint.category === 'agents') {
    const role = record.role && typeof record.role === 'object' ? (record.role as Loose).displayName : record.role;
    return localizedString(role, locale) || 'Non-playable';
  }
  if (endpoint.category === 'seasons' || endpoint.category === 'events') return dateRange(record.startTime, record.endTime);
  if (endpoint.category === 'missions') {
    const xp = typeof record.xpGrant === 'number' && record.xpGrant > 0 ? `${record.xpGrant.toLocaleString('en-US')} XP` : undefined;
    return [lastPart(record.type), xp, dateRange(record.activationDate, record.expirationDate)].filter(Boolean).join(' · ') || undefined;
  }
  if (endpoint.id === 'weapon-skins') return TIER_FALLBACK[String(record.contentTierUuid)]?.name;
  const description = localizedString(record.description, locale) ?? localizedString(record.tacticalDescription, locale);
  return description && description.trim().toLowerCase() !== label.trim().toLowerCase() ? description : undefined;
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
  const record = value && typeof value === 'object' ? (value as Loose) : {};
  const name = recordName(value, locale);
  const label =
    (endpoint.category === 'player-titles' && localizedString(record.titleText, locale)) ||
    (endpoint.category === 'seasons' && seasonName(record)) ||
    name;
  const note = recordNote(endpoint, record, label, locale);
  const id = recordId(value);
  const href = id
    ? `${categoryHref}/${encodeURIComponent(id)}?${new URLSearchParams({ ...query, source: endpoint.id }).toString()}`
    : undefined;

  if (isTextOnly(endpoint)) {
    const words = (
      <span>
        <b>{label}</b>
        {note && <small className="line-clamp-2">{note}</small>}
      </span>
    );
    return (
      <li>
        {href ? (
          <Link href={href} prefetch={false} className={kit.row}>
            {words}
          </Link>
        ) : (
          <div className={kit.row}>{words}</div>
        )}
      </li>
    );
  }

  const { shape, fill, dark } = SHAPES[endpoint.category] ?? ({ shape: 'square' } as ArtShape);
  const image = recordImage(endpoint, record);
  const tier = endpoint.id === 'weapon-skins' ? TIER_FALLBACK[String(record.contentTierUuid)] : undefined;
  const card = (
    <>
      <Stage
        shape={shape}
        fill={fill && Boolean(image)}
        tone={dark ? 'tone-dark' : ''}
        {...(image ? tileArt(endpoint, image) : {})}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : 'auto'}
      />
      <Caption title={label}>
        {note && (
          <span className={tier ? styles.tierNote : 'line-clamp-2'}>
            {tier && <i aria-hidden="true" style={{ background: tier.color }} />}
            {note}
          </span>
        )}
      </Caption>
    </>
  );
  return (
    <li className="min-w-0">
      {href ? (
        <Link href={href} prefetch={false} className={kit.item}>
          {card}
        </Link>
      ) : (
        <div className={kit.item}>{card}</div>
      )}
    </li>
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
  if (pageCount <= 1) return null;
  const url = (nextPage: number) => {
    const search = new URLSearchParams({ ...query, page: String(nextPage) });
    return `${href}?${search.toString()}`;
  };
  const step = (label: string, to: number, on: boolean, look: string) =>
    on ? (
      <Link className={`btn ${look}`} href={url(to)}>
        {label}
      </Link>
    ) : (
      <span className="btn btn-ghost pointer-events-none opacity-40" aria-disabled="true">
        {label}
      </span>
    );
  return (
    <nav className={styles.pages} aria-label="Pages">
      {step('Previous', page - 1, page > 1, 'btn-ghost')}
      <p>
        Page {page} of {pageCount}
      </p>
      {step('Next', page + 1, page < pageCount, 'btn-primary')}
    </nav>
  );
}
