import { ProfilePage, detailMetadata, profileIds } from '@/components/catalog/Profile';

type Props = { params: Promise<{ id: string }> };

export const revalidate = 21600;
export const generateStaticParams = () => profileIds('weapons');

export async function generateMetadata({ params }: Props) {
  return detailMetadata('weapons', (await params).id);
}

export default async function Page({ params }: Props) {
  return <ProfilePage category="weapons" id={(await params).id} />;
}
