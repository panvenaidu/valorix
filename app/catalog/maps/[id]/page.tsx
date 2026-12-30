import { ProfilePage, detailMetadata, profileIds } from '@/components/catalog/Profile';

type Props = { params: Promise<{ id: string }> };

export const revalidate = 21600;
export const generateStaticParams = () => profileIds('maps');

export async function generateMetadata({ params }: Props) {
  return detailMetadata('maps', (await params).id);
}

export default async function Page({ params }: Props) {
  return <ProfilePage category="maps" id={(await params).id} />;
}
