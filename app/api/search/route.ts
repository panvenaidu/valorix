import { listValorantCatalog } from '@/services/valorant';

const categories = ['agents', 'maps', 'weapons'] as const;
type Entry = { displayName: string; uuid: string };

export async function GET() {
  const groups = await Promise.allSettled(
    categories.map(async (category) => {
      const result = await listValorantCatalog<Entry>(
        category,
        category === 'agents' ? { filters: { isPlayableCharacter: true } } : {},
      );
      return result.data.map(({ displayName, uuid }) => ({
        title: displayName,
        href: `/catalog/${category}/${uuid}`,
        group: category,
      }));
    }),
  );
  const items = groups.flatMap((group) => (group.status === 'fulfilled' ? group.value : []));
  const partial = groups.some((group) => group.status === 'rejected');
  return Response.json(
    { items, partial },
    {
      headers: { 'Cache-Control': partial ? 'no-store' : 'public, max-age=300, s-maxage=3600' },
    },
  );
}
