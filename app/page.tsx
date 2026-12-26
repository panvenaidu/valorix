import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { HomePage } from '@/components/home/HomePage';
import { cleanAgents, isStandardMap, type Agent, type GameMap, type Weapon } from '@/lib/game';
import { getValorantCatalogDetail, listValorantCatalog } from '@/services/valorant';

export const revalidate = 3600;

const HOME_WEAPONS = [
  '9c82e19d-4575-0200-1a81-3eacf00cf872', // Vandal
  'ee8e8d15-496b-07ac-e5f6-8fae5d4c7b1a', // Phantom
  'a03b24d3-4319-996d-0f8c-94bbfba1dfc7', // Operator
  'e336c6b8-418d-9340-d77f-7a9e4cfe0702', // Sheriff
  '462080d1-4035-2937-7c09-27aa2a5c27a7', // Spectre
];

async function load() {
  const [agents, maps, ...weapons] = await Promise.allSettled([
    listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
    listValorantCatalog<GameMap>('maps'),
    ...HOME_WEAPONS.map((id) => getValorantCatalogDetail<Weapon>('weapon', id)),
  ]);
  return {
    agents: agents.status === 'fulfilled' ? cleanAgents(agents.value.data) : [],
    maps: maps.status === 'fulfilled' ? maps.value.data.filter(isStandardMap) : [],
    weapons: weapons.flatMap((result) =>
      result.status === 'fulfilled' ? [{ ...result.value.data, skins: undefined }] : [],
    ),
  };
}

export default async function Home() {
  const data = await load();
  return (
    <CatalogFrame wide>
      <HomePage {...data} />
    </CatalogFrame>
  );
}
