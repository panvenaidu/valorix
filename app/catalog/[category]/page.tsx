import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { CatalogControls } from '@/components/catalog/CatalogControls';
import { CatalogRecord } from '@/components/catalog/CatalogRecord';
import {
  Pagination,
  PAGE_SIZE,
  RecordCard,
  recordName,
  searchText,
  makeFilterOptions,
} from '@/components/catalog/catalog-utils';
import { getEndpointById, LOCALE_OPTIONS, VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { getValorantCatalogSingleton, listValorantCatalog } from '@/services/valorant';
import { PageHeader } from '@/components/catalog/PageHeader';
import { AgentsBrowser, type AgentCard } from '@/components/agents/AgentsBrowser';
import { MapsBrowser } from '@/components/maps/MapsBrowser';
import { WeaponsBrowser } from '@/components/weapons/WeaponsBrowser';
import { CeremoniesView, ContractsView, GameModesView } from '@/components/catalog/Special';
import { TIER_FALLBACK, agentArt, agentGradient, cleanAgents, isStandardMap, type Agent, type GameMap, type Weapon } from '@/lib/game';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type PageProps = { params: Promise<{ category: string }>; searchParams: SearchParams };
const ALL_LOCALES = LOCALE_OPTIONS;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function categoryTitle(category: string) {
  return getEndpointById(category)?.label ?? category.replaceAll('-', ' ');
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  return {
    title: `${categoryTitle(category)} catalog`,
    description: `Browse the ${categoryTitle(category)} VALORANT API catalog.`,
    alternates: { canonical: `/catalog/${category}` },
  };
}

export default async function CatalogCategoryPage({ params, searchParams }: PageProps) {
  const [{ category }, raw] = await Promise.all([params, searchParams]);
  const endpoints = VALORANT_ENDPOINTS.filter((endpoint) => endpoint.category === category);
  if (!endpoints.length) notFound();

  const language = one(raw.language) ?? 'en-US';
  const selectedId = one(raw.endpoint);
  const collections = endpoints.filter((endpoint) => endpoint.dataShape === 'collection');
  const selected =
    collections.find(({ id }) => id === selectedId) ??
    collections.find(({ id }) => id === category) ??
    collections[0];
  const title = categoryTitle(category);
  const collectionHref = `/catalog/${category}`;

  const featured = ['agents', 'maps', 'weapons', 'ceremonies', 'contracts', 'gamemodes'].includes(category) && selected?.id === category && language === 'en-US' && !one(raw.q);
  if (featured) {
    const custom = await renderFeatured(category, one(raw.role));
    if (custom) return custom;
  }

  if (!selected) {
    const singleton = endpoints.find((endpoint) => endpoint.dataShape === 'singleton');
    if (!singleton) notFound();
    try {
      const result = await getValorantCatalogSingleton(singleton.id);
      return (
        <CatalogFrame>
          <div className="mt-7">
            <CatalogRecord record={result.data} title={title} collectionHref="/catalog" />
          </div>
        </CatalogFrame>
      );
    } catch {
      return (
        <CatalogFrame>
          <CatalogLoadError title={title} />
        </CatalogFrame>
      );
    }
  }

  const supportedFilters: Record<string, string> = {};
  for (const param of selected.queryParams) {
    if (param.name === 'language') continue;
    const value = one(raw[param.name]);
    if (value) supportedFilters[param.name] = value;
  }
  const q = (one(raw.q) ?? '').trim().slice(0, 120);
  const requestedPage = Number.parseInt(one(raw.page) ?? '1', 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
  const controls = [
    { name: 'q', label: 'Search this catalog', type: 'text' as const, value: q },
    ...makeFilterOptions(selected, { ...supportedFilters, language }, ALL_LOCALES),
  ];

  try {
    const response = await listValorantCatalog<unknown>(selected.id, {
      language,
      filters: supportedFilters,
    });
    const data = Array.isArray(response.data) ? response.data : [];
    const matching = q
      ? data.filter((item) => searchText(item, language).includes(q.toLowerCase()))
      : [...data];
    if (category === 'agents' || category === 'maps') {
      const priority = (item: unknown) => {
        const record = item as Record<string, unknown>;
        return Number(
          category === 'agents' ? record.isPlayableCharacter : Boolean(record.tacticalDescription),
        );
      };
      const names = new Intl.Collator(language === 'all' ? 'en-US' : language);
      matching.sort(
        (a, b) =>
          priority(b) - priority(a) ||
          names.compare(recordName(a, language), recordName(b, language)),
      );
    }
    const tierName = selected.id === 'weapon-skins' ? one(raw.tier) : undefined;
    const tierId = tierName ? Object.entries(TIER_FALLBACK).find(([, tier]) => tier.name.toLowerCase() === tierName.toLowerCase())?.[0] : undefined;
    if (tierId) {
      const kept = matching.filter((item) => (item as Record<string, unknown>).contentTierUuid === tierId);
      matching.length = 0;
      matching.push(...kept);
    }
    const total = matching.length;
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const rows = matching.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const listQuery = Object.fromEntries(
      Object.entries({ ...supportedFilters, language, q, endpoint: selected.id, tier: tierId ? (tierName ?? '') : '' }).filter(
        ([, value]) => value,
      ),
    );
    const related = collections.filter((endpoint) => endpoint.id !== selected.id);
    return (
      <CatalogFrame>
        <PageHeader
          crumbs={[['Catalog', '/catalog'], [title, collectionHref]]}
          eyebrow="Collection"
          title={selected.label}
          aside={
            <div className="panel px-6 py-4">
              <b className="display block text-5xl text-[#f3f1ec]">{total.toLocaleString()}</b>
              <span className="mt-1 block text-[11px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">
                {total === 1 ? 'Result' : 'Results'}
              </span>
            </div>
          }
        />
        {related.length ? (
          <div className="glass rail mb-5">
          <nav className="rail-track no-scrollbar" data-lens="" aria-label="Related collections">
            {related.map((endpoint) => (
              <Link
                key={endpoint.id}
                href={`${collectionHref}?endpoint=${endpoint.id}&language=${encodeURIComponent(language)}`}
                className="chip shrink-0"
              >
                {endpoint.label}
              </Link>
            ))}
          </nav>
          </div>
        ) : null}
        {selected.id === 'weapon-skins' && (
          <div className="glass rail mb-5">
          <nav className="rail-track no-scrollbar" data-lens="" aria-label="Filter by edition">
            {[{ name: 'All', color: '#ff4655' }, ...Object.values(TIER_FALLBACK).sort((a, b) => b.rank - a.rank)].map((tier) => {
              const on = tier.name === 'All' ? !tierId : tierName?.toLowerCase() === tier.name.toLowerCase();
              const params = new URLSearchParams({ endpoint: selected.id, language, ...(q ? { q } : {}), ...(tier.name === 'All' ? {} : { tier: tier.name }) });
              return (
                <Link key={tier.name} href={`${collectionHref}?${params}`} className="chip shrink-0" aria-current={on ? 'page' : undefined} style={{ ['--chip' as string]: tier.color }}>
                  {tier.name}
                </Link>
              );
            })}
          </nav>
          </div>
        )}
        <CatalogControls
          key={`${selected.id}:${language}:${q}`}
          controls={controls}
          action={collectionHref}
          hidden={{ endpoint: selected.id }}
          resetHref={`${collectionHref}?${new URLSearchParams({ endpoint: selected.id, language }).toString()}`}
        />
        {rows.length ? (
          <section
            className={
              category === 'agents'
                ? 'stagger grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                : 'stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            }
            aria-label={`${selected.label} records`}
          >
            {rows.map((record, index) => (
              <RecordCard
                key={`${String((record as Record<string, unknown>)?.uuid ?? (record as Record<string, unknown>)?.id ?? index)}`}
                endpoint={selected}
                value={record}
                locale={language}
                categoryHref={collectionHref}
                query={{ ...listQuery, page: String(currentPage) }}
              />
            ))}
          </section>
        ) : (
          <div className="border border-dashed border-white/10 px-6 py-16 text-center">
            <h2 className="display text-4xl">No matching records</h2>
            <p className="text-text-tertiary mt-2 text-sm">
              Try a different search term or clear a filter.
            </p>
            <Link
              href={`${collectionHref}?${new URLSearchParams({ endpoint: selected.id, language }).toString()}`}
              className="btn btn-ghost mt-6"
            >
              Clear filters
            </Link>
          </div>
        )}
        {total > 0 ? (
          <Pagination
            href={collectionHref}
            page={currentPage}
            pageCount={pageCount}
            query={listQuery}
          />
        ) : null}
      </CatalogFrame>
    );
  } catch (error) {
    return (
      <CatalogFrame>
        <CatalogLoadError
          title={selected.label}
          message={error instanceof Error ? error.message : undefined}
        />
      </CatalogFrame>
    );
  }
}

function CatalogLoadError({ title, message }: { title: string; message?: string }) {
  return (
    <section className="panel mx-auto my-16 w-full max-w-2xl p-10 text-center">
      <p className="text-brand text-xs font-semibold tracking-[0.2em] uppercase">
        Catalog unavailable
      </p>
      <h1 className="display mt-4 text-5xl">Could not load {title}</h1>
      <p className="text-text-secondary mt-3 text-sm leading-6">
        The upstream catalog did not return data. Please try again in a moment.
      </p>
      {message ? <p className="text-text-tertiary mt-3 text-xs">{message}</p> : null}
      <Link
        href="/catalog"
        className="btn btn-primary mt-8"
      >
        Back to catalog
      </Link>
    </section>
  );
}

async function renderFeatured(category: string, role?: string) {
  try {
    if (category === 'agents') {
      const response = await listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } });
      const agents = cleanAgents(response.data);
      const cards: AgentCard[] = agents.map((agent) => ({
        uuid: agent.uuid,
        name: agent.displayName,
        role: agent.role?.displayName ?? 'Agent',
        roleIcon: agent.role?.displayIcon,
        portrait: agentArt(agent),
        background: agent.background,
        gradient: agentGradient(agent),
      }));
      return (
        <CatalogFrame>
          <PageHeader
            eyebrow="The roster"
            title="Agents"
            text="Every playable agent, sorted by role. Pick one to see their kit, role and story."
            aside={<Stat value={cards.length} label="Agents" />}
          />
          <AgentsBrowser agents={cards} initialRole={role} />
        </CatalogFrame>
      );
    }
    if (category === 'maps') {
      const response = await listValorantCatalog<GameMap>('maps');
      const standard = response.data.filter(isStandardMap).length;
      return (
        <CatalogFrame>
          <PageHeader
            eyebrow="Battlegrounds"
            title="Maps"
            text="Every competitive map with its layout, spike sites and full callout list."
            aside={<Stat value={standard} label="Competitive maps" />}
          />
          <MapsBrowser maps={response.data} />
        </CatalogFrame>
      );
    }
    if (category === 'ceremonies') {
      const response = await listValorantCatalog<Record<string, unknown>>('ceremonies');
      return (
        <CatalogFrame>
          <PageHeader eyebrow="End of round" title="Ceremonies" text="The banners the game shows after a big play, what each one means, and an example." />
          <CeremoniesView items={response.data} />
        </CatalogFrame>
      );
    }
    if (category === 'contracts') {
      const [contracts, agents] = await Promise.all([
        listValorantCatalog<Record<string, unknown>>('contracts'),
        listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
      ]);
      return (
        <CatalogFrame>
          <PageHeader eyebrow="Agent gear" title="Contracts" text="Every agent's gear, sorted by role, plus battle passes and event passes." />
          <ContractsView contracts={contracts.data} agents={cleanAgents(agents.data)} />
        </CatalogFrame>
      );
    }
    if (category === 'gamemodes') {
      const [modes, maps] = await Promise.all([
        listValorantCatalog<Record<string, unknown>>('gamemodes'),
        listValorantCatalog<GameMap>('maps').catch(() => ({ data: [] as GameMap[] })),
      ]);
      const pick = (name: string) => maps.data.find((map) => map.displayName === name)?.splash ?? '';
      const splash: Record<string, string> = {
        standard: pick('Ascent'), competitive: pick('Haven'), unrated: pick('Bind'), swiftplay: pick('Lotus'),
        'spike rush': pick('Split'), deathmatch: pick('Breeze'), escalation: pick('Icebox'), 'team deathmatch': pick('Sunset'),
        replication: pick('Pearl'), premier: pick('Abyss'), 'snowball fight': pick('Icebox'),
      };
      return (
        <CatalogFrame>
          <PageHeader eyebrow="Play" title="Game modes" text="Every way to play, from ranked to quick fun modes." />
          <GameModesView modes={modes.data} splash={splash} />
        </CatalogFrame>
      );
    }
    if (category === 'weapons') {
      const response = await listValorantCatalog<Weapon>('weapons');
      const weapons: Weapon[] = response.data.map((weapon) => ({ ...weapon, skins: (weapon.skins ?? []).map((skin) => ({ uuid: skin.uuid, displayName: skin.displayName })) }));
      return (
        <CatalogFrame>
          <PageHeader
            eyebrow="Arsenal"
            title="Weapons"
            text="Every gun in the buy menu with cost, fire rate, magazine and headshot damage. Open one for full stats and skins."
            aside={
              <div className="flex flex-wrap gap-3">
                <Stat value={weapons.length} label="Weapons" />
                <Stat value={response.data.reduce((sum, weapon) => sum + (weapon.skins?.length ?? 0), 0)} label="Skins" />
              </div>
            }
          />
          <WeaponsBrowser weapons={weapons} />
        </CatalogFrame>
      );
    }
  } catch {
    return null;
  }
  return null;
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="panel min-w-36 px-6 py-5">
      <b className="display block text-6xl text-[#f3f1ec]">{value.toLocaleString()}</b>
      <span className="mt-2 block text-[11px] font-bold tracking-[0.18em] text-[#8b94a1] uppercase">{label}</span>
    </div>
  );
}
