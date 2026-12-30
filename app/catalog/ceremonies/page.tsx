import { FeaturedPage, featuredMetadata } from '@/components/catalog/Featured';

export const revalidate = 21600;
export const metadata = featuredMetadata('ceremonies');

export default function Page() {
  return <FeaturedPage category="ceremonies" />;
}
