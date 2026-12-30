import { FeaturedPage, featuredMetadata } from '@/components/catalog/Featured';

export const revalidate = 21600;
export const metadata = featuredMetadata('contracts');

export default function Page() {
  return <FeaturedPage category="contracts" />;
}
