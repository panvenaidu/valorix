import Link from 'next/link';
import type { Metadata } from 'next';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';

export const metadata: Metadata = {
  title: 'VALORANT API Catalog',
  description: 'Browse categories and records from the public Valorant-API catalog.',
};

const CATEGORY_COPY: Record<string, string> = {
  agents: 'Agents, playable characters and their abilities.',
  buddies: 'Gun buddies and their upgrade levels.',
  bundles: 'Store bundles with promotional artwork and descriptions.',
  ceremonies: 'Match-end ceremonies and finishing effects.',
  'competitive-tiers': 'Competitive ranks and tier artwork.',
  'content-editions': 'Weapon collection editions.',
  'content-tiers': 'Weapon skin rarity and content tiers.',
  currencies: 'Currencies used across the game.',
  events: 'Limited-time events and event content.',
  gamemodes: 'Game modes and mode metadata.',
  gear: 'Gear such as abilities and equipment.',
  'level-borders': 'Player level borders and artwork.',
  maps: 'Maps, callouts and related map metadata.',
  missions: 'Daily and weekly mission definitions.',
  objectives: 'Objectives used by game modes and missions.',
  'player-cards': 'Player cards and banners.',
  'player-titles': 'Player titles and names.',
  seasons: 'Episodes, acts and season metadata.',
  sprays: 'Sprays, animations and upgrade levels.',
  themes: 'Themes used by the game client.',
  weapons: 'Weapons, skins, chromas and skin levels.',
  version: 'Current game build and client version strings.',
};

export default function CatalogIndexPage() {
  const categories = [...new Set(VALORANT_ENDPOINTS.map((endpoint) => endpoint.category))];
  return (
    <CatalogFrame>
      <section className="mb-8 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">VALORANT catalog</h1>
        <p className="text-text-secondary mt-4 max-w-2xl leading-7">
          Browse the public game data by category. Open a collection to search, choose a locale, and
          inspect individual records.
        </p>
      </section>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-text-primary text-lg font-semibold">Categories</h2>
          <p className="text-text-tertiary mt-1 text-sm">{categories.length} categories</p>
        </div>
      </div>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Catalog categories">
        {categories.map((category) => {
          const mainEndpoint = VALORANT_ENDPOINTS.find((endpoint) => endpoint.id === category);
          const categoryEndpoints = VALORANT_ENDPOINTS.filter(
            (endpoint) => endpoint.category === category,
          );
          const collectionCount = categoryEndpoints.filter(
            (endpoint) => endpoint.dataShape === 'collection',
          ).length;
          const recordCount = categoryEndpoints.filter(
            (endpoint) => endpoint.dataShape === 'item',
          ).length;
          const singletonCount = categoryEndpoints.filter(
            (endpoint) => endpoint.dataShape === 'singleton',
          ).length;
          const title = mainEndpoint?.label ?? category.replaceAll('-', ' ');
          return (
            <Link
              key={category}
              href={`/catalog/${category}`}
              className="border-border bg-surface hover:bg-surface-hover group rounded-2xl border p-5 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-text-primary font-semibold capitalize">{title}</h3>
                  <p className="text-text-tertiary mt-2 text-sm leading-6">
                    {CATEGORY_COPY[category] ??
                      `Explore ${title.toLowerCase()} and related records.`}
                  </p>
                </div>
                <span
                  className="text-text-tertiary group-hover:text-brand text-xl transition-colors"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </div>
              <p className="text-text-tertiary mt-5 text-xs">
                {[
                  collectionCount
                    ? `${collectionCount} ${collectionCount === 1 ? 'collection' : 'collections'}`
                    : '',
                  recordCount
                    ? `${recordCount} record ${recordCount === 1 ? 'route' : 'routes'}`
                    : '',
                  singletonCount ? '1 live value' : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </Link>
          );
        })}
      </section>
    </CatalogFrame>
  );
}
