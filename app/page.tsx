import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { DashboardHome } from '@/components/dashboard/DashboardHome';

export default function HomePage() {
  return (
    <CatalogFrame wide>
      <DashboardHome />
    </CatalogFrame>
  );
}
