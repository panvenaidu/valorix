import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { AccountPage } from '@/components/account/AccountPage';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default function Page() {
  return (
    <CatalogFrame>
      <AccountPage />
    </CatalogFrame>
  );
}
