import Image from 'next/image';
import Link from 'next/link';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';

type Group = {
  slug: string;
  title: string;
  description: string;
  collections: typeof VALORANT_ENDPOINTS[number][];
  singleton: typeof VALORANT_ENDPOINTS[number] | undefined;
};

const CATEGORY_COPY: Record<string, string> = {
  agents: 'Meet the agents and explore their abilities.',
  buddies: 'Gun buddies, levels, and the details behind every charm.',
  bundles: 'Discover featured collections and store bundles.',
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
  maps: 'Battlefields, layout details, and map metadata.',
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

function titleCase(value: string) {
  return value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getGroups(): Group[] {
  const categories = [...new Set(VALORANT_ENDPOINTS.map((endpoint) => endpoint.category))];
  return categories.map((slug) => {
    const endpoints = VALORANT_ENDPOINTS.filter((endpoint) => endpoint.category === slug);
    const root = endpoints.find((endpoint) => endpoint.id === slug);
    return {
      slug,
      title: root?.label ?? titleCase(slug),
      description: CATEGORY_COPY[slug] ?? `Explore ${titleCase(slug).toLowerCase()} game data.`,
      collections: endpoints.filter((endpoint) => endpoint.dataShape === 'collection'),
      singleton: endpoints.find((endpoint) => endpoint.dataShape === 'singleton'),
    };
  });
}

const artwork: Record<string, string> = {
  agents: '/spotlight/jett.webp',
  weapons: '/catalog/vandal.webp',
  maps: '/dashboard/ascent.webp',
};

export function CatalogIndex({ query }: { query: string }) {
  const groups = getGroups();
  const term = query.toLowerCase();
  const visible = groups.flatMap(group => {
    const matches = [group.title, group.slug, group.description].some(text => text.toLowerCase().includes(term));
    const collections = matches ? group.collections : group.collections.filter(item => item.label.toLowerCase().includes(term));
    return matches || collections.length ? [{ ...group, collections }] : [];
  });
  const featured = query ? [] : ['agents', 'weapons', 'maps'];
  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-8">
        <h1 className="font-display text-5xl font-bold uppercase sm:text-6xl">{query ? 'Search results' : 'Game catalog'}</h1>
        <p className="text-text-secondary mt-2">{query ? `${visible.length} matching categories for “${query}”` : 'Browse VALORANT agents, maps, weapons and cosmetics.'}</p>
        {query && <Link className="mt-2 inline-block text-brand-light underline" href="/catalog">Clear search</Link>}
      </header>
      {!query && <div className="mb-10 grid gap-4 sm:grid-cols-3">{featured.map(slug => (
        <Link key={slug} href={`/catalog/${slug}`} className="group relative isolate flex h-44 items-end overflow-hidden rounded-lg border border-border bg-[#29262c] p-5">
          <Image fill sizes="(max-width:640px) 95vw,30vw" src={artwork[slug]!} alt="" className={slug === 'weapons' ? 'object-contain p-6' : 'object-cover object-[50%_28%]'} />
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
          <span className="font-display relative text-3xl font-bold uppercase group-hover:text-brand-light">{slug}</span>
        </Link>))}</div>}
      <section aria-label="Collections">
        {!query && <h2 className="font-display mb-4 text-3xl font-bold">All collections</h2>}
        {!visible.length && <p>Try another collection name, such as maps or weapon skins.</p>}
        <div className="grid gap-3 md:grid-cols-2">{visible.map(group => (
          <article key={group.slug} className="rounded-lg border border-border bg-surface p-5">
            <h3><Link className="text-lg font-semibold hover:text-brand-light" href={`/catalog/${group.slug}`}>{group.title} <span aria-hidden="true">↗</span></Link></h3>
            <p className="text-text-secondary mt-1 text-sm">{group.description}</p>
            {group.collections.some(item => item.id !== group.slug) && <div className="mt-3 flex flex-wrap gap-2">{group.collections.filter(item => item.id !== group.slug).map(item => (
              <Link className="rounded border border-border px-3 py-2 text-sm hover:border-brand" key={item.id} href={`/catalog/${group.slug}?endpoint=${item.id}`}>{item.label}</Link>))}</div>}
          </article>))}</div>
      </section>
    </div>
  );
}
