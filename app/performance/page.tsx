import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { PersonalPerformance } from '@/components/performance/PersonalPerformance';

export const metadata: Metadata = {
  title: 'My Performance',
  description: 'Track your VALORANT match results on this device.',
};

export default function PerformancePage() {
  return (
    <CatalogFrame>
      <PersonalPerformance />
    </CatalogFrame>
  );
}
