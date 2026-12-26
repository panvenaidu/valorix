import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { AuthForm } from '@/components/auth/AuthForm';

export const metadata: Metadata = { title: 'Reset password', robots: { index: false } };

export default function Page() {
  return (
    <CatalogFrame>
      <AuthForm mode="forgot" />
    </CatalogFrame>
  );
}
