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
    const total = matching.length;
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const rows = matching.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
    const listQuery = Object.fromEntries(
      Object.entries({ ...supportedFilters, language, q, endpoint: selected.id }).filter(
        ([, value]) => value,
      ),
    );
    const related = collections.filter((endpoint) => endpoint.id !== selected.id);
    return (
      <CatalogFrame>
        <div className="mb-6">
          <Link className="text-text-tertiary hover:text-text-primary text-sm" href="/catalog">
            Catalog
          </Link>
          <span className="text-text-tertiary mx-2">/</span>
          <span className="text-text-secondary text-sm">{title}</span>
        </div>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-5xl font-bold uppercase sm:text-6xl">
              {selected.label}
            </h1>
          </div>
          <div className="text-text-tertiary text-sm">
            <span className="text-text-primary font-semibold">{total.toLocaleString()}</span>{' '}
            {total === 1 ? 'result' : 'results'}
          </div>
        </div>
        {related.length ? (
          <nav
            className="mb-5 flex max-w-full gap-2 overflow-x-auto pb-1"
            aria-label="Related collections"
          >
            {related.map((endpoint) => (
              <Link
                key={endpoint.id}
                href={`${collectionHref}?endpoint=${endpoint.id}&language=${encodeURIComponent(language)}`}
                className="border-border bg-surface hover:bg-surface-hover text-text-secondary shrink-0 rounded-full border px-3 py-1.5 text-xs"
              >
                {endpoint.label}
              </Link>
            ))}
          </nav>
        ) : null}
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
                ? 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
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
          <div className="border-border bg-surface rounded-2xl border px-6 py-14 text-center">
            <h2 className="text-lg font-semibold">No matching records</h2>
            <p className="text-text-tertiary mt-2 text-sm">
              Try a different search term or clear a filter.
            </p>
            <Link
              href={`${collectionHref}?${new URLSearchParams({ endpoint: selected.id, language }).toString()}`}
              className="text-brand mt-5 inline-block text-sm font-medium"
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
    <section className="border-border bg-surface mx-auto my-auto w-full max-w-2xl rounded-2xl border p-7 text-center">
      <p className="text-brand text-xs font-semibold tracking-[0.2em] uppercase">
        Catalog unavailable
      </p>
      <h1 className="mt-3 text-2xl font-bold">Could not load {title}</h1>
      <p className="text-text-secondary mt-3 text-sm leading-6">
        The upstream catalog did not return data. Please try again in a moment.
      </p>
      {message ? <p className="text-text-tertiary mt-3 text-xs">{message}</p> : null}
      <Link
        href="/catalog"
        className="bg-brand hover:bg-brand-dark mt-6 inline-flex rounded-lg px-4 py-2 text-sm font-semibold text-white"
      >
        Back to catalog
      </Link>
    </section>
  );
}
