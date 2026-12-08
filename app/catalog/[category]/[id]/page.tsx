import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { CatalogRecord } from '@/components/catalog/CatalogRecord';
import { recordName } from '@/components/catalog/catalog-utils';
import { getEndpointById, VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { getValorantCatalogDetail, ValorantApiError } from '@/services/valorant';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type PageProps = { params: Promise<{ category: string; id: string }>; searchParams: SearchParams };

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  return {
    title: `${getEndpointById(category)?.label ?? category} record`,
    description: `Explore an individual ${category} record from the public VALORANT catalog.`,
  };
}

export default async function CatalogDetailPage({ params, searchParams }: PageProps) {
  const [{ category, id }, raw] = await Promise.all([params, searchParams]);
  const categoryEndpoints = VALORANT_ENDPOINTS.filter((endpoint) => endpoint.category === category);
  if (!categoryEndpoints.length || category === 'version') notFound();
  const collections = categoryEndpoints.filter((endpoint) => endpoint.dataShape === 'collection');
  const requestedSource = one(raw.source);
  const collection =
    collections.find((endpoint) => endpoint.id === requestedSource) ??
    collections.find((endpoint) => endpoint.id === category) ??
    collections[0];
  if (!collection) notFound();
  const detail = categoryEndpoints.find(
    (endpoint) => endpoint.dataShape === 'item' && endpoint.parent === collection.id,
  );
  if (!detail) notFound();

  const language = one(raw.language) ?? 'en-US';
  const preserved = Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => {
      const result = one(value);
      return result && !['source', 'language'].includes(key) ? [[key, result]] : [];
    }),
  );
  const backParams = new URLSearchParams({ ...preserved, language, endpoint: collection.id });
  const collectionHref = `/catalog/${category}?${backParams.toString()}`;
  try {
    const response = await getValorantCatalogDetail(detail.id, id, { language });
    const record = response.data;
    const title = recordName(record, language);
    return (
      <CatalogFrame>
        <CatalogRecord
          record={record}
          title={title}
          locale={language}
          collectionHref={collectionHref}
        />
      </CatalogFrame>
    );
  } catch (error) {
    if (error instanceof ValorantApiError && error.status === 404) notFound();
    return (
      <CatalogFrame>
        <div className="border-border bg-surface mx-auto my-auto w-full max-w-2xl rounded-2xl border p-7 text-center">
          <p className="text-brand text-xs font-semibold tracking-[0.2em] uppercase">
            Record unavailable
          </p>
          <h1 className="mt-3 text-2xl font-bold">
            Could not load this {collection.label.toLowerCase()} record
          </h1>
          <p className="text-text-secondary mt-3 text-sm leading-6">
            The record may have been removed or the upstream catalog is temporarily unavailable.
          </p>
          <Link
            href={collectionHref}
            className="bg-brand hover:bg-brand-dark mt-6 inline-flex rounded-lg px-4 py-2 text-sm font-semibold text-white"
          >
            Back to {collection.label}
          </Link>
        </div>
      </CatalogFrame>
    );
  }
}
