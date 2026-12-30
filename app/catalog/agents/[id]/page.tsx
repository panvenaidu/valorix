import { ProfilePage, detailMetadata, profileIds } from '@/components/catalog/Profile';

type Props = { params: Promise<{ id: string }> };

export const revalidate = 21600;
export const generateStaticParams = () => profileIds('agents');

export async function generateMetadata({ params }: Props) {
  return detailMetadata('agents', (await params).id);
}

export default async function Page({ params }: Props) {
  return <ProfilePage category="agents" id={(await params).id} />;
}
