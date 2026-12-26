import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { AuthRedirect } from '@/components/auth/AuthRedirect';

export const metadata: Metadata = { title: 'Signing in', robots: { index: false } };

export default function Page() {
  return (
    <CatalogFrame>
      <AuthRedirect reset />
    </CatalogFrame>
  );
}
