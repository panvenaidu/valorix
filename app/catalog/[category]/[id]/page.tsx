import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { detailMetadata, isProfile, renderProfile } from '@/components/catalog/Profile';
import { CatalogRecord } from '@/components/catalog/CatalogRecord';
import { recordName } from '@/components/catalog/catalog-utils';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { getValorantCatalogDetail, listValorantCatalog, ValorantApiError } from '@/services/valorant';
import { TierLadder, type TierSet } from '@/components/catalog/TierLadder';
import { BundleProfile, type Bundle, type BundleItem } from '@/components/bundles/BundleProfile';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type PageProps = { params: Promise<{ category: string; id: string }>; searchParams: SearchParams };

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, id } = await params;
  return detailMetadata(category, id);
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
    if (language === 'en-US' && isProfile(category) && detail.parent === category) return await renderProfile(category, record);
    if (detail.id === 'competitive-tier') {
      return (
        <CatalogFrame>
          <TierLadder set={record as TierSet} name={title} />
        </CatalogFrame>
      );
    }
    if (language === 'en-US' && detail.id === 'bundle') {
      const bundle = record as Bundle;
      return (
        <CatalogFrame>
          <BundleProfile bundle={bundle} items={await bundleItems(bundle.displayName)} />
        </CatalogFrame>
      );
    }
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
            className="bg-brand-dark hover:bg-[#c02232] mt-6 inline-flex rounded-lg px-4 py-2 text-sm font-semibold text-white"
          >
            Back to {collection.label}
          </Link>
        </div>
      </CatalogFrame>
    );
  }
}

type Named = { uuid: string; displayName: string } & Record<string, unknown>;

const MELEE = /\b(knife|blade|melee|sword|axe|karambit|kunai|fan|bat|hammer|scythe|staff|dagger|claws?|katana|glaive|mace|wrench|crowbar|baton|club|cleaver|fists?|gauntlets?|hands?|wand|spear|sickle)\b/i;

/** Finds what belongs to a bundle by its shared name, since the data has no item list. */
async function bundleItems(bundleName: string): Promise<BundleItem[]> {
  const prefix = bundleName.trim().toLowerCase();
  if (!prefix) return [];
  const belongs = (name: string) => {
    const lower = name.toLowerCase();
    return lower.startsWith(prefix + ' ') || lower === prefix;
  };
  const load = (id: Parameters<typeof listValorantCatalog>[0]) =>
    listValorantCatalog<Named>(id)
      .then((result) => result.data.filter((item) => typeof item.displayName === 'string' && belongs(item.displayName)))
      .catch(() => [] as Named[]);
  const [skins, buddies, cards, sprays, titles] = await Promise.all([
    load('weapon-skins'),
    load('buddies'),
    load('player-cards'),
    load('sprays'),
    load('player-titles'),
  ]);
  const text = (value: unknown) => (typeof value === 'string' ? value : null);
  return [
    ...skins.map((item) => ({
      uuid: item.uuid,
      name: item.displayName,
      kind: MELEE.test(item.displayName.slice(prefix.length)) ? 'Melee' : 'Weapon',
      image: text(item.displayIcon),
    })),
    ...buddies.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Buddy', image: text(item.displayIcon) })),
    ...cards.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Player card', image: text(item.largeArt) ?? text(item.displayIcon) })),
    ...sprays.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Spray', image: text(item.fullTransparentIcon) ?? text(item.displayIcon) })),
    ...titles.map((item) => ({ uuid: item.uuid, name: text(item.titleText) ?? item.displayName, kind: 'Title', image: null })),
  ];
}
