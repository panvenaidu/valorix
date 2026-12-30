import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { AccountPage } from '@/components/account/AccountPage';
import { loadMatchArt } from '@/lib/match-art';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };
export const revalidate = 21600;

export default async function Page() {
  const { agents } = await loadMatchArt();
  return (
    <CatalogFrame>
      <AccountPage agents={agents} />
    </CatalogFrame>
  );
}
