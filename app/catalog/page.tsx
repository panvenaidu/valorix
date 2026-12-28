import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { CatalogIndex } from '@/components/catalog/CatalogIndex';

export const metadata: Metadata = {
  alternates: { canonical: '/catalog' },
  title: 'VALORANT Catalog',
  description: 'Explore VALORANT agents, weapons, maps, and game data collections.',
};

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CatalogIndexPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const value = params.q;
  const queryValue = Array.isArray(value) ? value[0] : value;
  const query = (queryValue ?? '').trim().slice(0, 120);

  return (
    <CatalogFrame>
      <CatalogIndex query={query} />
    </CatalogFrame>
  );
}
