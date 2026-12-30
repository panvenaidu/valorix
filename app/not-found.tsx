import type { Metadata } from 'next';
import Link from 'next/link';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { StatusScreen } from '@/components/ui/StatusScreen';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <CatalogFrame>
      <StatusScreen code="404" title="This page isn't here" text="The link may be old, or the address has a typo.">
        <Link href="/" className="btn btn-primary">Go home</Link>
        <Link href="/catalog/agents" className="btn btn-ghost">Browse agents</Link>
      </StatusScreen>
    </CatalogFrame>
  );
}
