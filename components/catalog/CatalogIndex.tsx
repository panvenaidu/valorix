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
  const visible = groups.flatMap((group) => {
    const matches = [group.title, group.slug, group.description].some((text) => text.toLowerCase().includes(term));
    const collections = matches ? group.collections : group.collections.filter((item) => item.label.toLowerCase().includes(term));
    return matches || collections.length ? [{ ...group, collections }] : [];
  });
  const featured = query ? [] : ['agents', 'maps', 'weapons'];
  return (
    <div className="w-full">
      <header className="rise mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="eyebrow">{query ? 'Search' : 'Everything in the game'}</span>
          <h1 className="display mt-3.5 text-[clamp(60px,8vw,128px)] text-[#f3f1ec]">{query ? 'Results' : 'Catalog'}</h1>
          <p className="mt-3.5 max-w-xl leading-relaxed text-[#8f98a5]">
            {query
              ? `${visible.length} matching categories for “${query}”.`
              : 'Agents, maps and weapons, plus every cosmetic, rank, contract and season in one place.'}
          </p>
          {query && (
            <Link className="btn btn-ghost mt-5" href="/catalog">
              Clear search
            </Link>
          )}
        </div>
        <form action="/catalog" className="relative w-full max-w-sm">
          <input name="q" defaultValue={query} type="search" placeholder="Filter collections" className="field" aria-label="Filter collections" />
        </form>
      </header>
      {!query && (
        <div className="stagger mb-14 grid gap-3.5 md:grid-cols-3">
          {featured.map((slug) => (
            <Link
              key={slug}
              href={`/catalog/${slug}`}
              data-fx=""
              className="group relative isolate flex h-64 items-end overflow-hidden border border-white/[0.07] bg-[radial-gradient(80%_70%_at_50%_40%,rgba(255,70,85,0.18),#0f151c)] p-6 hover:border-[#ff4655]/50"
            >
              <Image
                fill
                sizes="(max-width:768px) 95vw, 32vw"
                src={artwork[slug]!}
                alt=""
                className={`-z-10 transition-transform duration-700 group-hover:scale-105 ${slug === 'weapons' ? 'object-contain p-10' : 'object-cover object-[50%_25%]'}`}
              />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#090d12] via-[#090d12]/30 to-transparent" />
              <span>
                <span className="block text-[10.5px] font-bold tracking-[0.2em] text-[#ff6b77] uppercase">Featured</span>
                <span className="display mt-2 block text-6xl text-[#f3f1ec]">{slug}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
      <section aria-label="Collections">
        {!query && (
          <div className="mb-5 flex items-baseline gap-4 border-b border-white/[0.07] pb-4">
            <h2 className="display text-5xl text-[#f3f1ec]">All collections</h2>
            <span className="font-mono-hud text-xs text-[#ff6b77]">{visible.length}</span>
          </div>
        )}
        {!visible.length && <p className="py-12 text-center text-[#8a93a1]">Try another name, such as maps or weapon skins.</p>}
        <div className="stagger grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((group) => (
            <article key={group.slug} className="panel group relative flex flex-col p-6 transition-colors hover:border-white/20">
              <h3>
                <Link className="display text-3xl text-[#f3f1ec] after:absolute after:inset-0 group-hover:text-white" href={`/catalog/${group.slug}`}>
                  {group.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8a93a1]">{group.description}</p>
              {group.collections.some((item) => item.id !== group.slug) && (
                <div className="relative z-10 mt-4 flex flex-wrap gap-2">
                  {group.collections
                    .filter((item) => item.id !== group.slug)
                    .map((item) => (
                      <Link className="chip" style={{ height: 30, fontSize: 11 }} key={item.id} href={`/catalog/${group.slug}?endpoint=${item.id}`}>
                        {item.label}
                      </Link>
                    ))}
                </div>
              )}
              <span aria-hidden="true" className="absolute top-5 right-5 text-[#8b94a1] transition-colors group-hover:text-[#ff4655]">
                ↗
              </span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
