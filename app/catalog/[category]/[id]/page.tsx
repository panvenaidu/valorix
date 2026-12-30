import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { detailMetadata, isProfile, renderProfile } from '@/components/catalog/Profile';
import { CatalogRecord } from '@/components/catalog/CatalogRecord';
import { recordName, seasonName } from '@/components/catalog/catalog-utils';
import { VALORANT_ENDPOINTS } from '@/lib/valorant-catalog';
import { getValorantCatalogDetail, listValorantCatalog, ValorantApiError } from '@/services/valorant';
import { TierLadder, type TierSet } from '@/components/catalog/TierLadder';
import { BundleProfile, type Bundle, type BundleItem } from '@/components/bundles/BundleProfile';
import { SkinProfile, type SkinRecord } from '@/components/weapons/SkinProfile';
import { kit } from '@/components/catalog/kit';
import { tierMap, type ContentTier, type Weapon } from '@/lib/game';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type PageProps = { params: Promise<{ category: string; id: string }>; searchParams: SearchParams };

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ category, id }, raw] = await Promise.all([params, searchParams]);
  const source = one(raw.source) ?? category;
  if (isProfile(category) && source === category) return detailMetadata(category, id);
  const detail = VALORANT_ENDPOINTS.find((endpoint) => endpoint.category === category && endpoint.dataShape === 'item' && endpoint.parent === source);
  if (!detail) return detailMetadata(category, id);
  try {
    const { data } = await getValorantCatalogDetail<unknown>(detail.id, id, { language: 'en-US' });
    const name = ((category === 'seasons' && seasonName(data as Record<string, unknown>)) || recordName(data, 'en-US')).replace(/\s+/g, ' ');
    return {
      title: name,
      description: `${name} in VALORANT: artwork and details on Valorix.`,
      // A second collection in a category is only found with its source in the address.
      alternates: { canonical: `/catalog/${category}/${id}${source === category ? '' : `?source=${source}`}` },
    };
  } catch {
    return detailMetadata(category, id);
  }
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
    const title = (category === 'seasons' && seasonName(record as Record<string, unknown>)) || recordName(record, language);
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
    if (language === 'en-US' && detail.id === 'weapon-skin') {
      const skin = record as SkinRecord;
      const { tier, weapon } = await skinContext(id, (record as { contentTierUuid?: string | null }).contentTierUuid);
      return (
        <CatalogFrame wide>
          <SkinProfile skin={skin} tier={tier} weapon={weapon} />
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
        <section className={kit.empty}>
          <h1>
            <b>Could not load this {collection.label.toLowerCase()} record</b>
          </h1>
          <p>It may have been removed, or the game data is unavailable for a moment.</p>
          <Link href={collectionHref} className="btn btn-primary">
            Back to {collection.label}
          </Link>
        </section>
      </CatalogFrame>
    );
  }
}

/** A skin's edition, and the gun it belongs to. Both are extras, so neither can break the page. */
async function skinContext(id: string, tierId?: string | null) {
  const [tiers, weapons] = await Promise.all([
    listValorantCatalog<ContentTier>('content-tiers').then((result) => result.data, () => undefined),
    listValorantCatalog<Weapon>('weapons').then((result) => result.data, () => [] as Weapon[]),
  ]);
  const owner = weapons.find((weapon) => weapon.skins?.some((skin) => skin.uuid === id));
  return {
    tier: tierId ? tierMap(tiers)[tierId] : undefined,
    weapon: owner ? { uuid: owner.uuid, displayName: owner.displayName } : undefined,
  };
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
      href: `/catalog/weapons/${item.uuid}?source=weapon-skins`,
    })),
    ...buddies.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Buddy', image: text(item.displayIcon), href: `/catalog/buddies/${item.uuid}` })),
    ...cards.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Player card', image: text(item.largeArt) ?? text(item.displayIcon), href: `/catalog/player-cards/${item.uuid}` })),
    ...sprays.map((item) => ({ uuid: item.uuid, name: item.displayName, kind: 'Spray', image: text(item.fullTransparentIcon) ?? text(item.displayIcon), href: `/catalog/sprays/${item.uuid}` })),
    ...titles.map((item) => ({ uuid: item.uuid, name: text(item.titleText) ?? item.displayName, kind: 'Title', image: null, href: `/catalog/player-titles/${item.uuid}` })),
  ];
}
