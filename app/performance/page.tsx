import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PersonalPerformance } from '@/components/performance/PersonalPerformance';
import { loadMatchArt } from '@/lib/match-art';

export const metadata: Metadata = {
  alternates: { canonical: '/performance' },
  title: 'My Performance',
  description: 'Track your VALORANT match results on this device.',
};
export const revalidate = 21600;

export default async function PerformancePage() {
  return (
    <CatalogFrame>
      <PersonalPerformance art={await loadMatchArt()} />
    </CatalogFrame>
  );
}
