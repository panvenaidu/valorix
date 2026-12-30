import type { Metadata } from 'next';
import { CatalogFrame } from '@/components/catalog/CatalogFrame';
import { Landing } from '@/components/landing/Landing';
import { Welcome } from '@/components/welcome/Welcome';
import { cleanAgents, isStandardMap, type Agent, type GameMap } from '@/lib/game';
import { listValorantCatalog } from '@/services/valorant';

export const revalidate = 3600;
export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [agents, maps, weapons] = await Promise.allSettled([
    listValorantCatalog<Agent>('agents', { filters: { isPlayableCharacter: true } }),
    listValorantCatalog<GameMap>('maps'),
    listValorantCatalog<{ uuid: string }>('weapons'),
  ]);
  return (
    <>
      <Welcome />
      <CatalogFrame wide>
        <Landing
          agents={agents.status === 'fulfilled' ? cleanAgents(agents.value.data) : []}
          maps={maps.status === 'fulfilled' ? maps.value.data.filter(isStandardMap) : []}
          weaponCount={weapons.status === 'fulfilled' ? weapons.value.data.length : 0}
        />
      </CatalogFrame>
    </>
  );
}
